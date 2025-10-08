'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { createClient, supabase } from '@openx/shared';
import { 
  UserCircleIcon, 
  KeyIcon, 
  CpuChipIcon, 
  ChartBarIcon,
  ArrowRightOnRectangleIcon,
  PlusIcon,
  TrashIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [apiKeys, setApiKeys] = useState<any[]>([]);
  const [showAddKeyForm, setShowAddKeyForm] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [newApiKey, setNewApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      router.push('/auth/login');
      return;
    }

    setUser(session.user);
    loadUserData(session.user.id);
  };

  const loadUserData = async (userId: string) => {
    try {
      // Load profile
      const profileData = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (profileData.data) {
        setProfile(profileData.data);
      }

      // Load API keys
      const keysData = await supabase
        .from('api_keys')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      
      if (keysData.data) {
        setApiKeys(keysData.data);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/');
  };

  const handleAddApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newKeyName.trim() || !newApiKey.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    setLoading(true);
    
    try {
      // In a real implementation, you would encrypt the API key on the server
      // For now, we'll store it directly (this is not secure for production)
      const { error } = await supabase
        .from('api_keys')
        .insert({
          user_id: user.id,
          provider: 'openrouter',
          encrypted_key: newApiKey, // TODO: Encrypt this
          key_name: newKeyName,
        });

      if (error) throw error;

      toast.success('API key added successfully!');
      setNewKeyName('');
      setNewApiKey('');
      setShowAddKeyForm(false);
      loadUserData(user.id);
    } catch (error: any) {
      toast.error(error.message || 'Failed to add API key');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteApiKey = async (keyId: string) => {
    if (!confirm('Are you sure you want to delete this API key?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('api_keys')
        .update({ is_active: false })
        .eq('id', keyId)
        .eq('user_id', user.id);

      if (error) throw error;

      toast.success('API key deleted successfully!');
      loadUserData(user.id);
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete API key');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <UserCircleIcon className="h-8 w-8 text-gray-400" />
                <span className="text-sm font-medium text-gray-700">
                  {profile?.full_name || user.email}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-gray-600"
                title="Logout"
              >
                <ArrowRightOnRectangleIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-blue-100 p-3 rounded-lg">
                <CpuChipIcon className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">API Usage</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {profile?.api_usage_count || 0}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-green-100 p-3 rounded-lg">
                <ChartBarIcon className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Monthly Spend</p>
                <p className="text-2xl font-semibold text-gray-900">
                  ${profile?.monthly_spend?.toFixed(2) || '0.00'}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-purple-100 p-3 rounded-lg">
                <KeyIcon className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">API Keys</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {apiKeys.length}
                </p>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-yellow-100 p-3 rounded-lg">
                <UserCircleIcon className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Plan</p>
                <p className="text-lg font-semibold text-gray-900 capitalize">
                  {profile?.subscription_tier || 'Free'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* API Keys Section */}
        <div className="card mb-8">
          <div className="card-header">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">API Keys</h2>
              <button
                onClick={() => setShowAddKeyForm(!showAddKeyForm)}
                className="btn-primary"
              >
                <PlusIcon className="h-4 w-4 mr-2" />
                Add API Key
              </button>
            </div>
          </div>
          <div className="card-body">
            {showAddKeyForm && (
              <form onSubmit={handleAddApiKey} className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="text-md font-medium text-gray-900 mb-4">Add OpenRouter API Key</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="form-label">Key Name</label>
                    <input
                      type="text"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      className="input-field"
                      placeholder="My API Key"
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">API Key</label>
                    <div className="relative">
                      <input
                        type={showApiKey ? 'text' : 'password'}
                        value={newApiKey}
                        onChange={(e) => setNewApiKey(e.target.value)}
                        className="input-field pr-10"
                        placeholder="sk-or-v1-..."
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showApiKey ? (
                          <EyeSlashIcon className="h-4 w-4" />
                        ) : (
                          <EyeIcon className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Get your API key from{' '}
                    <a 
                      href="https://openrouter.ai/keys" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-500"
                    >
                      OpenRouter Dashboard
                    </a>
                  </p>
                  <div className="space-x-2">
                    <button
                      type="button"
                      onClick={() => setShowAddKeyForm(false)}
                      className="btn-outline"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="btn-primary disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <div className="loading-spinner mr-2" />
                          Adding...
                        </>
                      ) : (
                        'Add Key'
                      )}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {apiKeys.length === 0 ? (
              <div className="text-center py-8">
                <KeyIcon className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900">No API keys</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Add your OpenRouter API key to start using AI suggestions
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {apiKeys.map((key) => (
                  <div key={key.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <h4 className="font-medium text-gray-900">{key.key_name}</h4>
                      <p className="text-sm text-gray-500">
                        Added {new Date(key.created_at).toLocaleDateString()}
                        {key.last_used_at && (
                          <span> • Last used {new Date(key.last_used_at).toLocaleDateString()}</span>
                        )}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDeleteApiKey(key.id)}
                      className="p-2 text-red-600 hover:text-red-700"
                      title="Delete API key"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Getting Started Guide */}
        {!apiKeys.length && (
          <div className="card">
            <div className="card-body">
              <h2 className="text-lg font-medium text-gray-900 mb-4">Getting Started</h2>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">
                    1
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Add your OpenRouter API Key</h3>
                    <p className="text-sm text-gray-600">
                      Sign up at OpenRouter.ai and add your API key above to access 100+ AI models.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">
                    2
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Install the Browser Extension</h3>
                    <p className="text-sm text-gray-600">
                      Download and install the OpenX extension for Chrome or Firefox.
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-medium">
                    3
                  </div>
                  <div>
                    <h3 className="font-medium text-gray-900">Start Using AI Suggestions</h3>
                    <p className="text-sm text-gray-600">
                      Visit X.com and see intelligent reply suggestions appear automatically.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
