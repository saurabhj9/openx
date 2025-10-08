# Week 2 Core Integration - Setup Guide

## 🎉 What's Been Completed

### ✅ Next.js Authentication System
- Login/register pages with Supabase Auth
- User dashboard for API key management
- Protected routes and session management
- Beautiful UI with Tailwind CSS

### ✅ API Server with OpenRouter Integration
- Express.js server with TypeScript
- Authentication middleware
- OpenRouter API proxy endpoints
- AI suggestion generation pipeline
- Usage tracking and cost estimation
- Model selection and management

### ✅ Browser Extension (Manifest V3)
- X.com DOM analysis and content extraction
- AI suggestion buttons on tweets
- Content script with smart tweet parsing
- Background script for API communication
- Popup interface for settings and status
- Support for multiple AI models and tones

## 🚀 Getting Started

### 1. Environment Setup

**Root Directory:**
```bash
# Install all dependencies
npm install

# Copy environment templates
cp .env.example .env
cp packages/web-portal/.env.local.example packages/web-portal/.env.local
cp packages/api-server/.env.example packages/api-server/.env
```

**Update Environment Variables:**
```bash
# .env (root)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# packages/web-portal/.env.local
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

# packages/api-server/.env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
ALLOWED_ORIGINS=http://localhost:3000
```

### 2. Database Setup

1. **Create Supabase Project:**
   - Go to [supabase.com](https://supabase.com)
   - Create a new project
   - Copy your project URL and anon key

2. **Run Database Schema:**
   ```bash
   # Apply the database schema
   psql -h your-project.supabase.co -U postgres -d postgres -f scripts/setup-supabase.sql
   ```

3. **Enable Authentication:**
   - In Supabase Dashboard → Authentication → Settings
   - Enable email authentication
   - Optionally enable GitHub authentication

### 3. Start Development Servers

**Terminal 1 - API Server:**
```bash
cd packages/api-server
npm run dev
# Server runs on http://localhost:3001
```

**Terminal 2 - Web Portal:**
```bash
cd packages/web-portal
npm run dev
# Portal runs on http://localhost:3000
```

**Terminal 3 - Browser Extension:**
```bash
cd packages/browser-extension
npm run dev
# Extension builds to dist/ folder
```

### 4. Install Browser Extension

1. **Build Extension:**
   ```bash
   cd packages/browser-extension
   npm run build
   ```

2. **Install in Chrome:**
   - Open Chrome → Extensions → Manage Extensions
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select `packages/browser-extension/dist` folder

3. **Install in Firefox:**
   - Open Firefox → about:debugging
   - Click "This Firefox" → "Load Temporary Add-on"
   - Select `packages/browser-extension/dist/manifest.json`

### 5. Test the Full Flow

1. **Create Account:**
   - Go to http://localhost:3000
   - Click "Get Started" → "Sign up"
   - Create your account

2. **Add OpenRouter API Key:**
   - Go to http://localhost:3000/dashboard
   - Click "Add API Key"
   - Get your key from [OpenRouter Dashboard](https://openrouter.ai/keys)
   - Enter a name and your API key

3. **Test Extension:**
   - Go to https://x.com
   - Click the OpenX extension icon
   - Sign in with your account
   - You should see "Extension Active" status
   - Navigate to any tweet - you should see an "AI Suggest" button

## 🔧 Key Features Implemented

### Web Portal Features
- ✅ User registration and login
- ✅ API key management with secure storage
- ✅ Usage statistics and cost tracking
- ✅ Model selection interface
- ✅ Profile management

### API Server Features
- ✅ JWT authentication with Supabase
- ✅ OpenRouter API integration
- ✅ Multiple AI model support
- ✅ Context-aware prompt engineering
- ✅ Cost calculation and usage tracking
- ✅ Rate limiting and security

### Browser Extension Features
- ✅ Automatic tweet detection
- ✅ AI suggestion generation
- ✅ Multiple tone options (casual, professional, witty, etc.)
- ✅ One-click reply insertion
- ✅ Real-time usage tracking
- ✅ Settings management

## 🧪 Testing the AI Pipeline

1. **Generate Suggestions:**
   - Visit X.com
   - Find any tweet
   - Click the "AI Suggest" button
   - Should see 3 different suggestions with different tones

2. **Use a Suggestion:**
   - Click "Use This" on any suggestion
   - Should automatically insert into reply box
   - Suggestion should be ready to send

3. **Check Usage:**
   - Extension popup shows usage stats
   - Web portal shows detailed analytics
   - Costs are calculated per suggestion

## 🐛 Troubleshooting

### Common Issues:

1. **Extension not loading tweets:**
   - Make sure you're on https://x.com or https://twitter.com
   - Check browser console for errors
   - Refresh the page after installing extension

2. **API errors:**
   - Verify your OpenRouter API key is valid
   - Check API server is running on localhost:3001
   - Verify environment variables are set correctly

3. **Authentication issues:**
   - Check Supabase project is configured
   - Verify email confirmation settings
   - Check CORS settings in API server

4. **Build errors:**
   - Run `npm install` in root directory
   - Delete node_modules and package-lock.json
   - Run `npm install` again

## 📊 Current Capabilities

- ✅ **100+ AI Models** via OpenRouter
- ✅ **Multiple Tones** (casual, professional, witty, supportive, critical)
- ✅ **Context-Aware** suggestions based on tweet content
- ✅ **Real-Time Cost** calculation
- ✅ **Usage Analytics** and tracking
- ✅ **Secure API Key** storage
- ✅ **Cross-Platform** (Chrome/Firefox)
- ✅ **Responsive Design** for all screen sizes

## 🎯 Next Steps (Week 3)

The core AI integration is complete! Next week focuses on:
1. Enhanced UI/UX improvements
2. Advanced suggestion customization
3. Performance optimization
4. Error handling and fallbacks
5. Beta testing and feedback collection

## 📝 Notes

- **Security:** API keys are stored server-side (client-side storage is temporary for demo)
- **Cost Control:** Free models are used by default to control costs
- **Privacy:** No tweet data is stored permanently - it's processed in real-time
- **Performance:** Caching is implemented to reduce API calls for similar content

---

**🎉 Congratulations! You now have a fully functional AI-powered browser extension for X.com!**
