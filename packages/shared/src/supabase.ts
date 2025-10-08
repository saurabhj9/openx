import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// Supabase client configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Create Supabase client
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// Export a function to create Supabase client for client-side usage
export const createClient = () => supabase;

// Database types
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string | null;
          full_name: string | null;
          avatar_url: string | null;
          subscription_tier: 'free' | 'basic' | 'pro' | 'enterprise';
          api_usage_count: number;
          api_usage_limit: number;
          monthly_spend: number;
          spend_limit: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
      };
      api_keys: {
        Row: {
          id: string;
          user_id: string;
          provider: 'openrouter';
          encrypted_key: string;
          key_name: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
          last_used_at: string | null;
        };
        Insert: Omit<Database['public']['Tables']['api_keys']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['api_keys']['Insert']>;
      };
      ai_models: {
        Row: {
          id: string;
          provider_id: string;
          provider: 'openrouter';
          name: string;
          description: string | null;
          context_length: number;
          pricing_input: number;
          pricing_output: number;
          is_available: boolean;
          is_free: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['ai_models']['Row'], 'id' | 'created_at' | 'updated_at'>;
        Update: Partial<Database['public']['Tables']['ai_models']['Insert']>;
      };
      user_model_preferences: {
        Row: {
          id: string;
          user_id: string;
          model_id: string;
          is_default: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['user_model_preferences']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['user_model_preferences']['Insert']>;
      };
      usage_events: {
        Row: {
          id: string;
          user_id: string;
          event_type: 'suggestion_generated' | 'model_used' | 'api_call' | 'cost_incurred';
          model_id: string | null;
          tokens_used: number | null;
          cost: number | null;
          metadata: any | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['usage_events']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['usage_events']['Insert']>;
      };
      suggestion_cache: {
        Row: {
          id: string;
          user_id: string;
          content_hash: string;
          suggestion_text: string;
          model_id: string | null;
          cost: number | null;
          expires_at: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['suggestion_cache']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['suggestion_cache']['Insert']>;
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      check_usage_limits: {
        Args: {
          p_user_id: string;
        };
        Returns: boolean;
      };
      increment_usage: {
        Args: {
          p_user_id: string;
          p_tokens_used?: number;
          p_cost?: number;
        };
        Returns: void;
      };
    };
    Enums: {
      api_provider: 'openrouter';
      usage_event_type: 'suggestion_generated' | 'model_used' | 'api_call' | 'cost_incurred';
      subscription_tier: 'free' | 'basic' | 'pro' | 'enterprise';
    };
  };
};

// Helper functions for common operations
export const createProfile = async (userId: string, email: string, fullName?: string, avatarUrl?: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      email,
      full_name: fullName,
      avatar_url: avatarUrl,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const getProfile = async (userId: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
};

export const updateProfile = async (userId: string, updates: Partial<Database['public']['Tables']['profiles']['Update']>) => {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const getApiKeys = async (userId: string) => {
  const { data, error } = await supabase
    .from('api_keys')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
};

export const createApiKey = async (userId: string, provider: Database['public']['Enums']['api_provider'], encryptedKey: string, keyName: string) => {
  const { data, error } = await supabase
    .from('api_keys')
    .insert({
      user_id: userId,
      provider,
      encrypted_key: encryptedKey,
      key_name: keyName,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const deleteApiKey = async (keyId: string, userId: string) => {
  const { error } = await supabase
    .from('api_keys')
    .update({ is_active: false })
    .eq('id', keyId)
    .eq('user_id', userId);

  if (error) throw error;
};

export const getAiModels = async (provider?: Database['public']['Enums']['api_provider']) => {
  let query = supabase
    .from('ai_models')
    .select('*')
    .eq('is_available', true)
    .order('is_free', { ascending: false })
    .order('pricing_input', { ascending: true });

  if (provider) {
    query = query.eq('provider', provider);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
};

export const getUserModelPreferences = async (userId: string) => {
  const { data, error } = await supabase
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
    .eq('user_id', userId)
    .order('is_default', { ascending: false });

  if (error) throw error;
  return data;
};

export const setDefaultModel = async (userId: string, modelId: string) => {
  // First, remove any existing default
  await supabase
    .from('user_model_preferences')
    .update({ is_default: false })
    .eq('user_id', userId)
    .eq('is_default', true);

  // Then set the new default or create if it doesn't exist
  const { data, error } = await supabase
    .from('user_model_preferences')
    .upsert({
      user_id: userId,
      model_id: modelId,
      is_default: true,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const trackUsageEvent = async (
  userId: string,
  eventType: Database['public']['Enums']['usage_event_type'],
  modelId?: string,
  tokensUsed?: number,
  cost?: number,
  metadata?: any
) => {
  const { data, error } = await supabase
    .from('usage_events')
    .insert({
      user_id: userId,
      event_type: eventType,
      model_id: modelId,
      tokens_used: tokensUsed,
      cost,
      metadata,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const getUsageStats = async (userId: string, startDate?: string, endDate?: string) => {
  let query = supabase
    .from('usage_events')
    .select('*')
    .eq('user_id', userId);

  if (startDate) {
    query = query.gte('created_at', startDate);
  }
  if (endDate) {
    query = query.lte('created_at', endDate);
  }

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const getCachedSuggestion = async (userId: string, contentHash: string) => {
  const { data, error } = await supabase
    .from('suggestion_cache')
    .select('*')
    .eq('user_id', userId)
    .eq('content_hash', contentHash)
    .gt('expires_at', new Date().toISOString())
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
};

export const cacheSuggestion = async (
  userId: string,
  contentHash: string,
  suggestionText: string,
  modelId: string | null,
  cost: number | null,
  expiresAt?: string
) => {
  const { data, error } = await supabase
    .from('suggestion_cache')
    .insert({
      user_id: userId,
      content_hash: contentHash,
      suggestion_text: suggestionText,
      model_id: modelId,
      cost,
      expires_at: expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

// RPC function calls
export const checkUsageLimits = async (userId: string) => {
  const { data, error } = await supabase.rpc('check_usage_limits', {
    p_user_id: userId,
  });

  if (error) throw error;
  return data;
};

export const incrementUsage = async (userId: string, tokensUsed: number = 1, cost: number = 0) => {
  const { error } = await supabase.rpc('increment_usage', {
    p_user_id: userId,
    p_tokens_used: tokensUsed,
    p_cost: cost,
  });

  if (error) throw error;
};
