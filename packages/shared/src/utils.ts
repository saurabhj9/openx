import { AISuggestion, OpenRouterModel, Tweet } from './types';

// Cost calculation utilities
export const calculateSuggestionCost = (
  promptTokens: number,
  completionTokens: number,
  model: OpenRouterModel
): number => {
  const promptCost = (promptTokens / 1000) * model.pricing.prompt;
  const completionCost = (completionTokens / 1000) * model.pricing.completion;
  return promptCost + completionCost;
};

// Tweet content extraction utilities
export const extractTweetText = (tweet: Tweet): string => {
  return tweet.text.trim();
};

export const extractTweetContext = (tweet: Tweet): string => {
  const author = tweet.author.displayName || tweet.author.username;
  const text = extractTweetText(tweet);
  const engagement = `${tweet.metrics.likes} likes, ${tweet.metrics.retweets} retweets`;
  
  return `Tweet by ${author}: "${text}" (${engagement})`;
};

// Content validation utilities
export const isValidTweetText = (text: string): boolean => {
  return text.length > 0 && text.length <= 280;
};

export const sanitizeTweetText = (text: string): string => {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[^\w\s#@.!?'"()-]/g, '')
    .trim();
};

// AI suggestion utilities
export const formatSuggestionForTwitter = (suggestion: string): string => {
  return suggestion
    .replace(/\n+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .substring(0, 280);
};

export const estimateTokens = (text: string): number => {
  // Rough estimation: ~4 characters per token
  return Math.ceil(text.length / 4);
};

// Model selection utilities
export const getRecommendedModel = (
  models: OpenRouterModel[],
  preference?: 'speed' | 'cost' | 'quality'
): OpenRouterModel => {
  if (!models.length) throw new Error('No models available');
  
  switch (preference) {
    case 'speed':
      return models.reduce((fastest, model) => 
        model.id.includes('8b') || model.id.includes('7b') ? model : fastest
      , models[0]);
    
    case 'cost':
      return models.reduce((cheapest, model) => 
        model.pricing.prompt < cheapest.pricing.prompt ? model : cheapest
      , models[0]);
    
    case 'quality':
      return models.reduce((best, model) => 
        model.id.includes('claude-3') || model.id.includes('gpt-4') ? model : best
      , models[0]);
    
    default:
      return models[0];
  }
};

// Error handling utilities
export const isOpenXError = (error: any): boolean => {
  return error && typeof error === 'object' && 'code' in error && 'message' in error;
};

export const createOpenXError = (
  code: string,
  message: string,
  details?: any
): Error & { code: string; details?: any } => {
  const error = new Error(message) as Error & { code: string; details?: any };
  error.code = code;
  error.details = details;
  return error;
};

// Storage utilities for browser extension
export const storageKeys = {
  AUTH_TOKEN: 'openx_auth_token',
  USER_PREFERENCES: 'openx_user_preferences',
  MODEL_SETTINGS: 'openx_model_settings',
  USAGE_STATS: 'openx_usage_stats',
  EXTENSION_CONFIG: 'openx_extension_config'
} as const;

// Date formatting utilities
export const formatDate = (date: string | Date): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const isRecent = (date: string | Date, hours: number = 24): boolean => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffHours = (now.getTime() - d.getTime()) / (1000 * 60 * 60);
  return diffHours <= hours;
};

// URL validation utilities
export const isValidTwitterUrl = (url: string): boolean => {
  const twitterUrlPattern = /^https?:\/\/(www\.)?(twitter\.com|x\.com)\/\w+\/status\/\d+/;
  return twitterUrlPattern.test(url);
};

export const extractTweetIdFromUrl = (url: string): string | null => {
  const match = url.match(/status\/(\d+)/);
  return match ? match[1] : null;
};
