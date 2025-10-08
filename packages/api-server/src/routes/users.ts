import { Router } from 'express';
import { z } from 'zod';
import { supabase } from '@openx/shared';
import { createError } from '../middleware/errorHandler';

const router = Router();

// Get user profile
router.get('/profile', async (req, res, next) => {
  try {
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (error) {
      throw createError('Profile not found', 404);
    }

    res.json(profile);
  } catch (error) {
    next(error);
  }
});

// Update user profile
router.put('/profile', async (req, res, next) => {
  try {
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    const updateSchema = z.object({
      full_name: z.string().optional(),
      avatar_url: z.string().url().optional(),
    });

    const updates = updateSchema.parse(req.body);

    const { data: profile, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) {
      throw createError('Failed to update profile', 500);
    }

    res.json({
      message: 'Profile updated successfully',
      profile,
    });
  } catch (error) {
    next(error);
  }
});

// Get user API keys
router.get('/api-keys', async (req, res, next) => {
  try {
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    const { data: apiKeys, error } = await supabase
      .from('api_keys')
      .select('*')
      .eq('user_id', req.user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      throw createError('Failed to fetch API keys', 500);
    }

    // Don't return the actual encrypted keys
    const safeKeys = apiKeys?.map(key => ({
      id: key.id,
      provider: key.provider,
      key_name: key.key_name,
      is_active: key.is_active,
      created_at: key.created_at,
      last_used_at: key.last_used_at,
    })) || [];

    res.json(safeKeys);
  } catch (error) {
    next(error);
  }
});

// Create API key
router.post('/api-keys', async (req, res, next) => {
  try {
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    const createKeySchema = z.object({
      provider: z.enum(['openrouter']),
      encrypted_key: z.string().min(1, 'API key is required'),
      key_name: z.string().min(1, 'Key name is required'),
    });

    const { provider, encrypted_key, key_name } = createKeySchema.parse(req.body);

    const { data: apiKey, error } = await supabase
      .from('api_keys')
      .insert({
        user_id: req.user.id,
        provider,
        encrypted_key,
        key_name,
      })
      .select()
      .single();

    if (error) {
      throw createError('Failed to create API key', 500);
    }

    // Don't return the encrypted key
    const safeKey = {
      id: apiKey.id,
      provider: apiKey.provider,
      key_name: apiKey.key_name,
      is_active: apiKey.is_active,
      created_at: apiKey.created_at,
    };

    res.status(201).json({
      message: 'API key created successfully',
      apiKey: safeKey,
    });
  } catch (error) {
    next(error);
  }
});

// Delete API key
router.delete('/api-keys/:keyId', async (req, res, next) => {
  try {
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    const { keyId } = req.params;

    const { error } = await supabase
      .from('api_keys')
      .update({ is_active: false })
      .eq('id', keyId)
      .eq('user_id', req.user.id);

    if (error) {
      throw createError('Failed to delete API key', 500);
    }

    res.json({
      message: 'API key deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Get user model preferences
router.get('/model-preferences', async (req, res, next) => {
  try {
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    const { data: preferences, error } = await supabase
      .from('user_model_preferences')
      .select(`
        *,
        ai_models (
          id,
          provider_id,
          name,
          pricing_input,
          pricing_output,
          is_free
        )
      `)
      .eq('user_id', req.user.id)
      .order('is_default', { ascending: false });

    if (error) {
      throw createError('Failed to fetch model preferences', 500);
    }

    res.json(preferences || []);
  } catch (error) {
    next(error);
  }
});

// Set default model
router.post('/model-preferences/default', async (req, res, next) => {
  try {
    if (!req.user) {
      throw createError('User not authenticated', 401);
    }

    const { modelId } = req.body;

    if (!modelId) {
      throw createError('Model ID is required', 400);
    }

    // Verify model exists
    const { data: model, error: modelError } = await supabase
      .from('ai_models')
      .select('*')
      .eq('id', modelId)
      .single();

    if (modelError || !model) {
      throw createError('Model not found', 404);
    }

    // Remove existing default
    await supabase
      .from('user_model_preferences')
      .update({ is_default: false })
      .eq('user_id', req.user.id)
      .eq('is_default', true);

    // Set new default
    const { data: preference, error } = await supabase
      .from('user_model_preferences')
      .upsert({
        user_id: req.user.id,
        model_id: modelId,
        is_default: true,
      })
      .select(`
        *,
        ai_models (
          id,
          provider_id,
          name,
          pricing_input,
          pricing_output,
          is_free
        )
      `)
      .single();

    if (error) {
      throw createError('Failed to set default model', 500);
    }

    res.json({
      message: 'Default model set successfully',
      preference,
    });
  } catch (error) {
    next(error);
  }
});

export { router as userRoutes };
