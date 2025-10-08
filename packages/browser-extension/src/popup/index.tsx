import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  UserCircleIcon,
  KeyIcon,
  CpuChipIcon,
  ChartBarIcon,
  ArrowRightOnRectangleIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  SparklesIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/outline';

interface AuthData {
  token?: string;
  user?: {
    id: string;
    email: string;
  };
}

interface Settings {
  autoSuggest: boolean;
  defaultTone: string;
  maxSuggestions: number;
}

interface UsageStats {
  totalSuggestions: number;
  totalCost: number;
  totalTokens: number;
  modelsUsed: string[];
}

export default function Popup() {
  const [authData, setAuthData] = useState<AuthData>({});
  const [settings, setSettings] = useState<Settings>({
    autoSuggest: true,
    defaultTone: 'casual',
    maxSuggestions: 3,
  });
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'settings' | 'login'>('dashboard');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Load auth data
      const authResult = await chrome.storage.local.get(['authToken', 'user']);
      setAuthData({
        token: authResult.authToken,
        user: authResult.user,
      });

      // Load settings
      const settingsResult = await chrome.storage.local.get(['settings']);
      if (settingsResult.settings) {
        setSettings(settingsResult.settings);
      }

      // Load usage stats if authenticated
      if (authResult.authToken) {
        loadUsageStats();
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const loadUsageStats = async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'GET_USAGE_STATS',
        payload: {},
      });

      if (response.success) {
        setUsageStats(response.data);
      }
    } catch (error) {
      console.error('Error loading usage stats:', error);
    }
  };

  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'AUTHENTICATE',
        payload: { email, password },
      });

      if (response.success) {
        setAuthData({
          token: response.data.session.access_token,
          user: response.data.user,
        });
        setActiveTab('dashboard');
        await loadUsageStats();
      } else {
        alert(response.error || 'Login failed');
      }
    } catch (error) {
      alert('Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await chrome.runtime.sendMessage({ type: 'LOGOUT' });
      setAuthData({});
      setUsageStats(null);
      setActiveTab('login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const handleSettingsUpdate = async (newSettings: Partial<Settings>) => {
    const updatedSettings = { ...settings, ...newSettings };
    setSettings(updatedSettings);
    
    try {
      await chrome.runtime.sendMessage({
        type: 'UPDATE_SETTINGS',
        payload: updatedSettings,
      });
    } catch (error) {
      console.error('Failed to update settings:', error);
    }
  };

  const openDashboard = () => {
    chrome.tabs.create({
      url: 'https://localhost:3000/dashboard',
    });
  };

  const isExtensionOnX = () => {
    return window.location.href.includes('x.com') || window.location.href.includes('twitter.com');
  };

  if (!authData.token) {
    return <LoginForm onLogin={handleLogin} loading={loading} />;
  }

  return (
    <div className="w-80 bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <SparklesIcon className="h-6 w-6" />
            <span className="font-bold text-lg">OpenX</span>
          </div>
          <button
            onClick={() => setActiveTab(activeTab === 'dashboard' ? 'settings' : 'dashboard')}
            className="p-1 hover:bg-white/20 rounded"
          >
            <Cog6ToothIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="text-sm opacity-90">
          {authData.user?.email}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {activeTab === 'dashboard' ? (
          <DashboardTab
            usageStats={usageStats}
            settings={settings}
            isExtensionOnX={isExtensionOnX()}
            onOpenDashboard={openDashboard}
            onLogout={handleLogout}
          />
        ) : (
          <SettingsTab
            settings={settings}
            onSettingsUpdate={handleSettingsUpdate}
          />
        )}
      </div>
    </div>
  );
}

function DashboardTab({
  usageStats,
  settings,
  isExtensionOnX,
  onOpenDashboard,
  onLogout,
}: {
  usageStats: UsageStats | null;
  settings: Settings;
  isExtensionOnX: boolean;
  onOpenDashboard: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="space-y-4">
      {/* Status */}
      <div className="flex items-center space-x-2 p-3 bg-green-50 border border-green-200 rounded-lg">
        <CheckCircleIcon className="h-5 w-5 text-green-600" />
        <span className="text-sm text-green-800">Extension Active</span>
      </div>

      {!isExtensionOnX && (
        <div className="flex items-center space-x-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600" />
          <span className="text-sm text-yellow-800">
            Visit X.com to use AI suggestions
          </span>
        </div>
      )}

      {/* Usage Stats */}
      {usageStats && (
        <div className="space-y-3">
          <h3 className="font-semibold text-gray-900">Usage Statistics</h3>
          
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-2 mb-1">
                <CpuChipIcon className="h-4 w-4 text-blue-600" />
                <span className="text-xs text-gray-600">Suggestions</span>
              </div>
              <div className="text-lg font-semibold text-gray-900">
                {usageStats.totalSuggestions}
              </div>
            </div>

            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-2 mb-1">
                <ChartBarIcon className="h-4 w-4 text-green-600" />
                <span className="text-xs text-gray-600">Total Cost</span>
              </div>
              <div className="text-lg font-semibold text-gray-900">
                ${usageStats.totalCost.toFixed(3)}
              </div>
            </div>
          </div>

          {usageStats.modelsUsed.length > 0 && (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="text-xs text-gray-600 mb-1">Models Used</div>
              <div className="text-sm text-gray-900">
                {usageStats.modelsUsed.slice(0, 3).join(', ')}
                {usageStats.modelsUsed.length > 3 && ` +${usageStats.modelsUsed.length - 3} more`}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Settings Preview */}
      <div className="space-y-3">
        <h3 className="font-semibold text-gray-900">Current Settings</h3>
        
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Auto-suggest</span>
            <span className={settings.autoSuggest ? 'text-green-600' : 'text-gray-400'}>
              {settings.autoSuggest ? 'On' : 'Off'}
            </span>
          </div>
          
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Default tone</span>
            <span className="text-gray-900 capitalize">{settings.defaultTone}</span>
          </div>
          
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Max suggestions</span>
            <span className="text-gray-900">{settings.maxSuggestions}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2">
        <button
          onClick={onOpenDashboard}
          className="w-full btn-primary justify-center"
        >
          Open Full Dashboard
        </button>
        
        <button
          onClick={onLogout}
          className="w-full btn-outline justify-center"
        >
          <ArrowRightOnRectangleIcon className="h-4 w-4 mr-2" />
          Sign Out
        </button>
      </div>
    </div>
  );
}

function SettingsTab({
  settings,
  onSettingsUpdate,
}: {
  settings: Settings;
  onSettingsUpdate: (settings: Partial<Settings>) => void;
}) {
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-gray-900">Settings</h3>

      <div className="space-y-4">
        <div>
          <label className="flex items-center space-x-3">
            <input
              type="checkbox"
              checked={settings.autoSuggest}
              onChange={(e) => onSettingsUpdate({ autoSuggest: e.target.checked })}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">Auto-suggest on tweets</span>
          </label>
          <p className="mt-1 text-xs text-gray-500">
            Automatically show AI suggestion buttons on tweets
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Default tone
          </label>
          <select
            value={settings.defaultTone}
            onChange={(e) => onSettingsUpdate({ defaultTone: e.target.value })}
            className="w-full input-field text-sm"
          >
            <option value="casual">Casual</option>
            <option value="professional">Professional</option>
            <option value="witty">Witty</option>
            <option value="supportive">Supportive</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Max suggestions per tweet
          </label>
          <select
            value={settings.maxSuggestions}
            onChange={(e) => onSettingsUpdate({ maxSuggestions: parseInt(e.target.value) })}
            className="w-full input-field text-sm"
          >
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
            <option value={4}>4</option>
            <option value={5}>5</option>
          </select>
        </div>
      </div>

      <div className="pt-4 border-t border-gray-200">
        <button
          onClick={() => chrome.tabs.create({ url: 'https://localhost:3000/dashboard' })}
          className="w-full btn-outline justify-center text-sm"
        >
          <KeyIcon className="h-4 w-4 mr-2" />
          Manage API Keys
        </button>
      </div>
    </div>
  );
}

function LoginForm({
  onLogin,
  loading,
}: {
  onLogin: (email: string, password: string) => void;
  loading: boolean;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email && password) {
      onLogin(email, password);
    }
  };

  return (
    <div className="w-80 bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="flex items-center space-x-2">
          <SparklesIcon className="h-6 w-6" />
          <span className="font-bold text-lg">OpenX</span>
        </div>
        <div className="text-sm opacity-90 mt-1">
          Sign in to your account
        </div>
      </div>

      {/* Login Form */}
      <div className="p-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full input-field text-sm"
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full input-field text-sm"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading || !email || !password}
            className="w-full btn-primary justify-center disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="loading-spinner mr-2" />
                Signing in...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="mt-4 text-center">
          <a
            href="https://localhost:3000/auth/register"
            target="_blank"
            className="text-sm text-blue-600 hover:text-blue-500"
          >
            Don't have an account? Sign up
          </a>
        </div>

        <div className="mt-6 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start space-x-2">
            <ExclamationTriangleIcon className="h-4 w-4 text-blue-600 mt-0.5" />
            <div className="text-xs text-blue-800">
              <strong>New to OpenX?</strong> Visit our dashboard to create an account and add your OpenRouter API key.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Initialize the popup
const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<Popup />);
}
