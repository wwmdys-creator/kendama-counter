# Discord Link Preview Bot

A Discord bot that automatically detects links shared in channels, fetches the content behind them, generates AI-powered summaries, and posts rich preview embeds — so your community can decide which links are worth clicking.

## The Problem

Group chats get flooded with links. It's hard to tell which ones are worth your time. Discord's built-in previews only show basic Open Graph metadata. This bot goes further — it actually reads the page content and summarizes it.

## Features

- **Automatic link detection** — monitors messages for URLs and processes them automatically
- **Web content extraction** — fetches pages and extracts title, description, author, date, and main content using Open Graph, meta tags, and HTML parsing
- **AI-powered summaries** — uses Claude (Anthropic API) to generate concise summaries with key points
- **Extractive fallback** — works without an API key using metadata-based summaries
- **Rich embeds** — color-coded by domain (GitHub, Reddit, YouTube, etc.) with thumbnails and metadata
- **Thread replies** — posts previews as thread replies to keep channels clean
- **Configurable** — monitor specific channels, set summary length, limit links per message

## Quick Start

### Prerequisites

- Node.js 18+
- A Discord bot token ([create one here](https://discord.com/developers/applications))
- (Optional) An Anthropic API key for AI summaries

### Setup

1. Clone and install:
   ```bash
   git clone https://github.com/wwmdys-creator/kendama-counter.git
   cd kendama-counter
   npm install
   ```

2. Configure environment:
   ```bash
   cp .env.example .env
   # Edit .env with your Discord token and (optionally) Anthropic API key
   ```

3. Build and run:
   ```bash
   npm run build
   npm start
   ```

   Or run in development mode:
   ```bash
   npm run dev
   ```

### Discord Bot Setup

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications)
2. Create a new application and add a bot
3. Enable these **Privileged Gateway Intents**:
   - Message Content Intent
4. Invite the bot to your server with these permissions:
   - Send Messages
   - Send Messages in Threads
   - Create Public Threads
   - Embed Links
   - Read Message History

   Use this OAuth2 URL template (replace `CLIENT_ID`):
   ```
   https://discord.com/oauth2/authorize?client_id=CLIENT_ID&permissions=397284468736&scope=bot
   ```

## Configuration

All configuration is done via environment variables (see `.env.example`):

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DISCORD_TOKEN` | Yes | — | Your Discord bot token |
| `ANTHROPIC_API_KEY` | No | — | Anthropic API key for AI summaries |
| `MAX_LINKS_PER_MESSAGE` | No | `3` | Max links to preview per message |
| `SUMMARY_LENGTH` | No | `medium` | Summary length: `short`, `medium`, or `long` |
| `MONITORED_CHANNELS` | No | all | Comma-separated channel IDs to monitor |
| `USE_THREADS` | No | `true` | Post previews as thread replies |

## Architecture

```
src/
├── index.ts          # Bot entry point and message handling
├── config.ts         # Environment configuration
├── link-detector.ts  # URL detection and filtering
├── fetcher.ts        # Web content fetching and metadata extraction
├── summarizer.ts     # AI and extractive summarization
└── embed-builder.ts  # Discord embed construction
```

### How It Works

1. **Link Detection** — When a message is sent, the bot scans for HTTP/HTTPS URLs, filtering out media files and Discord CDN links
2. **Content Fetching** — For each detected link, it fetches the page HTML and extracts metadata (Open Graph tags, meta description, article content)
3. **Summarization** — If an Anthropic API key is configured, it sends the extracted text to Claude Haiku for a concise summary with key points. Otherwise, it uses the page's meta description
4. **Embed Building** — Generates a rich Discord embed with the summary, key points, thumbnail, author, date, and domain-specific coloring
5. **Reply** — Posts the embed as a thread reply (or inline reply, depending on config)

## License

MIT
