# AI Paste

AI-powered clipboard manager with intelligent text processing.

## Features

### Core Clipboard Features
- Clipboard history with automatic tracking
- Favorites/pinning for quick access
- Auto-categorization (text/code/link/image/html)
- Full-text search
- Global hotkey support (Ctrl+Shift+V / Cmd+Shift+V)

### AI Processing
- **Translation** - Instant translation between languages
- **Rewrite** - Polish and improve text
- **Summarize** - Extract key points from long text
- **Grammar Fix** - Auto-correct errors
- **Format Convert** - Markdown ↔ Text ↔ HTML
- **Code Explain** - Understand code snippets
- **Code Optimize** - Improve code quality
- **Expand** - Elaborate short content
- **Extract Keywords** - Auto-tagging
- **Style Convert** - Formal/casual/etc.

### Productivity Tools
- Template system with variables
- OCR text recognition
- JSON/code formatting
- Smart merge
- Sensitive data protection

### Platform Support
- Desktop app (Windows/Mac/Linux)
- Browser extension (Chrome/Edge/Firefox)
- Cloud sync with encryption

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
2. Choose AI Provider (OpenAI or Anthropic)
3. Enter your API key
4. Save

### Keyboard Shortcuts

Default: `Ctrl+Shift+V` (Windows/Linux) or `Cmd+Shift+V` (Mac)

Quick paste:
- `Ctrl+Shift+1` - Paste 1st item
- `Ctrl+Shift+2` - Paste 2nd item
- `Ctrl+Shift+3` - Paste 3rd item

## Tech Stack

- **Desktop**: Electron + React + TypeScript
- **UI**: TailwindCSS + Lucide Icons
- **State**: Zustand
- **AI**: OpenAI API / Anthropic API
- **OCR**: Tesseract.js
- **Storage**: electron-store

## License

MIT
