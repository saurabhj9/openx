import { Router } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { createClient, supabase } from '@openx/shared';
import { createError } from '../middleware/errorHandler';

const router = Router();

// OpenRouter API configuration
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1';

// Validation schemas
const generateSuggestionSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  context: z.object({
    tweetAuthor: z.string().optional(),
    tweetText: z.string().optional(),
    userBio: z.string().optional(),
    conversationHistory: z.array(z.string()).optional(),
  }).optional(),
  modelId: z.string().optional(),
  tone: z.enum(['professional', 'casual', 'witty', 'supportive', 'critical']).optional().default('casual'),
  maxLength: z.number().min(1).max(280).optional().default(280),
});

const getModelsSchema = z.object({
  provider: z.string().optional(),
  includeFree: z.boolean().optional().default(true),
});

// Helper function to decrypt API key
const decryptApiKey = (encryptedKey: string): string => {
  // In production, use proper encryption like AES-256
  // For now, we'll return the key as-is (NOT SECURE FOR PRODUCTION)
  return encryptedKey;
};

// Helper function to get user's active API key
const getUserApiKey = async (userId: string): Promise<string> => {
  const { data: apiKeys, error } = await supabase
    .from('api_keys')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'openrouter')
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1);

  if (error || !apiKeys || apiKeys.length === 0) {
    throw createError('No active OpenRouter API key found', 400);
  }

  // Update last used timestamp
  await supabase
    .from('api_keys')
    .update({ last_used_at: new Date().toISOString() })
    .eq('id', apiKeys[0].id);

  return decryptApiKey(apiKeys[0].encrypted_key);
};

// Helper function to build prompt
const buildPrompt = (
  content: string,
  context?: any,
  tone: string = 'casual',
  maxLength: number = 280
): string => {
  const toneInstructions = {
    professional: 'Write in a professional, respectful tone suitable for business communication.',
    casual: 'Write in a casual, friendly tone suitable for social media.',
    witty: 'Write with humor and wit, be clever but not offensive.',
    supportive: 'Write in a supportive, encouraging tone.',
    critical: 'Write a thoughtful critical response that challenges ideas constructively.',
  };

  let prompt = `You are helping someone write a reply to a social media post. 

${toneInstructions[tone]}

Context:`;

  if (context?.tweetAuthor) {
    prompt += `\n- Tweet author: ${context.tweetAuthor}`;
  }
  
  if (context?.tweetText) {
    prompt += `\n- Tweet content: "${context.tweetText}"`;
  }
  
  if (context?.userBio) {
    prompt += `\n- Your bio: ${context.userBio}`;
  }

  if (context?.conversationHistory && context.conversationHistory.length > 0) {
    prompt += `\n- Previous replies: ${context.conversationHistory.join(', ')}`;
  }

  prompt += `\n\nOriginal tweet: "${content}"

Generate a thoughtful, engaging reply that:
1. Is ${maxLength} characters or less
2. Adds value to the conversation
3. Matches the requested tone
4. Feels authentic and human-like

Reply:`;

  return prompt;
};

// Get available AI models
router.get('/models', async (req, res, next) => {
  try {
    const { provider, includeFree } = getModelsSchema.parse(req.query);
    
    let query = supabase
      .from('ai_models')
      .select('*')
      .eq('is_available', true);

    if (provider) {
      query = query.eq('provider', provider);
    }

    if (!includeFree) {
      query = query.eq('is_free', false);
    }

    const { data: models, error } = await query.order('is_free', { ascending: false }).order('pricing_input', { ascending: true });

    if (error) throw error;

    res.json({
      models: models || [],
      count: models?.length || 0,
    });
  } catch (error) {
    next(error);
  }
});

// Generate AI suggestion
router.post('/generate', async (req, res, next) => {
  try {
    const { content, context, modelId, tone, maxLength } = generateSuggestionSchema.parse(req.body);
    
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    // Get user's API key
    const apiKey = await getUserApiKey(req.user.id);

    // Get model details if specified
    let selectedModel = null;
    if (modelId) {
      const { data: model } = await supabase
        .from('ai_models')
        .select('*')
        .eq('id', modelId)
        .single();
      
      if (!model) {
        throw createError('Invalid model selected', 400);
      }
      
      selectedModel = model;
    }

    // Default to a free model if none specified
    const modelToUse = selectedModel?.provider_id || 'meta-llama/llama-3-8b-instruct';

    // Build the prompt
    const prompt = buildPrompt(content, context, tone, maxLength);

    // Make request to OpenRouter
    const response = await fetch(`${OPENROUTER_API_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.WEBAPP_URL || 'http://localhost:3000',
        'X-Title': 'OpenX AI Assistant',
      },
      body: JSON.stringify({
        model: modelToUse,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
        max_tokens: Math.min(150, Math.floor(maxLength / 2)), // Rough estimate
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw createError(
        `OpenRouter API error: ${errorData.error?.message || response.statusText}`,
        response.status
      );
    }

    const result = await response.json();
    const suggestion = result.choices?.[0]?.message?.content?.trim();

    if (!suggestion) {
      throw createError('No suggestion generated', 500);
    }

    // Calculate cost (rough estimate)
    const inputTokens = prompt.length / 4; // Rough estimate
    const outputTokens = suggestion.length / 4;
    const inputCost = inputTokens * (selectedModel?.pricing_input || 0.000001);
    const outputCost = outputTokens * (selectedModel?.pricing_output || 0.000001);
    const totalCost = inputCost + outputCost;

    // Track usage
    await supabase
      .from('usage_events')
      .insert({
        user_id: req.user.id,
        event_type: 'suggestion_generated',
        model_id: selectedModel?.id || null,
        tokens_used: Math.floor(inputTokens + outputTokens),
        cost: totalCost,
        metadata: {
          content_length: content.length,
          suggestion_length: suggestion.length,
          tone,
          model: modelToUse,
        },
      });

    // Update user usage
    await supabase.rpc('increment_usage', {
      p_user_id: req.user.id,
      p_tokens_used: Math.floor(inputTokens + outputTokens),
      p_cost: totalCost,
    });

    res.json({
      suggestion,
      model: {
        id: selectedModel?.id,
        name: selectedModel?.name || modelToUse,
        provider_id: modelToUse,
      },
      cost: totalCost,
      tokens_used: Math.floor(inputTokens + outputTokens),
      metadata: {
        input_tokens: Math.floor(inputTokens),
        output_tokens: Math.floor(outputTokens),
        prompt_length: prompt.length,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Test API key validity
router.post('/test-key', async (req, res, next) => {
  try {
    const { apiKey } = req.body;

    if (!apiKey) {
      throw createError('API key is required', 400);
    }

    // Test the API key with a simple request
    const response = await fetch(`${OPENROUTER_API_URL}/models`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw createError('Invalid API key', 401);
    }

    const models = await response.json();

    res.json({
      valid: true,
      modelCount: models.data?.length || 0,
      message: 'API key is valid',
    });
  } catch (error) {
    next(error);
  }
});

// Get usage statistics
router.get('/usage', async (req, res, next) => {
  try {
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    const { startDate, endDate } = req.query;

    let query = supabase
      .from('usage_events')
      .select(`
        *,
        ai_models (
          id,
          name,
          provider_id
        )
      `)
      .eq('user_id', req.user.id);

    if (startDate) {
      query = query.gte('created_at', startDate);
    }
    if (endDate) {
      query = query.lte('created_at', endDate);
    }

    const { data: events, error } = await query.order('created_at', { ascending: false });

    if (error) throw error;

    // Calculate statistics
    const stats = {
      totalSuggestions: events?.filter(e => e.event_type === 'suggestion_generated').length || 0,
      totalCost: events?.reduce((sum, e) => sum + (e.cost || 0), 0) || 0,
      totalTokens: events?.reduce((sum, e) => sum + (e.tokens_used || 0), 0) || 0,
      modelsUsed: [...new Set(events?.map(e => e.ai_models?.name).filter(Boolean))] || [],
      recentActivity: events?.slice(0, 10) || [],
    };

    res.json(stats);
  } catch (error) {
    next(error);
  }
});

export { router as openRouterRoutes };
