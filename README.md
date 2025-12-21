# AI Paste

AI-powered clipboard manager with intelligent text processing, automation, and advanced privacy features.

## Features

### Core Clipboard Features
- Clipboard history with automatic tracking
- Favorites/pinning for quick access
- Auto-categorization (text/code/link/image/html)
- Full-text search & semantic search
- Global hotkey support (Ctrl+Shift+V / Cmd+Shift+V)

### AI Deep Capabilities
- **Smart Intent Recognition** - Auto-detect content type and suggest actions
- **Semantic Search** - Natural language queries ("code I copied yesterday")
- **Multi-modal AI** - Image analysis, OCR, QR code detection
- **Translation** - Instant translation between 10+ languages
- **Rewrite & Polish** - Improve text with various styles
- **Summarize** - Extract key points from long text
- **Grammar Fix** - Auto-correct errors
- **Code Explain/Optimize** - AI-powered code assistance
- **Context Continuation** - Multi-turn conversations with AI

### Intelligent Workflows
- **Pipeline System** - Chain multiple operations (translate→polish→format)
- **Automation Rules** - Trigger actions based on content patterns
- **Scheduled Tasks** - Timed paste, cleanup, sync
- **Batch Processing** - Process multiple items at once

### Cross-App Integration
- **App Awareness** - Smart recommendations based on active app
- **Notion Sync** - Save clips to Notion databases
- **Obsidian Sync** - Save to Obsidian vaults
- **Webhook Support** - Connect to any API
- **Deep Links** - Raycast/Alfred integration

### Smart Analytics
- **Usage Statistics** - Track copy patterns and habits
- **Smart Tags** - Auto-tagging with AI
- **Duplicate Detection** - Find similar content
- **Content Relation Graph** - Visualize connections

### Collaboration
- **Team Clipboard** - Share snippets with team members
- **Share Links** - Generate temporary sharing URLs
- **Collaborative Templates** - Real-time template editing
- **Permission Control** - Fine-grained access control

### Privacy & Security
- **Local AI Mode** - Ollama/llama.cpp support (fully offline)
- **E2E Encryption** - Encrypted sync data
- **Incognito Mode** - Temporary session without history
- **Sensitive Data Protection** - Auto-detect & mask passwords/keys
- **Auto-expire** - Time-based deletion of sensitive content
- **App Whitelist/Blacklist** - Control which apps are monitored

### Advanced Interaction
- **Spotlight Search** - Quick search overlay (Cmd+Space)
- **Floating Ball** - Draggable quick-access widget
- **Voice Input** - Speech-to-clipboard (Web Speech API)

### Platform Support
- Desktop app (Windows/Mac/Linux)
- Browser extension (Chrome/Edge/Firefox)
- System tray with quick actions

## Installation

### Desktop App

```bash
# Install dependencies
npm install

# Run in development
npm run dev

# Build for production
npm run build
npm run package
```

### Browser Extension

1. Open Chrome/Edge
2. Go to `chrome://extensions`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the `extension` folder

## Configuration

### AI Provider Setup

1. Open Settings
2. Choose AI Provider:
   - **OpenAI** - GPT-4o for cloud processing
   - **Anthropic** - Claude for cloud processing
   - **Ollama** - Local AI (privacy-focused)
3. Enter your API key (or configure local endpoint)
4. Save

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+V` | Open main window |
| `Ctrl+Space` | Spotlight search |
| `Ctrl+Shift+1/2/3` | Quick paste item 1/2/3 |

## Architecture

```
src/
├── main/                    # Electron main process
│   ├── main.ts             # App entry point
│   ├── clipboard-manager.ts # Clipboard monitoring
│   ├── ai-service.ts       # AI processing
│   ├── sync-service.ts     # Cloud sync
│   └── services/           # Advanced services
│       ├── intent-recognition.ts
│       ├── semantic-search.ts
│       ├── multimodal-ai.ts
│       ├── pipeline.ts
│       ├── automation-rules.ts
│       ├── scheduler.ts
│       ├── app-integration.ts
│       ├── analytics.ts
│       ├── collaboration.ts
│       ├── privacy-security.ts
│       └── advanced-ui.ts
├── renderer/               # React frontend
│   ├── App.tsx
│   ├── store.ts           # Zustand state
│   └── components/
└── extension/             # Browser extension
```

## Tech Stack

- **Desktop**: Electron + React + TypeScript
- **UI**: TailwindCSS + Lucide Icons
- **State**: Zustand
- **AI**: OpenAI API / Anthropic API / Ollama
- **OCR**: Tesseract.js
- **Storage**: electron-store
- **Encryption**: AES-256-GCM

## Privacy

AI Paste is designed with privacy in mind:
- All data stored locally by default
- Optional E2E encrypted cloud sync
- Local AI mode for complete offline operation
- Sensitive data auto-detection and protection
- Incognito mode for sensitive sessions

## License

MIT
