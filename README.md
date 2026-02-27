# 🤖 AI Community Manager - Discord Bot

An intelligent Discord community management bot powered by AI. Features automated moderation, analytics, engagement tools, and smart community insights.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Discord.js](https://img.shields.io/badge/discord.js-v14-blue.svg)](https://discord.js.org/)

## ✨ Features

### 🛡️ AI-Powered Moderation
- **Automatic content scanning** - All messages analyzed for toxicity
- **Smart categorization** - Detects hate, harassment, self-harm, sexual content, violence
- **Configurable thresholds** - Adjust sensitivity per server
- **Auto-delete spam** - Optional automatic removal of flagged content
- **DM warnings** - Users notified when flagged
- **Audit logging** - Full moderation action history

### 📊 Analytics & Insights
- **Message tracking** - Daily message counts and trends
- **User activity** - Track engagement metrics per user
- **Growth metrics** - Member joins/leaves with net growth
- **Top contributors** - Most active users leaderboard
- **AI-powered insights** - Automated community health suggestions

### ⚙️ Moderation Tools
- **Warning system** - Track user violations with `/warn`
- **Auto-kick** - Automatically kick users after 3 warnings
- **Kick/Ban/Unban** - Full moderation command suite
- **Warning management** - View and clear warnings easily

### 🤖 AI Features
- **Real-time content analysis** - Powered by OpenAI GPT
- **Smart welcome messages** - AI-generated personalized welcomes
- **Community insights** - AI suggestions for improving engagement
- **Content testing** - Test messages with `/aicheck`

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- A Discord Bot Token ([Get one here](https://discord.com/developers/applications))
- An OpenAI API Key ([Get one here](https://platform.openai.com/api-keys))

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/quantbitrealmSimon/discord-ai-community-bot.git
cd discord-ai-community-bot
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment**
```bash
cp .env.example .env
# Edit .env with your credentials
```

4. **Build the project**
```bash
npm run build
```

5. **Start the bot**
```bash
npm start
```

### Environment Variables

```env
DISCORD_TOKEN=your_discord_bot_token
DISCORD_CLIENT_ID=your_discord_application_id
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-3.5-turbo  # Optional
LOG_LEVEL=info              # Optional
DATABASE_PATH=./data/bot.db # Optional
```

## 🐳 Docker Deployment

### Using Docker Compose (Recommended)

```bash
# Start the bot
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the bot
docker-compose down
```

### Using Docker directly

```bash
# Build the image
docker build -t discord-ai-bot .

# Run the container
docker run -d \
  --name discord-ai-bot \
  -v $(pwd)/data:/app/data \
  -v $(pwd)/logs:/app/logs \
  --env-file .env \
  discord-ai-bot
```

## 📋 Commands

### Moderation
| Command | Description | Permission |
|---------|-------------|------------|
| `/warn @user [reason]` | Warn a user | Moderate Members |
| `/warnings @user` | View user warnings | Everyone |
| `/clearwarnings @user` | Clear all warnings | Moderate Members |
| `/kick @user [reason]` | Kick a user | Kick Members |
| `/ban @user [reason]` | Ban a user | Ban Members |
| `/modlogs [limit]` | View moderation history | Moderate Members |

### AI Features
| Command | Description | Permission |
|---------|-------------|------------|
| `/aicheck [message]` | Test AI moderation | Everyone |
| `/stats [days]` | Server analytics + AI insights | Everyone |

### Settings (Admin Only)
| Command | Description |
|---------|-------------|
| `/settings view` | View current settings |
| `/settings moderation` | Configure AI moderation |
| `/settings logs #channel` | Set log channel |
| `/help` | Show help information |

## ⚙️ Configuration

### AI Moderation Settings

Use `/settings moderation` to configure:

- **Enabled**: Turn AI moderation on/off
- **Threshold**: Toxicity score threshold (0.0 - 1.0)
  - 0.3 = Very strict
  - 0.7 = Balanced (default)
  - 0.9 = Lenient
- **Auto-delete**: Automatically remove flagged messages

### Recommended Setup

1. **Create a log channel** for moderation alerts
2. **Set the log channel** with `/settings logs #channel`
3. **Test moderation** with `/aicheck` using sample messages
4. **Adjust threshold** based on your community needs

## 🏗️ Architecture

```
discord-ai-community-bot/
├── src/
│   ├── commands/        # Slash command handlers
│   ├── events/          # Discord event handlers
│   ├── services/        # AI, Moderation, Analytics services
│   ├── database/        # SQLite database layer
│   ├── utils/           # Logger and helpers
│   ├── config.ts        # Configuration
│   ├── types.ts         # TypeScript types
│   └── index.ts         # Entry point
├── data/                # SQLite database storage
├── logs/                # Application logs
├── docker-compose.yml   # Docker Compose config
├── Dockerfile           # Docker image definition
└── README.md           # This file
```

## 💰 Monetization Strategy

### Free Tier
- Basic AI moderation
- Warning system
- Kick/Ban commands
- 30-day analytics

### Premium Tier ($15-30/month)
- Advanced AI insights
- Unlimited analytics history
- Custom AI prompts
- Priority support
- Custom branding

### Enterprise ($100+/month)
- Dedicated instance
- Custom model fine-tuning
- SLA guarantee
- API access
- White-label option

## 🔧 Development

```bash
# Development mode with hot reload
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Lint code
npm run lint
```

## 📝 License

MIT License - feel free to use for personal or commercial projects.

## 🤝 Contributing

Contributions welcome! Please open an issue or submit a pull request.

## 🆘 Support

- Open an issue on GitHub
- Join our Discord: [Coming Soon]
- Email: support@quantbitrealm.com

---

Made with ❤️ by **QuantBitRealm**
