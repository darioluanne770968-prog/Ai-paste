import { clipboard, nativeImage, BrowserWindow } from 'electron';
import Store from 'electron-store';
import * as crypto from 'crypto';

export interface ClipboardItem {
  id: string;
  content: string;
  type: 'text' | 'image' | 'code' | 'link' | 'html';
  preview?: string;
  imageData?: string;
  timestamp: number;
  isFavorite: boolean;
  usageCount: number;
  tags?: string[];
}

export class ClipboardManager {
  private store: Store;
  private history: ClipboardItem[] = [];
  private lastContent: string = '';
  private monitorInterval: NodeJS.Timeout | null = null;
  private maxItems: number = 100;

  constructor(store: Store) {
    this.store = store;
    this.loadHistory();
    this.maxItems = (store.get('settings.maxHistoryItems', 100) as number);
  }

  private loadHistory() {
    this.history = (this.store.get('clipboardHistory', []) as ClipboardItem[]);
  }

  private saveHistory() {
    this.store.set('clipboardHistory', this.history);
  }

  private generateId(): string {
    return crypto.randomBytes(8).toString('hex');
  }

  private detectType(content: string): ClipboardItem['type'] {
    // Check if URL
    const urlPattern = /^(https?:\/\/|www\.)[^\s]+$/i;
    if (urlPattern.test(content.trim())) {
      return 'link';
    }

    // Check if code (simple heuristics)
    const codePatterns = [
      /^(function|const|let|var|class|import|export|def|public|private)\s/m,
      /[{}\[\]();]=>/,
      /^\s*(if|for|while|switch|try|catch)\s*\(/m,
      /<\/?[a-z][\s\S]*>/i, // HTML tags
    ];

    if (codePatterns.some(pattern => pattern.test(content))) {
      if (/<\/?[a-z][\s\S]*>/i.test(content) && /<\/[a-z]+>/i.test(content)) {
        return 'html';
      }
      return 'code';
    }

    return 'text';
  }

  private createPreview(content: string, maxLength: number = 100): string {
    if (content.length <= maxLength) return content;
    return content.substring(0, maxLength) + '...';
  }

  private isSensitive(content: string): boolean {
    const sensitivePatterns = [
      /password\s*[:=]\s*\S+/i,
      /api[_-]?key\s*[:=]\s*\S+/i,
      /secret\s*[:=]\s*\S+/i,
      /token\s*[:=]\s*\S+/i,
      /-----BEGIN.*PRIVATE KEY-----/,
    ];
    return sensitivePatterns.some(pattern => pattern.test(content));
  }

  startMonitoring() {
    this.lastContent = clipboard.readText();

    this.monitorInterval = setInterval(() => {
      const currentText = clipboard.readText();
      const currentImage = clipboard.readImage();

      // Check for new text content
      if (currentText && currentText !== this.lastContent) {
        this.lastContent = currentText;
        this.addItem(currentText);
      }
      // Check for new image content
      else if (!currentImage.isEmpty()) {
        const imageDataUrl = currentImage.toDataURL();
        const lastImageItem = this.history.find(item => item.type === 'image');
        if (!lastImageItem || lastImageItem.imageData !== imageDataUrl) {
          this.addImageItem(currentImage);
        }
      }
    }, 500);
  }

  stopMonitoring() {
    if (this.monitorInterval) {
      clearInterval(this.monitorInterval);
      this.monitorInterval = null;
    }
  }

  private addItem(content: string) {
    // Skip if sensitive and settings say to skip
    if (this.isSensitive(content) && this.store.get('settings.skipSensitive', true)) {
      return;
    }

    // Check for duplicate
    const existingIndex = this.history.findIndex(item => item.content === content);
    if (existingIndex >= 0) {
      // Move to top and update timestamp
      const existing = this.history.splice(existingIndex, 1)[0];
      existing.timestamp = Date.now();
      existing.usageCount++;
      this.history.unshift(existing);
    } else {
      const item: ClipboardItem = {
        id: this.generateId(),
        content,
        type: this.detectType(content),
        preview: this.createPreview(content),
        timestamp: Date.now(),
        isFavorite: false,
        usageCount: 1,
      };
      this.history.unshift(item);

      // Trim history
      if (this.history.length > this.maxItems) {
        // Keep favorites
        const favorites = this.history.filter(i => i.isFavorite);
        const nonFavorites = this.history.filter(i => !i.isFavorite);
        this.history = [...favorites, ...nonFavorites.slice(0, this.maxItems - favorites.length)];
      }
    }

    this.saveHistory();
    this.notifyNewItem(this.history[0]);
  }

  private addImageItem(image: Electron.NativeImage) {
    const item: ClipboardItem = {
      id: this.generateId(),
      content: '[Image]',
      type: 'image',
      imageData: image.toDataURL(),
      preview: '[Image content]',
      timestamp: Date.now(),
      isFavorite: false,
      usageCount: 1,
    };

    this.history.unshift(item);
    this.saveHistory();
    this.notifyNewItem(item);
  }

  private notifyNewItem(item: ClipboardItem) {
    const windows = BrowserWindow.getAllWindows();
    windows.forEach(window => {
      window.webContents.send('new-clipboard-item', item);
    });
  }

  getHistory(): ClipboardItem[] {
    return this.history;
  }

  getFavorites(): ClipboardItem[] {
    return this.history.filter(item => item.isFavorite);
  }

  addToFavorites(id: string): boolean {
    const item = this.history.find(i => i.id === id);
    if (item) {
      item.isFavorite = true;
      this.saveHistory();
      return true;
    }
    return false;
  }

  removeFromFavorites(id: string): boolean {
    const item = this.history.find(i => i.id === id);
    if (item) {
      item.isFavorite = false;
      this.saveHistory();
      return true;
    }
    return false;
  }

  deleteItem(id: string): boolean {
    const index = this.history.findIndex(i => i.id === id);
    if (index >= 0) {
      this.history.splice(index, 1);
      this.saveHistory();
      return true;
    }
    return false;
  }

  clearHistory(): boolean {
    // Keep favorites
    this.history = this.history.filter(item => item.isFavorite);
    this.saveHistory();
    return true;
  }

  search(query: string): ClipboardItem[] {
    const lowerQuery = query.toLowerCase();
    return this.history.filter(item =>
      item.content.toLowerCase().includes(lowerQuery) ||
      item.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }

  getItemsByType(type: ClipboardItem['type']): ClipboardItem[] {
    return this.history.filter(item => item.type === type);
  }

  mergeItems(ids: string[]): string {
    const items = ids
      .map(id => this.history.find(i => i.id === id))
      .filter(Boolean)
      .map(item => item!.content);
    return items.join('\n\n');
  }

  exportHistory(): string {
    return JSON.stringify(this.history, null, 2);
  }

  importHistory(data: string): boolean {
    try {
      const imported = JSON.parse(data) as ClipboardItem[];
      this.history = [...imported, ...this.history];
      // Remove duplicates
      const seen = new Set<string>();
      this.history = this.history.filter(item => {
        if (seen.has(item.content)) return false;
        seen.add(item.content);
        return true;
      });
      this.saveHistory();
      return true;
    } catch {
      return false;
    }
  }
}
