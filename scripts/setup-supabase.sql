-- OpenX Supabase Database Schema
-- Run this script in your Supabase SQL editor to set up the database

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create custom types
CREATE TYPE api_provider AS ENUM ('openrouter');
CREATE TYPE usage_event_type AS ENUM ('suggestion_generated', 'model_used', 'api_call', 'cost_incurred');
CREATE TYPE subscription_tier AS ENUM ('free', 'basic', 'pro', 'enterprise');

-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  subscription_tier subscription_tier DEFAULT 'free',
  api_usage_count INTEGER DEFAULT 0,
  api_usage_limit INTEGER DEFAULT 100,
  monthly_spend DECIMAL(10, 2) DEFAULT 0.00,
  spend_limit DECIMAL(10, 2) DEFAULT 10.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- API Keys table for storing encrypted user API keys
CREATE TABLE public.api_keys (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider api_provider NOT NULL,
  encrypted_key TEXT NOT NULL,
  key_name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_used_at TIMESTAMP WITH TIME ZONE
);

-- AI Models table (populated from OpenRouter API)
CREATE TABLE public.ai_models (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  provider_id TEXT UNIQUE NOT NULL, -- OpenRouter model ID
  provider api_provider NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  context_length INTEGER,
  pricing_input DECIMAL(10, 6), -- per 1M tokens
  pricing_output DECIMAL(10, 6), -- per 1M tokens
  is_available BOOLEAN DEFAULT true,
  is_free BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Model Preferences
CREATE TABLE public.user_model_preferences (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.ai_models(id) ON DELETE CASCADE,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, is_default) WHERE is_default = true
);

-- Usage Events for tracking and analytics
CREATE TABLE public.usage_events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_type usage_event_type NOT NULL,
  model_id UUID REFERENCES public.ai_models(id),
  tokens_used INTEGER,
  cost DECIMAL(10, 6),
  metadata JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Suggestions cache for performance
CREATE TABLE public.suggestion_cache (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  content_hash TEXT UNIQUE NOT NULL,
  suggestion_text TEXT NOT NULL,
  model_id UUID REFERENCES public.ai_models(id),
  cost DECIMAL(10, 6),
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_profiles_email ON public.profiles(email);
CREATE INDEX idx_api_keys_user_id ON public.api_keys(user_id);
CREATE INDEX idx_api_keys_provider ON public.api_keys(provider);
CREATE INDEX idx_ai_models_provider_id ON public.ai_models(provider_id);
CREATE INDEX idx_usage_events_user_id ON public.usage_events(user_id);
CREATE INDEX idx_usage_events_created_at ON public.usage_events(created_at);
CREATE INDEX idx_suggestion_cache_content_hash ON public.suggestion_cache(content_hash);
CREATE INDEX idx_suggestion_cache_expires_at ON public.suggestion_cache(expires_at);

-- Row Level Security (RLS) Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_model_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suggestion_cache ENABLE ROW LEVEL SECURITY;

-- Profiles RLS Policies
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- API Keys RLS Policies
CREATE POLICY "Users can view own API keys" ON public.api_keys
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own API keys" ON public.api_keys
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own API keys" ON public.api_keys
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own API keys" ON public.api_keys
  FOR DELETE USING (auth.uid() = user_id);

-- Usage Events RLS Policies
CREATE POLICY "Users can view own usage events" ON public.usage_events
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own usage events" ON public.usage_events
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- User Model Preferences RLS Policies
CREATE POLICY "Users can view own model preferences" ON public.user_model_preferences
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own model preferences" ON public.user_model_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own model preferences" ON public.user_model_preferences
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own model preferences" ON public.user_model_preferences
  FOR DELETE USING (auth.uid() = user_id);

-- Suggestion Cache RLS Policies
CREATE POLICY "Users can view own cached suggestions" ON public.suggestion_cache
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own cached suggestions" ON public.suggestion_cache
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Functions and Triggers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_api_keys_updated_at BEFORE UPDATE ON public.api_keys
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_ai_models_updated_at BEFORE UPDATE ON public.ai_models
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to check and update usage limits
CREATE OR REPLACE FUNCTION public.check_usage_limits(p_user_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  current_usage INTEGER;
  usage_limit INTEGER;
  current_spend DECIMAL;
  spend_limit DECIMAL;
BEGIN
  SELECT api_usage_count, api_usage_limit, monthly_spend, spend_limit
  INTO current_usage, usage_limit, current_spend, spend_limit
  FROM public.profiles
  WHERE id = p_user_id;
  
  RETURN current_usage < usage_limit AND current_spend < spend_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment usage
CREATE OR REPLACE FUNCTION public.increment_usage(
  p_user_id UUID,
  p_tokens_used INTEGER DEFAULT 1,
  p_cost DECIMAL DEFAULT 0.00
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.profiles
  SET 
    api_usage_count = api_usage_count + p_tokens_used,
    monthly_spend = monthly_spend + p_cost
  WHERE id = p_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Insert some default AI models from OpenRouter
INSERT INTO public.ai_models (provider_id, provider, name, description, context_length, pricing_input, pricing_output, is_free) VALUES
('meta-llama/llama-3-8b-instruct', 'openrouter', 'Llama 3 8B Instruct', 'Meta''s Llama 3 8B model for instruction following', 8192, 0.0005, 0.0005, true),
('mistralai/mistral-7b-instruct', 'openrouter', 'Mistral 7B Instruct', 'Mistral AI''s 7B instruction-following model', 32768, 0.0002, 0.0002, true),
('anthropic/claude-3-haiku', 'openrouter', 'Claude 3 Haiku', ''Anthropic''s fastest and most compact model', 200000, 0.0025, 0.00125, false),
('anthropic/claude-3-sonnet', 'openrouter', 'Claude 3 Sonnet', ''Anthropic''s balanced model for most tasks', 200000, 0.003, 0.0015, false),
('openai/gpt-3.5-turbo', 'openrouter', 'GPT-3.5 Turbo', ''OpenAI''s fast and efficient model', 16385, 0.0005, 0.0015, false),
('openai/gpt-4', 'openrouter', 'GPT-4', ''OpenAI''s capable model', 8192, 0.003, 0.006, false);

-- Create storage bucket for extension icons if needed
INSERT INTO storage.buckets (id, name, public)
VALUES ('extension-assets', 'extension-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for extension assets
CREATE POLICY "Anyone can view extension assets" ON storage.objects
  FOR SELECT USING (bucket_id = 'extension-assets');

-- Comments for documentation
COMMENT ON TABLE public.profiles IS 'User profiles extending Supabase auth.users with subscription and usage info';
COMMENT ON TABLE public.api_keys IS 'Encrypted API keys for external services like OpenRouter';
COMMENT ON TABLE public.ai_models IS 'Available AI models with pricing information';
COMMENT ON TABLE public.usage_events IS 'Usage tracking for analytics and billing';
COMMENT ON TABLE public.suggestion_cache IS 'Cached AI suggestions for performance';
