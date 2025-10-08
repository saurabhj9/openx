/**
 * Content Script for OpenX Extension
 * Handles DOM analysis and injection of AI suggestions on X.com
 */

// Types for X.com tweet data
interface TweetData {
  id: string;
  text: string;
  author: {
    name: string;
    handle: string;
    avatar?: string;
    bio?: string;
  };
  timestamp: string;
  stats?: {
    likes: number;
    retweets: number;
    replies: number;
  };
  isRetweet?: boolean;
  isReply?: boolean;
  threadId?: string;
}

interface OpenXButton {
  element: HTMLElement;
  tweetData: TweetData;
  suggestionContainer?: HTMLElement;
}

class XContentAnalyzer {
  private buttons: Map<string, OpenXButton> = new Map();
  private observer: MutationObserver | null = null;
  private isProcessing = false;

  constructor() {
    this.init();
  }

  private init() {
    console.log('OpenX: Content script loaded');
    
    // Start observing DOM changes
    this.startObserving();
    
    // Process initial tweets
    this.processTweets();
    
    // Listen for messages from background script
    chrome.runtime.onMessage.addListener(this.handleMessage.bind(this));
  }

  private startObserving() {
    if (this.observer) {
      this.observer.disconnect();
    }

    this.observer = new MutationObserver((mutations) => {
      if (this.isProcessing) return;
      
      let shouldProcess = false;
      for (const mutation of mutations) {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          // Check if any added nodes contain tweets
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              const element = node as Element;
              if (this.isTweetContainer(element) || element.querySelector('[data-testid="tweet"]')) {
                shouldProcess = true;
                break;
              }
            }
          }
        }
      }
      
      if (shouldProcess) {
        // Debounce processing
        setTimeout(() => this.processTweets(), 500);
      }
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  private isTweetContainer(element: Element): boolean {
    return (
      element.getAttribute('data-testid') === 'tweet' ||
      element.closest('[data-testid="tweet"]') !== null
    );
  }

  private processTweets() {
    if (this.isProcessing) return;
    this.isProcessing = true;

    try {
      const tweetElements = document.querySelectorAll('[data-testid="tweet"]');
      
      tweetElements.forEach((tweetElement) => {
        const tweetId = this.getTweetId(tweetElement);
        if (tweetId && !this.buttons.has(tweetId)) {
          const tweetData = this.extractTweetData(tweetElement);
          if (tweetData) {
            this.addOpenXButton(tweetElement, tweetData);
          }
        }
      });
    } catch (error) {
      console.error('OpenX: Error processing tweets:', error);
    } finally {
      this.isProcessing = false;
    }
  }

  private getTweetId(tweetElement: Element): string | null {
    // Try to extract tweet ID from the link element
    const linkElement = tweetElement.querySelector('a[href*="/status/"]');
    if (linkElement) {
      const href = linkElement.getAttribute('href');
      if (href) {
        const match = href.match(/\/status\/(\d+)/);
        if (match) {
          return match[1];
        }
      }
    }

    // Fallback: try to get ID from time element
    const timeElement = tweetElement.querySelector('time');
    if (timeElement) {
      const datetime = timeElement.getAttribute('datetime');
      if (datetime) {
        return datetime;
      }
    }

    return null;
  }

  private extractTweetData(tweetElement: Element): TweetData | null {
    try {
      const tweetId = this.getTweetId(tweetElement);
      if (!tweetId) return null;

      // Extract tweet text
      const textElement = tweetElement.querySelector('[data-testid="tweetText"]');
      const text = textElement?.textContent?.trim() || '';

      // Extract author information
      const authorElement = tweetElement.querySelector('[data-testid="User-Name"]');
      const nameElement = authorElement?.querySelector('span span');
      const handleElement = authorElement?.querySelector('a');
      
      const name = nameElement?.textContent?.trim() || '';
      const handle = handleElement?.textContent?.trim().replace('@', '') || '';
      
      // Extract timestamp
      const timeElement = tweetElement.querySelector('time');
      const timestamp = timeElement?.getAttribute('datetime') || '';

      // Extract stats
      const stats = this.extractTweetStats(tweetElement);

      // Check if it's a retweet or reply
      const isRetweet = tweetElement.querySelector('[data-testid="socialContext"]')?.textContent?.includes('Retweeted') || false;
      const isReply = tweetElement.getAttribute('data-testid')?.includes('reply') || false;

      return {
        id: tweetId,
        text,
        author: {
          name,
          handle,
        },
        timestamp,
        stats,
        isRetweet,
        isReply,
      };
    } catch (error) {
      console.error('OpenX: Error extracting tweet data:', error);
      return null;
    }
  }

  private extractTweetStats(tweetElement: Element) {
    const statsElements = tweetElement.querySelectorAll('[role="group"] [data-testid]');
    const stats = {
      likes: 0,
      retweets: 0,
      replies: 0,
    };

    statsElements.forEach((element) => {
      const testId = element.getAttribute('data-testid');
      const text = element.textContent?.trim() || '';
      const number = this.extractNumberFromText(text);

      if (testId?.includes('like')) {
        stats.likes = number;
      } else if (testId?.includes('retweet')) {
        stats.retweets = number;
      } else if (testId?.includes('reply')) {
        stats.replies = number;
      }
    });

    return stats;
  }

  private extractNumberFromText(text: string): number {
    const match = text.match(/[\d,]+/);
    return match ? parseInt(match[0].replace(/,/g, ''), 10) : 0;
  }

  private addOpenXButton(tweetElement: Element, tweetData: TweetData) {
    try {
      // Find the action bar (where reply, retweet, like buttons are)
      const actionBar = tweetElement.querySelector('[role="group"]');
      if (!actionBar) return;

      // Create OpenX button
      const button = document.createElement('button');
      button.className = 'openx-suggest-btn';
      button.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
        </svg>
        <span>AI Suggest</span>
      `;
      
      // Add button styles
      Object.assign(button.style, {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '8px 16px',
        margin: '0 8px',
        backgroundColor: '#1d9bf0',
        color: 'white',
        border: 'none',
        borderRadius: '9999px',
        cursor: 'pointer',
        fontSize: '13px',
        fontWeight: '700',
        transition: 'background-color 0.2s',
      });

      // Add hover effect
      button.addEventListener('mouseenter', () => {
        button.style.backgroundColor = '#1a8cd8';
      });
      
      button.addEventListener('mouseleave', () => {
        button.style.backgroundColor = '#1d9bf0';
      });

      // Add click handler
      button.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.handleSuggestClick(tweetData, button);
      });

      // Insert button into action bar
      actionBar.appendChild(button);

      // Store button reference
      this.buttons.set(tweetData.id, {
        element: button,
        tweetData,
      });
    } catch (error) {
      console.error('OpenX: Error adding button:', error);
    }
  }

  private async handleSuggestClick(tweetData: TweetData, button: HTMLElement) {
    try {
      // Show loading state
      button.innerHTML = `
        <div class="openx-spinner"></div>
        <span>Generating...</span>
      `;
      button.disabled = true;

      // Get user's authentication status
      const { token, user } = await this.getAuthData();
      
      if (!token || !user) {
        this.showMessage(button, 'Please login to use AI suggestions');
        return;
      }

      // Send request to background script
      const response = await chrome.runtime.sendMessage({
        type: 'GENERATE_SUGGESTION',
        payload: {
          tweetData,
          user,
          token,
        },
      });

      if (response.success) {
        this.showSuggestions(tweetData, button, response.data);
      } else {
        this.showMessage(button, response.error || 'Failed to generate suggestion');
      }
    } catch (error) {
      console.error('OpenX: Error generating suggestion:', error);
      this.showMessage(button, 'Failed to generate suggestion');
    }
  }

  private async getAuthData(): Promise<{ token?: string; user?: any }> {
    try {
      const result = await chrome.storage.local.get(['authToken', 'user']);
      return {
        token: result.authToken,
        user: result.user,
      };
    } catch (error) {
      console.error('OpenX: Error getting auth data:', error);
      return {};
    }
  }

  private showSuggestions(tweetData: TweetData, button: HTMLElement, suggestions: any) {
    try {
      const buttonData = this.buttons.get(tweetData.id);
      if (!buttonData) return;

      // Create suggestion container
      const container = document.createElement('div');
      container.className = 'openx-suggestions-container';
      
      container.innerHTML = `
        <div class="openx-suggestions-header">
          <h4>AI Suggestions</h4>
          <button class="openx-close-btn" title="Close">×</button>
        </div>
        <div class="openx-suggestions-list">
          ${suggestions.suggestions.map((suggestion: any, index: number) => `
            <div class="openx-suggestion-item" data-index="${index}">
              <div class="openx-suggestion-text">${this.escapeHtml(suggestion.text)}</div>
              <div class="openx-suggestion-actions">
                <button class="openx-use-btn" data-suggestion="${this.escapeHtml(suggestion.text)}">Use This</button>
                <button class="openx-regenerate-btn" data-index="${index}">Regenerate</button>
              </div>
              <div class="openx-suggestion-meta">
                Model: ${suggestion.model.name} • Cost: $${suggestion.cost.toFixed(4)}
              </div>
            </div>
          `).join('')}
        </div>
      `;

      // Add styles
      Object.assign(container.style, {
        position: 'absolute',
        top: '100%',
        left: '0',
        right: '0',
        backgroundColor: 'white',
        border: '1px solid #e1e8ed',
        borderRadius: '16px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
        zIndex: '10000',
        marginTop: '8px',
        maxWidth: '400px',
      });

      // Position container relative to button
      const buttonRect = button.getBoundingClientRect();
      container.style.position = 'fixed';
      container.style.top = `${buttonRect.bottom + 8}px`;
      container.style.left = `${buttonRect.left}px`;
      container.style.width = `${Math.min(400, window.innerWidth - buttonRect.left - 16)}px`;

      // Add event listeners
      this.addSuggestionEventListeners(container, tweetData);

      // Insert container
      document.body.appendChild(container);

      // Store reference
      buttonData.suggestionContainer = container;

      // Reset button
      button.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
        </svg>
        <span>AI Suggest</span>
      `;
      button.disabled = false;
    } catch (error) {
      console.error('OpenX: Error showing suggestions:', error);
      this.showMessage(button, 'Error showing suggestions');
    }
  }

  private addSuggestionEventListeners(container: HTMLElement, tweetData: TweetData) {
    // Close button
    const closeBtn = container.querySelector('.openx-close-btn');
    closeBtn?.addEventListener('click', () => {
      container.remove();
      this.hideSuggestions(tweetData.id);
    });

    // Use suggestion buttons
    const useButtons = container.querySelectorAll('.openx-use-btn');
    useButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const suggestion = (e.target as HTMLElement).getAttribute('data-suggestion');
        if (suggestion) {
          this.useSuggestion(suggestion, tweetData);
        }
      });
    });

    // Regenerate buttons
    const regenerateButtons = container.querySelectorAll('.openx-regenerate-btn');
    regenerateButtons.forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        const index = parseInt((e.target as HTMLElement).getAttribute('data-index') || '0');
        await this.regenerateSuggestion(tweetData, index);
      });
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!container.contains(e.target as Node)) {
        container.remove();
        this.hideSuggestions(tweetData.id);
      }
    }, { once: true });
  }

  private useSuggestion(suggestion: string, tweetData: TweetData) {
    try {
      // Find the reply box for this tweet
      const replyButton = document.querySelector(`[data-testid="reply"][href*="/status/${tweetData.id}"]`);
      if (replyButton) {
        replyButton.click();
        
        // Wait for reply box to appear
        setTimeout(() => {
          const replyBox = document.querySelector('[data-testid="tweetTextarea_0"]') as HTMLElement;
          if (replyBox) {
            replyBox.focus();
            replyBox.textContent = suggestion;
            
            // Trigger input event
            const event = new Event('input', { bubbles: true });
            replyBox.dispatchEvent(event);
          }
        }, 500);
      }
      
      this.hideSuggestions(tweetData.id);
    } catch (error) {
      console.error('OpenX: Error using suggestion:', error);
    }
  }

  private async regenerateSuggestion(tweetData: TweetData, index: number) {
    // Implementation for regenerating specific suggestion
    // This would require additional API call with different parameters
    console.log('OpenX: Regenerating suggestion', { tweetData, index });
  }

  private hideSuggestions(tweetId: string) {
    const buttonData = this.buttons.get(tweetId);
    if (buttonData?.suggestionContainer) {
      buttonData.suggestionContainer.remove();
      buttonData.suggestionContainer = undefined;
    }
  }

  private showMessage(button: HTMLElement, message: string) {
    button.innerHTML = `<span>${message}</span>`;
    button.style.backgroundColor = '#e11d48';
    
    setTimeout(() => {
      button.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
        </svg>
        <span>AI Suggest</span>
      `;
      button.style.backgroundColor = '#1d9bf0';
      button.disabled = false;
    }, 3000);
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  private handleMessage(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) {
    switch (message.type) {
      case 'EXTRACT_TWEET_DATA':
        const tweetData = this.extractCurrentTweetData();
        sendResponse({ success: true, data: tweetData });
        break;
      
      case 'RESCAN_TWEETS':
        this.processTweets();
        sendResponse({ success: true });
        break;
      
      default:
        sendResponse({ success: false, error: 'Unknown message type' });
    }
  }

  private extractCurrentTweetData(): TweetData | null {
    // Extract data from currently focused tweet
    const activeElement = document.activeElement;
    const tweetContainer = activeElement?.closest('[data-testid="tweet"]');
    
    if (tweetContainer) {
      return this.extractTweetData(tweetContainer);
    }
    
    return null;
  }

  // Cleanup method
  public destroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
    
    // Remove all buttons
    this.buttons.forEach((buttonData) => {
      buttonData.element.remove();
      if (buttonData.suggestionContainer) {
        buttonData.suggestionContainer.remove();
      }
    });
    
    this.buttons.clear();
  }
}

// Initialize the content analyzer
if (typeof window !== 'undefined') {
  new XContentAnalyzer();
}
