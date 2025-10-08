/**
 * Background Script for OpenX Extension
 * Handles API communication, authentication, and data management
 */

interface AuthData {
  token?: string;
  user?: {
    id: string;
    email: string;
  };
}

interface SuggestionRequest {
  tweetData: {
    id: string;
    text: string;
    author: {
      name: string;
      handle: string;
    };
    timestamp: string;
    stats?: {
      likes: number;
      retweets: number;
      replies: number;
    };
  };
  user: any;
  token: string;
}

interface AIModel {
  id: string;
  provider_id: string;
  name: string;
  pricing_input: number;
  pricing_output: number;
  is_free: boolean;
}

class OpenXBackground {
  private apiUrl: string;
  private authData: AuthData = {};

  constructor() {
    // Initialize API URL from environment or default
    this.apiUrl = process.env.API_URL || 'http://localhost:3001/api';
    
    this.init();
  }

  private init() {
    console.log('OpenX: Background script loaded');
    
    // Load stored auth data
    this.loadAuthData();
    
    // Set up message listeners
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
    
    // Set up authentication state listener
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message.type === 'AUTH_STATE_CHANGED') {
        this.authData = message.payload;
        this.saveAuthData();
      }
    });
    
    // Handle extension installation
    chrome.runtime.onInstalled.addListener(this.handleInstall.bind(this));
  }

  private handleInstall(details: chrome.runtime.InstalledDetails) {
    if (details.reason === 'install') {
      console.log('OpenX: Extension installed');
      
      // Set default settings
      chrome.storage.local.set({
        settings: {
          autoSuggest: true,
          defaultTone: 'casual',
          maxSuggestions: 3,
        },
      });
      
      // Open welcome page
      chrome.tabs.create({
        url: chrome.runtime.getURL('popup.html?action=welcome'),
      });
    }
  }

  private async loadAuthData() {
    try {
      const result = await chrome.storage.local.get(['authToken', 'user']);
      this.authData = {
        token: result.authToken,
        user: result.user,
      };
    } catch (error) {
      console.error('OpenX: Error loading auth data:', error);
    }
  }

  private async saveAuthData() {
    try {
      await chrome.storage.local.set({
        authToken: this.authData.token,
        user: this.authData.user,
      });
    } catch (error) {
      console.error('OpenX: Error saving auth data:', error);
    }
  }

  private async handleMessage(
    message: any,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response?: any) => void
  ) {
    try {
      switch (message.type) {
        case 'GENERATE_SUGGESTION':
          await this.handleGenerateSuggestion(message.payload, sendResponse);
          break;
        
        case 'AUTHENTICATE':
          await this.handleAuthenticate(message.payload, sendResponse);
          break;
        
        case 'LOGOUT':
          await this.handleLogout(sendResponse);
          break;
        
        case 'GET_MODELS':
          await this.handleGetModels(sendResponse);
          break;
        
        case 'GET_USAGE_STATS':
          await this.handleGetUsageStats(message.payload, sendResponse);
          break;
        
        case 'TEST_API_KEY':
          await this.handleTestApiKey(message.payload, sendResponse);
          break;
        
        case 'UPDATE_SETTINGS':
          await this.handleUpdateSettings(message.payload, sendResponse);
          break;
        
        case 'GET_SETTINGS':
          await this.handleGetSettings(sendResponse);
          break;
        
        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('OpenX: Background script error:', error);
      sendResponse({ success: false, error: 'Internal error' });
    }
  }

  private async handleGenerateSuggestion(payload: SuggestionRequest, sendResponse: (response?: any) => void) {
    try {
      const { tweetData, user, token } = payload;
      
      // Get user settings
      const settings = await this.getSettings();
      
      // Get available models
      const modelsResponse = await this.apiCall('/openrouter/models', 'GET', null, token);
      
      if (!modelsResponse.success) {
        sendResponse(modelsResponse);
        return;
      }
      
      const models: AIModel[] = modelsResponse.data.models;
      
      // Select model (prefer user's default or first available)
      let selectedModel = models[0];
      if (models.length > 0) {
        // Prefer free models for new users
        const freeModel = models.find(m => m.is_free);
        if (freeModel) {
          selectedModel = freeModel;
        }
      }
      
      // Generate suggestions for different tones
      const tones = ['casual', 'professional', 'witty'];
      const suggestions = [];
      
      for (const tone of tones.slice(0, settings.maxSuggestions)) {
        const suggestionResponse = await this.apiCall('/openrouter/generate', 'POST', {
          content: tweetData.text,
          context: {
            tweetAuthor: `${tweetData.author.name} (@${tweetData.author.handle})`,
            tweetText: tweetData.text,
          },
          modelId: selectedModel.id,
          tone,
          maxLength: 280,
        }, token);
        
        if (suggestionResponse.success) {
          suggestions.push({
            text: suggestionResponse.data.suggestion,
            tone,
            model: suggestionResponse.data.model,
            cost: suggestionResponse.data.cost,
            tokens_used: suggestionResponse.data.tokens_used,
          });
        }
      }
      
      if (suggestions.length === 0) {
        sendResponse({ success: false, error: 'Failed to generate suggestions' });
        return;
      }
      
      sendResponse({
        success: true,
        data: {
          suggestions,
          tweetId: tweetData.id,
        },
      });
      
    } catch (error) {
      console.error('OpenX: Error generating suggestions:', error);
      sendResponse({ success: false, error: 'Failed to generate suggestions' });
    }
  }

  private async handleAuthenticate(payload: { email: string; password: string }, sendResponse: (response?: any) => void) {
    try {
      const response = await this.apiCall('/auth/login', 'POST', payload);
      
      if (response.success) {
        this.authData = {
          token: response.data.session.access_token,
          user: response.data.user,
        };
        await this.saveAuthData();
      }
      
      sendResponse(response);
    } catch (error) {
      sendResponse({ success: false, error: 'Authentication failed' });
    }
  }

  private async handleLogout(sendResponse: (response?: any) => void) {
    try {
      if (this.authData.token) {
        await this.apiCall('/auth/logout', 'POST', { token: this.authData.token });
      }
      
      this.authData = {};
      await this.saveAuthData();
      
      sendResponse({ success: true });
    } catch (error) {
      sendResponse({ success: false, error: 'Logout failed' });
    }
  }

  private async handleGetModels(sendResponse: (response?: any) => void) {
    try {
      if (!this.authData.token) {
        sendResponse({ success: false, error: 'Not authenticated' });
        return;
      }
      
      const response = await this.apiCall('/openrouter/models', 'GET', null, this.authData.token);
      sendResponse(response);
    } catch (error) {
      sendResponse({ success: false, error: 'Failed to fetch models' });
    }
  }

  private async handleGetUsageStats(payload: { startDate?: string; endDate?: string }, sendResponse: (response?: any) => void) {
    try {
      if (!this.authData.token) {
        sendResponse({ success: false, error: 'Not authenticated' });
        return;
      }
      
      const params = new URLSearchParams();
      if (payload.startDate) params.append('startDate', payload.startDate);
      if (payload.endDate) params.append('endDate', payload.endDate);
      
      const response = await this.apiCall(`/openrouter/usage?${params}`, 'GET', null, this.authData.token);
      sendResponse(response);
    } catch (error) {
      sendResponse({ success: false, error: 'Failed to fetch usage stats' });
    }
  }

  private async handleTestApiKey(payload: { apiKey: string }, sendResponse: (response?: any) => void) {
    try {
      // This would typically be done on the server for security
      // For now, we'll make the call directly
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${payload.apiKey}`,
          'Content-Type': 'application/json',
        },
      });
      
      if (response.ok) {
        const models = await response.json();
        sendResponse({
          success: true,
          data: {
            valid: true,
            modelCount: models.data?.length || 0,
          },
        });
      } else {
        sendResponse({
          success: false,
          error: 'Invalid API key',
        });
      }
    } catch (error) {
      sendResponse({ success: false, error: 'Failed to test API key' });
    }
  }

  private async handleUpdateSettings(payload: any, sendResponse: (response?: any) => void) {
    try {
      await chrome.storage.local.set({ settings: payload });
      sendResponse({ success: true });
    } catch (error) {
      sendResponse({ success: false, error: 'Failed to update settings' });
    }
  }

  private async handleGetSettings(sendResponse: (response?: any) => void) {
    try {
      const settings = await this.getSettings();
      sendResponse({ success: true, data: settings });
    } catch (error) {
      sendResponse({ success: false, error: 'Failed to get settings' });
    }
  }

  private async getSettings(): Promise<any> {
    const result = await chrome.storage.local.get(['settings']);
    return result.settings || {
      autoSuggest: true,
      defaultTone: 'casual',
      maxSuggestions: 3,
    };
  }

  private async apiCall(endpoint: string, method: string = 'GET', data?: any, token?: string): Promise<any> {
    try {
      const url = `${this.apiUrl}${endpoint}`;
      
      const options: RequestInit = {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      };
      
      if (token) {
        options.headers = {
          ...options.headers,
          'Authorization': `Bearer ${token}`,
        };
      }
      
      if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
      }
      
      const response = await fetch(url, options);
      const responseData = await response.json();
      
      if (!response.ok) {
        return {
          success: false,
          error: responseData.error || `HTTP ${response.status}`,
          status: response.status,
        };
      }
      
      return {
        success: true,
        data: responseData,
      };
    } catch (error) {
      console.error('OpenX: API call error:', error);
      return {
        success: false,
        error: 'Network error',
      };
    }
  }

  // Public methods for external access
  public getAuthData(): AuthData {
    return this.authData;
  }

  public isAuthenticated(): boolean {
    return !!(this.authData.token && this.authData.user);
  }
}

// Initialize the background script
const openXBackground = new OpenXBackground();

// Export for testing
export { openXBackground, OpenXBackground };
