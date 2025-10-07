// User and Authentication Types
export interface User {
  id: string;
  email: string;
  name?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface ApiKey {
  id: string;
  user_id: string;
  provider: 'openrouter';
  key_hash: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// OpenRouter AI Types
export interface OpenRouterModel {
  id: string;
  name: string;
  provider: string;
  context_length: number;
  pricing: {
    prompt: number;
    completion: number;
  };
  top_provider?: {
    context_length: number;
    max_completion_tokens: number;
    is_moderated: boolean;
  };
}

export interface AIModel {
  id: string;
  name: string;
  provider: string;
  description?: string;
  costPerToken: number;
  maxTokens: number;
  speed: 'fast' | 'medium' | 'slow';
  quality: 'basic' | 'standard' | 'premium';
  isFree: boolean;
}

// X.com (Twitter) Types
export interface Tweet {
  id: string;
  text: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatar?: string;
    bio?: string;
    verified: boolean;
  };
  createdAt: string;
  metrics: {
    likes: number;
    retweets: number;
    replies: number;
    views?: number;
  };
  media?: {
    type: 'image' | 'video' | 'gif';
    url: string;
    alt?: string;
  }[];
  isRetweet: boolean;
  isReply: boolean;
  inReplyToId?: string;
  threadId?: string;
}

// AI Suggestion Types
export interface AISuggestion {
  id: string;
  tweetId: string;
  modelId: string;
  type: 'agree' | 'disagree' | 'neutral' | 'question' | 'insightful';
  tone: 'professional' | 'casual' | 'witty' | 'supportive' | 'critical';
  content: string;
  estimatedCost: number;
  estimatedTokens: number;
  createdAt: string;
  metadata: {
    confidence: number;
    relevanceScore: number;
    processingTime: number;
  };
}

export interface SuggestionRequest {
  tweetId: string;
  modelId: string;
  type?: AISuggestion['type'];
  tone?: AISuggestion['tone'];
  context?: {
    userBio?: string;
    recentTweets?: string[];
    conversationHistory?: string[];
  };
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata?: {
    requestId: string;
    timestamp: string;
    processingTime: number;
  };
}

// Usage Analytics Types
export interface UsageEvent {
  id: string;
  userId: string;
  type: 'suggestion_generated' | 'model_switched' | 'tweet_analyzed' | 'api_key_added';
  data: any;
  timestamp: string;
  metadata: {
    userAgent?: string;
    extensionVersion?: string;
    modelId?: string;
    cost?: number;
  };
}

export interface UsageStats {
  totalSuggestions: number;
  totalCost: number;
  averageResponseTime: number;
  modelUsage: Record<string, number>;
  dailyUsage: Array<{
    date: string;
    suggestions: number;
    cost: number;
  }>;
  monthlyUsage: Array<{
    month: string;
    suggestions: number;
    cost: number;
  }>;
}

// Extension Configuration Types
export interface ExtensionConfig {
  apiEndpoint: string;
  models: AIModel[];
  defaultModel: string;
  features: {
    autoSuggest: boolean;
    costWarnings: boolean;
    usageTracking: boolean;
    keyboardShortcuts: boolean;
  };
  ui: {
    theme: 'light' | 'dark' | 'auto';
    position: 'left' | 'right' | 'bottom';
    animations: boolean;
  };
}

// Message Passing Types (for extension communication)
export interface ExtensionMessage<T = any> {
  type: string;
  payload: T;
  source: 'popup' | 'content' | 'background';
  timestamp: string;
}

export interface GenerateSuggestionMessage extends ExtensionMessage<SuggestionRequest> {
  type: 'GENERATE_SUGGESTION';
}

export interface SuggestionResponseMessage extends ExtensionMessage<AISuggestion> {
  type: 'SUGGESTION_RESPONSE';
}

export interface AuthTokenMessage extends ExtensionMessage<{ token: string }> {
  type: 'AUTH_TOKEN';
}

// Error Types
export interface OpenXError {
  code: string;
  message: string;
  statusCode?: number;
  details?: any;
}

export const ErrorCodes = {
  // Authentication errors
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  UNAUTHORIZED: 'UNAUTHORIZED',
  
  // API errors
  API_KEY_INVALID: 'API_KEY_INVALID',
  API_KEY_MISSING: 'API_KEY_MISSING',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  MODEL_NOT_FOUND: 'MODEL_NOT_FOUND',
  
  // Content errors
  TWEET_NOT_FOUND: 'TWEET_NOT_FOUND',
  CONTENT_EXTRACTION_FAILED: 'CONTENT_EXTRACTION_FAILED',
  
  // Suggestion errors
  SUGGESTION_GENERATION_FAILED: 'SUGGESTION_GENERATION_FAILED',
  INVALID_REQUEST: 'INVALID_REQUEST',
  
  // System errors
  NETWORK_ERROR: 'NETWORK_ERROR',
  SERVER_ERROR: 'SERVER_ERROR',
  TIMEOUT: 'TIMEOUT'
} as const;

export type ErrorCode = typeof ErrorCodes[keyof typeof ErrorCodes];
