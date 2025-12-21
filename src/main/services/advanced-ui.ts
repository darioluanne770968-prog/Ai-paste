/**
 * 高级交互服务
 * 语音输入、Spotlight搜索、悬浮球
 */

import { BrowserWindow, screen, globalShortcut, ipcMain } from 'electron';
import * as path from 'path';

export interface SpotlightConfig {
  width: number;
  height: number;
  shortcut: string;
  placeholder: string;
  maxResults: number;
}

export interface FloatingBallConfig {
  enabled: boolean;
  size: number;
  position: { x: number; y: number };
  opacity: number;
  autoHide: boolean;
  autoHideDelay: number;
}

export interface VoiceInputConfig {
  enabled: boolean;
  language: string;
  hotword?: string;
  continuous: boolean;
}

export class AdvancedUIService {
  private spotlightWindow: BrowserWindow | null = null;
  private floatingBallWindow: BrowserWindow | null = null;

  private spotlightConfig: SpotlightConfig = {
    width: 600,
    height: 60,
    shortcut: 'CommandOrControl+Space',
    placeholder: 'Search clipboard history...',
    maxResults: 10,
  };

  private floatingBallConfig: FloatingBallConfig = {
    enabled: false,
    size: 48,
    position: { x: -1, y: -1 },
    opacity: 0.9,
    autoHide: true,
    autoHideDelay: 3000,
  };

  private voiceConfig: VoiceInputConfig = {
    enabled: false,
    language: 'en-US',
    continuous: false,
  };

  // Spotlight Search
  createSpotlightWindow(): BrowserWindow {
    if (this.spotlightWindow) {
      return this.spotlightWindow;
    }

    const display = screen.getPrimaryDisplay();
    const { width: screenWidth } = display.workAreaSize;

    this.spotlightWindow = new BrowserWindow({
      width: this.spotlightConfig.width,
      height: this.spotlightConfig.height,
      x: Math.floor((screenWidth - this.spotlightConfig.width) / 2),
      y: 150,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, '../preload.js'),
      },
    });

    this.spotlightWindow.loadFile(path.join(__dirname, '../../renderer/spotlight.html'));

    this.spotlightWindow.on('blur', () => {
      this.hideSpotlight();
    });

    this.spotlightWindow.on('closed', () => {
      this.spotlightWindow = null;
    });

    return this.spotlightWindow;
  }

  showSpotlight(): void {
    if (!this.spotlightWindow) {
      this.createSpotlightWindow();
    }
    this.spotlightWindow?.show();
    this.spotlightWindow?.focus();
  }

  hideSpotlight(): void {
    this.spotlightWindow?.hide();
  }

  toggleSpotlight(): void {
    if (this.spotlightWindow?.isVisible()) {
      this.hideSpotlight();
    } else {
      this.showSpotlight();
    }
  }

  resizeSpotlightForResults(resultCount: number): void {
    if (!this.spotlightWindow) return;

    const baseHeight = 60;
    const resultHeight = 50;
    const maxHeight = baseHeight + this.spotlightConfig.maxResults * resultHeight;
    const newHeight = Math.min(baseHeight + resultCount * resultHeight, maxHeight);

    this.spotlightWindow.setSize(this.spotlightConfig.width, newHeight);
  }

  registerSpotlightShortcut(): void {
    globalShortcut.register(this.spotlightConfig.shortcut, () => {
      this.toggleSpotlight();
    });
  }

  // Floating Ball
  createFloatingBall(): BrowserWindow {
    if (this.floatingBallWindow) {
      return this.floatingBallWindow;
    }

    const display = screen.getPrimaryDisplay();
    const { width: screenWidth, height: screenHeight } = display.workAreaSize;

    let x = this.floatingBallConfig.position.x;
    let y = this.floatingBallConfig.position.y;

    if (x < 0) x = screenWidth - this.floatingBallConfig.size - 20;
    if (y < 0) y = screenHeight - this.floatingBallConfig.size - 100;

    this.floatingBallWindow = new BrowserWindow({
      width: this.floatingBallConfig.size,
      height: this.floatingBallConfig.size,
      x,
      y,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      skipTaskbar: true,
      resizable: false,
      hasShadow: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, '../preload.js'),
      },
    });

    this.floatingBallWindow.setOpacity(this.floatingBallConfig.opacity);
    this.floatingBallWindow.loadFile(path.join(__dirname, '../../renderer/floating-ball.html'));

    // Enable dragging
    this.floatingBallWindow.on('moved', () => {
      const bounds = this.floatingBallWindow?.getBounds();
      if (bounds) {
        this.floatingBallConfig.position = { x: bounds.x, y: bounds.y };
      }
    });

    this.floatingBallWindow.on('closed', () => {
      this.floatingBallWindow = null;
    });

    // Auto-hide functionality
    if (this.floatingBallConfig.autoHide) {
      let hideTimeout: NodeJS.Timeout;

      this.floatingBallWindow.on('blur', () => {
        hideTimeout = setTimeout(() => {
          this.floatingBallWindow?.setOpacity(0.3);
        }, this.floatingBallConfig.autoHideDelay);
      });

      this.floatingBallWindow.on('focus', () => {
        clearTimeout(hideTimeout);
        this.floatingBallWindow?.setOpacity(this.floatingBallConfig.opacity);
      });
    }

    return this.floatingBallWindow;
  }

  showFloatingBall(): void {
    if (!this.floatingBallWindow) {
      this.createFloatingBall();
    }
    this.floatingBallWindow?.show();
  }

  hideFloatingBall(): void {
    this.floatingBallWindow?.hide();
  }

  setFloatingBallConfig(config: Partial<FloatingBallConfig>): void {
    this.floatingBallConfig = { ...this.floatingBallConfig, ...config };

    if (this.floatingBallWindow) {
      if (config.size) {
        this.floatingBallWindow.setSize(config.size, config.size);
      }
      if (config.opacity) {
        this.floatingBallWindow.setOpacity(config.opacity);
      }
      if (config.position) {
        this.floatingBallWindow.setPosition(config.position.x, config.position.y);
      }
    }
  }

  // Voice Input (uses Web Speech API in renderer)
  getVoiceConfig(): VoiceInputConfig {
    return this.voiceConfig;
  }

  setVoiceConfig(config: Partial<VoiceInputConfig>): void {
    this.voiceConfig = { ...this.voiceConfig, ...config };
  }

  // Generate HTML for spotlight window
  getSpotlightHTML(): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: transparent;
    }
    .spotlight {
      background: rgba(30, 30, 30, 0.95);
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
      overflow: hidden;
      backdrop-filter: blur(20px);
    }
    .search-box {
      display: flex;
      align-items: center;
      padding: 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .search-icon {
      width: 24px;
      height: 24px;
      margin-right: 12px;
      color: #888;
    }
    input {
      flex: 1;
      background: transparent;
      border: none;
      font-size: 18px;
      color: white;
      outline: none;
    }
    input::placeholder {
      color: #666;
    }
    .results {
      max-height: 400px;
      overflow-y: auto;
    }
    .result-item {
      padding: 12px 16px;
      display: flex;
      align-items: center;
      cursor: pointer;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }
    .result-item:hover, .result-item.selected {
      background: rgba(255, 255, 255, 0.1);
    }
    .result-icon {
      width: 20px;
      height: 20px;
      margin-right: 12px;
      color: #888;
    }
    .result-content {
      flex: 1;
      overflow: hidden;
    }
    .result-text {
      color: white;
      font-size: 14px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .result-meta {
      color: #666;
      font-size: 12px;
      margin-top: 2px;
    }
    .result-actions {
      display: flex;
      gap: 8px;
    }
    .action-btn {
      padding: 4px 8px;
      background: rgba(255, 255, 255, 0.1);
      border: none;
      border-radius: 4px;
      color: white;
      font-size: 11px;
      cursor: pointer;
    }
    .action-btn:hover {
      background: rgba(255, 255, 255, 0.2);
    }
    .ai-suggestions {
      padding: 8px 16px;
      background: rgba(99, 102, 241, 0.2);
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .suggestion {
      padding: 4px 12px;
      background: rgba(99, 102, 241, 0.3);
      border-radius: 12px;
      color: white;
      font-size: 12px;
      cursor: pointer;
    }
    .suggestion:hover {
      background: rgba(99, 102, 241, 0.5);
    }
  </style>
</head>
<body>
  <div class="spotlight">
    <div class="search-box">
      <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
      <input type="text" id="search-input" placeholder="${this.spotlightConfig.placeholder}" autofocus>
    </div>
    <div class="results" id="results"></div>
    <div class="ai-suggestions" id="suggestions" style="display: none;"></div>
  </div>
  <script>
    const input = document.getElementById('search-input');
    const results = document.getElementById('results');
    const suggestions = document.getElementById('suggestions');
    let selectedIndex = -1;

    input.addEventListener('input', async (e) => {
      const query = e.target.value;
      if (query.length > 0) {
        const items = await window.electronAPI.searchHistory(query);
        renderResults(items);
      } else {
        results.innerHTML = '';
        window.electronAPI.resizeSpotlight(0);
      }
    });

    input.addEventListener('keydown', (e) => {
      const items = results.querySelectorAll('.result-item');

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
        updateSelection(items);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = Math.max(selectedIndex - 1, -1);
        updateSelection(items);
      } else if (e.key === 'Enter') {
        if (selectedIndex >= 0 && items[selectedIndex]) {
          items[selectedIndex].click();
        }
      } else if (e.key === 'Escape') {
        window.electronAPI.hideWindow();
      }
    });

    function renderResults(items) {
      results.innerHTML = items.slice(0, ${this.spotlightConfig.maxResults}).map((item, i) => \`
        <div class="result-item" data-id="\${item.id}" data-content="\${encodeURIComponent(item.content)}">
          <svg class="result-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="9" y="9" width="13" height="13" rx="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
          <div class="result-content">
            <div class="result-text">\${escapeHtml(item.content.substring(0, 100))}</div>
            <div class="result-meta">\${item.type} • \${formatTime(item.timestamp)}</div>
          </div>
          <div class="result-actions">
            <button class="action-btn" onclick="copyItem(event, '\${item.id}')">Copy</button>
            <button class="action-btn" onclick="aiProcess(event, '\${item.id}')">AI</button>
          </div>
        </div>
      \`).join('');

      selectedIndex = -1;
      window.electronAPI.resizeSpotlight(items.length);
    }

    function updateSelection(items) {
      items.forEach((item, i) => {
        item.classList.toggle('selected', i === selectedIndex);
      });
    }

    function copyItem(e, id) {
      e.stopPropagation();
      const item = e.target.closest('.result-item');
      const content = decodeURIComponent(item.dataset.content);
      window.electronAPI.copyToClipboard(content);
      window.electronAPI.hideWindow();
    }

    function aiProcess(e, id) {
      e.stopPropagation();
      // Open AI panel for this item
      window.electronAPI.openAIPanel(id);
    }

    function escapeHtml(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }

    function formatTime(ts) {
      const diff = Date.now() - ts;
      if (diff < 60000) return 'Just now';
      if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
      if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
      return Math.floor(diff / 86400000) + 'd ago';
    }

    // Click handler
    results.addEventListener('click', (e) => {
      const item = e.target.closest('.result-item');
      if (item && !e.target.classList.contains('action-btn')) {
        const content = decodeURIComponent(item.dataset.content);
        window.electronAPI.copyToClipboard(content);
        window.electronAPI.hideWindow();
      }
    });
  </script>
</body>
</html>
    `;
  }

  // Generate HTML for floating ball
  getFloatingBallHTML(): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background: transparent;
      overflow: hidden;
    }
    .ball {
      width: ${this.floatingBallConfig.size}px;
      height: ${this.floatingBallConfig.size}px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      -webkit-app-region: drag;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .ball:hover {
      transform: scale(1.1);
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
    }
    .ball svg {
      width: 24px;
      height: 24px;
      color: white;
      -webkit-app-region: no-drag;
    }
    .menu {
      position: absolute;
      bottom: 60px;
      right: 0;
      background: rgba(30, 30, 30, 0.95);
      border-radius: 12px;
      padding: 8px;
      display: none;
      min-width: 150px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
      -webkit-app-region: no-drag;
    }
    .menu.show {
      display: block;
    }
    .menu-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px;
      color: white;
      font-size: 13px;
      cursor: pointer;
      border-radius: 8px;
    }
    .menu-item:hover {
      background: rgba(255, 255, 255, 0.1);
    }
    .menu-item svg {
      width: 16px;
      height: 16px;
    }
  </style>
</head>
<body>
  <div class="ball" id="ball">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <rect x="9" y="9" width="13" height="13" rx="2"></rect>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
    </svg>
  </div>
  <div class="menu" id="menu">
    <div class="menu-item" onclick="openMain()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="3" y="3" width="18" height="18" rx="2"></rect>
      </svg>
      Open Main
    </div>
    <div class="menu-item" onclick="openSpotlight()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"></circle>
        <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      </svg>
      Quick Search
    </div>
    <div class="menu-item" onclick="pasteRecent()">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="17 1 21 5 17 9"></polyline>
        <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
      </svg>
      Paste Recent
    </div>
  </div>
  <script>
    const ball = document.getElementById('ball');
    const menu = document.getElementById('menu');
    let clickTimer;

    ball.addEventListener('click', () => {
      menu.classList.toggle('show');
    });

    ball.addEventListener('dblclick', () => {
      window.electronAPI.openMain();
    });

    document.addEventListener('click', (e) => {
      if (!ball.contains(e.target) && !menu.contains(e.target)) {
        menu.classList.remove('show');
      }
    });

    function openMain() {
      window.electronAPI.openMain();
      menu.classList.remove('show');
    }

    function openSpotlight() {
      window.electronAPI.openSpotlight();
      menu.classList.remove('show');
    }

    function pasteRecent() {
      window.electronAPI.pasteRecent();
      menu.classList.remove('show');
    }
  </script>
</body>
</html>
    `;
  }

  // Cleanup
  destroy(): void {
    if (this.spotlightWindow) {
      this.spotlightWindow.close();
      this.spotlightWindow = null;
    }
    if (this.floatingBallWindow) {
      this.floatingBallWindow.close();
      this.floatingBallWindow = null;
    }
  }
}

export const advancedUI = new AdvancedUIService();
