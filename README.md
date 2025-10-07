# OpenX

AI-powered browser extension for X (Twitter) that helps you create intelligent replies and posts.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm 9+
- Docker and Docker Compose (optional, for local development)

### Installation

1. Clone the repository
```bash
git clone https://github.com/your-org/openx.git
cd openx
```

2. Install dependencies
```bash
npm install
```

3. Set up environment variables
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Start development servers
```bash
# Option 1: Local development
npm run dev

# Option 2: Docker development
docker-compose -f docker-compose.dev.yml up
```

## 📁 Project Structure

```
openx/
├── packages/
│   ├── shared/           # Shared types and utilities
│   ├── web-portal/       # Next.js web application
│   ├── api-server/       # Node.js API server
│   └── browser-extension/ # Chrome/Firefox extension
├── docs/                 # Documentation
├── scripts/              # Build and deployment scripts
└── docker-compose.yml    # Docker configuration
```

## 🛠 Development

### Scripts

- `npm run dev` - Start all development servers
- `npm run build` - Build all packages
- `npm run lint` - Run ESLint
- `npm run test` - Run tests
- `npm run clean` - Clean build artifacts

### Package-Specific Scripts

- `npm run dev:web` - Start web portal only
- `npm run dev:api` - Start API server only
- `npm run dev:extension` - Start extension development mode

### Browser Extension Development

1. Build the extension
```bash
npm run build:extension
```

2. Load in browser:
- Chrome: Go to `chrome://extensions/`, enable Developer mode, click "Load unpacked", select `packages/browser-extension/dist`
- Firefox: Go to `about:debugging`, click "This Firefox", "Load Temporary Add-on", select `packages/browser-extension/dist/manifest.json`

## 🏗 Architecture

- **Web Portal**: Next.js application for user authentication and API key management
- **API Server**: Express.js server handling authentication and OpenRouter integration
- **Browser Extension**: Manifest V3 extension that injects AI suggestions into X.com
- **Shared Package**: TypeScript types and utilities used across all packages

## 🔐 Security

- API keys are encrypted and stored server-side
- JWT-based authentication
- Content Security Policy (CSP) headers
- XSS prevention measures
- HTTPS enforcement in production

## 📚 Documentation

- [Roadmap](./docs/roadmap.md) - Project roadmap and milestones
- [TODO](./docs/todo.md) - Current development tasks
- [API Documentation](./docs/api.md) - API reference (coming soon)
- [User Guide](./docs/user-guide.md) - User documentation (coming soon)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- Create an issue on GitHub
- Check the [FAQ](./docs/faq.md)
- Join our [Discord community](https://discord.gg/openx)
