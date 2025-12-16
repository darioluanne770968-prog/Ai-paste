import { app, BrowserWindow, globalShortcut, ipcMain, clipboard, Tray, Menu, nativeImage, shell } from 'electron';
import * as path from 'path';
import Store from 'electron-store';
import { ClipboardManager } from './clipboard-manager';
import { AIService } from './ai-service';
import { SyncService } from './sync-service';

const store = new Store();
let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let clipboardManager: ClipboardManager;
let aiService: AIService;
let syncService: SyncService;

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    minWidth: 400,
    minHeight: 300,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('blur', () => {
    if (mainWindow && !mainWindow.webContents.isDevToolsOpened()) {
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function createTray() {
  const iconPath = path.join(__dirname, '../../assets/tray-icon.png');
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Show AI Paste',
      click: () => toggleWindow()
    },
    { type: 'separator' },
    {
      label: 'Settings',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.webContents.send('navigate', 'settings');
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => app.quit()
    },
  ]);

  tray.setToolTip('AI Paste - Clipboard Manager');
  tray.setContextMenu(contextMenu);
  tray.on('click', () => toggleWindow());
}

function toggleWindow() {
  if (!mainWindow) return;

  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function registerShortcuts() {
  // Main shortcut to toggle window
  const shortcut = store.get('shortcut', 'CommandOrControl+Shift+V') as string;
  globalShortcut.register(shortcut, toggleWindow);

  // Quick paste shortcuts
  globalShortcut.register('CommandOrControl+Shift+1', () => quickPaste(0));
  globalShortcut.register('CommandOrControl+Shift+2', () => quickPaste(1));
  globalShortcut.register('CommandOrControl+Shift+3', () => quickPaste(2));
}

function quickPaste(index: number) {
  const items = clipboardManager.getHistory();
  if (items[index]) {
    clipboard.writeText(items[index].content);
    if (mainWindow) {
      mainWindow.webContents.send('item-pasted', items[index].id);
    }
  }
}

function setupIPC() {
  // Clipboard operations
  ipcMain.handle('get-clipboard-history', () => {
    return clipboardManager.getHistory();
  });

  ipcMain.handle('get-favorites', () => {
    return clipboardManager.getFavorites();
  });

  ipcMain.handle('add-to-favorites', (_, id: string) => {
    return clipboardManager.addToFavorites(id);
  });

  ipcMain.handle('remove-from-favorites', (_, id: string) => {
    return clipboardManager.removeFromFavorites(id);
  });

  ipcMain.handle('delete-item', (_, id: string) => {
    return clipboardManager.deleteItem(id);
  });

  ipcMain.handle('clear-history', () => {
    return clipboardManager.clearHistory();
  });

  ipcMain.handle('copy-to-clipboard', (_, content: string) => {
    clipboard.writeText(content);
    return true;
  });

  ipcMain.handle('search-history', (_, query: string) => {
    return clipboardManager.search(query);
  });

  // AI operations
  ipcMain.handle('ai-translate', async (_, text: string, targetLang: string) => {
    return aiService.translate(text, targetLang);
  });

  ipcMain.handle('ai-rewrite', async (_, text: string, style: string) => {
    return aiService.rewrite(text, style);
  });

  ipcMain.handle('ai-summarize', async (_, text: string) => {
    return aiService.summarize(text);
  });

  ipcMain.handle('ai-fix-grammar', async (_, text: string) => {
    return aiService.fixGrammar(text);
  });

  ipcMain.handle('ai-format-convert', async (_, text: string, fromFormat: string, toFormat: string) => {
    return aiService.convertFormat(text, fromFormat, toFormat);
  });

  ipcMain.handle('ai-explain-code', async (_, code: string) => {
    return aiService.explainCode(code);
  });

  ipcMain.handle('ai-optimize-code', async (_, code: string) => {
    return aiService.optimizeCode(code);
  });

  ipcMain.handle('ai-expand', async (_, text: string) => {
    return aiService.expand(text);
  });

  ipcMain.handle('ai-extract-keywords', async (_, text: string) => {
    return aiService.extractKeywords(text);
  });

  ipcMain.handle('ai-style-convert', async (_, text: string, style: string) => {
    return aiService.convertStyle(text, style);
  });

  // Template operations
  ipcMain.handle('get-templates', () => {
    return store.get('templates', []);
  });

  ipcMain.handle('save-template', (_, template: any) => {
    const templates = store.get('templates', []) as any[];
    const existing = templates.findIndex((t: any) => t.id === template.id);
    if (existing >= 0) {
      templates[existing] = template;
    } else {
      templates.push(template);
    }
    store.set('templates', templates);
    return templates;
  });

  ipcMain.handle('delete-template', (_, id: string) => {
    const templates = store.get('templates', []) as any[];
    const filtered = templates.filter((t: any) => t.id !== id);
    store.set('templates', filtered);
    return filtered;
  });

  ipcMain.handle('apply-template', (_, template: any, variables: Record<string, string>) => {
    let content = template.content;
    Object.entries(variables).forEach(([key, value]) => {
      content = content.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    });
    // Built-in variables
    content = content.replace(/\{\{date\}\}/g, new Date().toLocaleDateString());
    content = content.replace(/\{\{time\}\}/g, new Date().toLocaleTimeString());
    content = content.replace(/\{\{datetime\}\}/g, new Date().toLocaleString());
    return content;
  });

  // OCR
  ipcMain.handle('ocr-recognize', async (_, imagePath: string) => {
    const { createWorker } = require('tesseract.js');
    const worker = await createWorker('chi_sim+eng');
    const { data: { text } } = await worker.recognize(imagePath);
    await worker.terminate();
    return text;
  });

  // Settings
  ipcMain.handle('get-settings', () => {
    return store.get('settings', {
      shortcut: 'CommandOrControl+Shift+V',
      maxHistoryItems: 100,
      theme: 'system',
      apiProvider: 'openai',
      apiKey: '',
      autoStart: false,
      syncEnabled: false,
    });
  });

  ipcMain.handle('save-settings', (_, settings: any) => {
    store.set('settings', settings);
    // Re-register shortcuts if changed
    globalShortcut.unregisterAll();
    registerShortcuts();
    return settings;
  });

  // Sync
  ipcMain.handle('sync-upload', async () => {
    return syncService.upload();
  });

  ipcMain.handle('sync-download', async () => {
    return syncService.download();
  });

  // Window controls
  ipcMain.handle('window-hide', () => {
    mainWindow?.hide();
  });

  ipcMain.handle('window-minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('open-external', (_, url: string) => {
    shell.openExternal(url);
  });
}

app.whenReady().then(() => {
  // Initialize services
  clipboardManager = new ClipboardManager(store);
  aiService = new AIService(store);
  syncService = new SyncService(store, clipboardManager);

  createWindow();
  createTray();
  registerShortcuts();
  setupIPC();

  // Start clipboard monitoring
  clipboardManager.startMonitoring();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  clipboardManager.stopMonitoring();
});
