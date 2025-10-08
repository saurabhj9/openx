import Link from 'next/link';
import { ArrowRightIcon, SparklesIcon, ShieldCheckIcon, CpuChipIcon } from '@heroicons/react/24/outline';

export default function HomePage() {
  return (
    <div className="relative min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-grid-pattern opacity-[0.02]" />
      
      {/* Header */}
      <header className="relative z-10">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center space-x-2">
              <SparklesIcon className="h-8 w-8 text-blue-600" />
              <span className="text-2xl font-bold text-gray-900">OpenX</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link 
                href="/auth/login" 
                className="text-gray-600 hover:text-gray-900 font-medium"
              >
                Sign In
              </Link>
              <Link 
                href="/auth/register" 
                className="btn-primary"
              >
                Get Started
                <ArrowRightIcon className="ml-2 h-4 w-4" />
              </Link>
            </div>
          </div>
        </nav>
      </header>

      {/* Main content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h1 className="text-4xl sm:text-6xl font-bold text-gray-900 mb-6">
            AI-Powered
            <span className="text-gradient"> Reply Suggestions</span>
            <br />
            for X (Twitter)
          </h1>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-8">
            Transform your social media interactions with intelligent AI suggestions. 
            Generate witty, professional, or engaging replies instantly using cutting-edge AI models.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Link 
              href="/auth/register" 
              className="btn-primary text-lg px-6 py-3"
            >
              Start Free Trial
              <ArrowRightIcon className="ml-2 h-5 w-5" />
            </Link>
            <Link 
              href="/#features" 
              className="btn-outline text-lg px-6 py-3"
            >
              Learn More
            </Link>
          </div>
        </div>

        {/* Features */}
        <section id="features" className="py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Why Choose OpenX?
            </h2>
            <p className="text-lg text-gray-600">
              Powerful features to enhance your social media presence
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="card p-6 text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-blue-100 rounded-full">
                  <CpuChipIcon className="h-8 w-8 text-blue-600" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                100+ AI Models
              </h3>
              <p className="text-gray-600">
                Access cutting-edge AI models from OpenRouter, including GPT-4, Claude, and open-source alternatives.
              </p>
            </div>

            <div className="card p-6 text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-green-100 rounded-full">
                  <SparklesIcon className="h-8 w-8 text-green-600" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Context-Aware Suggestions
              </h3>
              <p className="text-gray-600">
                Get intelligent replies based on tweet context, user preferences, and conversation history.
              </p>
            </div>

            <div className="card p-6 text-center">
              <div className="flex justify-center mb-4">
                <div className="p-3 bg-purple-100 rounded-full">
                  <ShieldCheckIcon className="h-8 w-8 text-purple-600" />
                </div>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Secure & Private
              </h3>
              <p className="text-gray-600">
                Your API keys are encrypted and stored securely. We never access your social media accounts.
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="py-16 bg-white rounded-2xl shadow-lg">
          <div className="p-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                How It Works
              </h2>
              <p className="text-lg text-gray-600">
                Get started in minutes with our simple setup process
              </p>
            </div>

            <div className="grid md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    1
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Sign Up</h3>
                <p className="text-sm text-gray-600">
                  Create your free account in seconds
                </p>
              </div>

              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    2
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Add API Key</h3>
                <p className="text-sm text-gray-600">
                  Connect your OpenRouter API key
                </p>
              </div>

              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    3
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Install Extension</h3>
                <p className="text-sm text-gray-600">
                  Add the browser extension to Chrome/Firefox
                </p>
              </div>

              <div className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold">
                    4
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">Get Suggestions</h3>
                <p className="text-sm text-gray-600">
                  Receive AI-powered replies on X.com
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-20 bg-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-2 mb-4">
              <SparklesIcon className="h-6 w-6" />
              <span className="text-xl font-bold">OpenX</span>
            </div>
            <p className="text-gray-400">
              © 2025 OpenX. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
