// Auto-generated Supabase database types
// This file should be updated when you make changes to your Supabase database schema

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string | null
          full_name: string | null
          avatar_url: string | null
          subscription_tier: Database['public']['Enums']['subscription_tier']
          api_usage_count: number
          api_usage_limit: number
          monthly_spend: number
          spend_limit: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      api_keys: {
        Row: {
          id: string
          user_id: string
          provider: Database['public']['Enums']['api_provider']
          encrypted_key: string
          key_name: string
          is_active: boolean
          created_at: string
          updated_at: string
          last_used_at: string | null
        }
        Insert: Omit<Database['public']['Tables']['api_keys']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['api_keys']['Insert']>
      }
      ai_models: {
        Row: {
          id: string
          provider_id: string
          provider: Database['public']['Enums']['api_provider']
          name: string
          description: string | null
          context_length: number
          pricing_input: number
          pricing_output: number
          is_available: boolean
          is_free: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['ai_models']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['ai_models']['Insert']>
      }
      user_model_preferences: {
        Row: {
          id: string
          user_id: string
          model_id: string
          is_default: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['user_model_preferences']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['user_model_preferences']['Insert']>
      }
      usage_events: {
        Row: {
          id: string
          user_id: string
          event_type: Database['public']['Enums']['usage_event_type']
          model_id: string | null
          tokens_used: number | null
          cost: number | null
          metadata: Json | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['usage_events']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['usage_events']['Insert']>
      }
      suggestion_cache: {
        Row: {
          id: string
          user_id: string
          content_hash: string
          suggestion_text: string
          model_id: string | null
          cost: number | null
          expires_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['suggestion_cache']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['suggestion_cache']['Insert']>
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_usage_limits: {
        Args: {
          p_user_id: string
        }
        Returns: boolean
      }
      increment_usage: {
        Args: {
          p_user_id: string
          p_tokens_used?: number | null
          p_cost?: number | null
        }
        Returns: void
      }
    }
    Enums: {
      api_provider: 'openrouter'
      usage_event_type: 'suggestion_generated' | 'model_used' | 'api_call' | 'cost_incurred'
      subscription_tier: 'free' | 'basic' | 'pro' | 'enterprise'
    }
  }
}
