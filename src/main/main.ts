import { app, BrowserWindow, globalShortcut, ipcMain, clipboard, Tray, Menu, nativeImage, shell } from 'electron';
import * as path from 'path';
import Store from 'electron-store';
import { ClipboardManager } from './clipboard-manager';
import { AIService } from './ai-service';
import { SyncService } from './sync-service';
import { PipelineService, Pipeline, PipelineStep } from './services/pipeline';
import { AutomationRuleEngine, AutomationRule, RuleContext } from './services/automation-rules';
import { AppIntegrationService, WebhookConfig, IntegrationConfig } from './services/app-integration';
import { SmartCategoryService, Category } from './services/smart-categories';
import { MultiClipboardService } from './services/multi-clipboard';
import { ChainPasteService } from './services/chain-paste';
import { APIServer } from './services/api-server';
import { LicenseService } from './services/license-service';

const store = new Store();
let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let clipboardManager: ClipboardManager;
let aiService: AIService;
let syncService: SyncService;
let pipelineService: PipelineService;
let automationEngine: AutomationRuleEngine;
let appIntegrationService: AppIntegrationService;
let smartCategoryService: SmartCategoryService;
let multiClipboardService: MultiClipboardService;
let chainPasteService: ChainPasteService;
let apiServer: APIServer;
let licenseService: LicenseService;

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
    // mainWindow.webContents.openDevTools({ mode: 'detach' });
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

  ipcMain.handle('ai-continue-writing', async (_, text: string, length: 'short' | 'medium' | 'long') => {
    return aiService.continueWriting(text, length);
  });

  ipcMain.handle('ai-expand-bullet-points', async (_, text: string) => {
    return aiService.expandBulletPoints(text);
  });

  ipcMain.handle('ai-categorize', async (_, text: string) => {
    return aiService.categorizeContent(text);
  });

  // Smart Categories
  ipcMain.handle('get-categories', () => {
    return smartCategoryService.getAllCategories();
  });

  ipcMain.handle('categorize-content', (_, content: string) => {
    return smartCategoryService.categorize(content);
  });

  ipcMain.handle('suggest-category', (_, content: string) => {
    return smartCategoryService.suggestCategory(content);
  });

  ipcMain.handle('detect-language', (_, content: string) => {
    return smartCategoryService.detectLanguage(content);
  });

  ipcMain.handle('add-custom-category', (_, category: Category) => {
    smartCategoryService.addCategory(category);
    return smartCategoryService.getAllCategories();
  });

  ipcMain.handle('remove-custom-category', (_, id: string) => {
    const result = smartCategoryService.removeCategory(id);
    return { success: result, categories: smartCategoryService.getAllCategories() };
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

  // Pipelines
  ipcMain.handle('get-pipelines', () => {
    return pipelineService.getAllPipelines();
  });

  ipcMain.handle('save-pipeline', (_, pipeline: Pipeline) => {
    pipelineService.addPipeline(pipeline);
    // Persist to store
    const allPipelines = pipelineService.getAllPipelines();
    store.set('pipelines', allPipelines);
    return pipeline;
  });

  ipcMain.handle('delete-pipeline', (_, id: string) => {
    const result = pipelineService.deletePipeline(id);
    // Persist to store
    const allPipelines = pipelineService.getAllPipelines();
    store.set('pipelines', allPipelines);
    return result;
  });

  ipcMain.handle('run-pipeline', async (_, id: string, input: string) => {
    try {
      const result = await pipelineService.execute(id, input);
      return result;
    } catch (error) {
      return { error: String(error), output: input };
    }
  });

  ipcMain.handle('test-pipeline-step', async (_, step: PipelineStep, input: string) => {
    try {
      const tempPipeline: Pipeline = {
        id: 'temp',
        name: 'temp',
        steps: [step],
        isActive: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      const result = await pipelineService.runPipeline(tempPipeline, input);
      return result;
    } catch (error) {
      return { error: String(error), output: input };
    }
  });

  // Automation Rules
  ipcMain.handle('get-automation-rules', () => {
    return automationEngine.getAllRules();
  });

  ipcMain.handle('save-automation-rule', (_, rule: AutomationRule) => {
    automationEngine.addRule(rule);
    // Persist to store
    const allRules = automationEngine.getAllRules();
    store.set('automationRules', allRules);
    return rule;
  });

  ipcMain.handle('delete-automation-rule', (_, id: string) => {
    const result = automationEngine.deleteRule(id);
    // Persist to store
    const allRules = automationEngine.getAllRules();
    store.set('automationRules', allRules);
    return result;
  });

  ipcMain.handle('toggle-automation-rule', (_, id: string, enabled: boolean) => {
    const result = automationEngine.updateRule(id, { enabled });
    // Persist to store
    const allRules = automationEngine.getAllRules();
    store.set('automationRules', allRules);
    return result;
  });

  ipcMain.handle('test-automation-rule', async (_, id: string, content: string) => {
    const rule = automationEngine.getRule(id);
    if (!rule) return { error: 'Rule not found' };

    const context: RuleContext = {
      content,
      type: 'text',
      timestamp: Date.now(),
      metadata: {},
    };

    try {
      const results = await automationEngine.evaluate(context);
      return results.find(r => r.rule.id === id) || { success: false, error: 'Rule did not match' };
    } catch (error) {
      return { error: String(error) };
    }
  });

  // Integrations
  ipcMain.handle('get-integrations', () => {
    return appIntegrationService.getIntegrationConfig();
  });

  ipcMain.handle('save-integrations', (_, config: IntegrationConfig) => {
    appIntegrationService.setIntegrationConfig(config);
    store.set('integrations', config);
    return config;
  });

  ipcMain.handle('test-integration', async (_, type: string) => {
    try {
      if (type === 'notion') {
        const result = await appIntegrationService.saveToNotion('Test from AI Paste');
        return { success: result };
      }
      if (type === 'obsidian') {
        const result = await appIntegrationService.saveToObsidian('Test from AI Paste', 'Test');
        return { success: result };
      }
      return { success: false, error: 'Unknown integration type' };
    } catch (error) {
      return { success: false, error: String(error) };
    }
  });

  ipcMain.handle('quick-save', async (_, content: string, target: string) => {
    return appIntegrationService.quickSave(content, target as 'notion' | 'obsidian');
  });

  // Webhooks
  ipcMain.handle('get-webhooks', () => {
    return appIntegrationService.getWebhooks();
  });

  ipcMain.handle('save-webhook', (_, webhook: WebhookConfig) => {
    appIntegrationService.addWebhook(webhook);
    const allWebhooks = appIntegrationService.getWebhooks();
    store.set('webhooks', allWebhooks);
    return webhook;
  });

  ipcMain.handle('delete-webhook', (_, id: string) => {
    const result = appIntegrationService.removeWebhook(id);
    const allWebhooks = appIntegrationService.getWebhooks();
    store.set('webhooks', allWebhooks);
    return result;
  });

  ipcMain.handle('test-webhook', async (_, id: string) => {
    const webhooks = appIntegrationService.getWebhooks();
    const webhook = webhooks.find(w => w.id === id);
    if (!webhook) return { success: false, error: 'Webhook not found' };

    try {
      await appIntegrationService.triggerWebhooks('copy', { content: 'Test from AI Paste', timestamp: Date.now() });
      return { success: true };
    } catch (error) {
      return { success: false, error: String(error) };
    }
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

  // Multi-Clipboard
  ipcMain.handle('get-multi-clipboard-slots', () => {
    return multiClipboardService.getAllSlots();
  });

  ipcMain.handle('set-multi-clipboard-slot', (_, slotId: number, content: string, type: 'text' | 'image' = 'text', label?: string) => {
    return multiClipboardService.setSlot(slotId, content, type, label);
  });

  ipcMain.handle('get-multi-clipboard-slot', (_, slotId: number) => {
    return multiClipboardService.getSlot(slotId);
  });

  ipcMain.handle('clear-multi-clipboard-slot', (_, slotId: number) => {
    return multiClipboardService.clearSlot(slotId);
  });

  // Chain Paste
  ipcMain.handle('get-chains', () => {
    return chainPasteService.getAllChains();
  });

  ipcMain.handle('create-chain', (_, name: string, contents: string[], separator: string) => {
    const chain = chainPasteService.createChain(name, contents, separator);
    // Persist to store
    store.set('chains', chainPasteService.getAllChains());
    return chain;
  });

  ipcMain.handle('delete-chain', (_, chainId: string) => {
    const result = chainPasteService.deleteChain(chainId);
    store.set('chains', chainPasteService.getAllChains());
    return result;
  });

  ipcMain.handle('start-chain', (_, chainId: string) => {
    return chainPasteService.startChain(chainId);
  });

  ipcMain.handle('stop-chain', () => {
    chainPasteService.stopChain();
    return true;
  });

  ipcMain.handle('get-next-chain-item', () => {
    return chainPasteService.getNextItem();
  });

  ipcMain.handle('get-chain-as-string', (_, chainId: string) => {
    return chainPasteService.getChainAsString(chainId);
  });

  // License operations
  ipcMain.handle('get-license-info', () => {
    return licenseService.getLicenseInfo();
  });

  ipcMain.handle('activate-license', async (_, licenseKey: string) => {
    return licenseService.activateLicense(licenseKey);
  });

  ipcMain.handle('deactivate-license', () => {
    licenseService.deactivateLicense();
    return { success: true };
  });

  ipcMain.handle('check-feature', (_, feature: string) => {
    return licenseService.hasFeature(feature);
  });

  ipcMain.handle('is-pro', () => {
    return licenseService.isPro();
  });

  ipcMain.handle('get-free-limits', () => {
    return licenseService.getFreeLimits();
  });

  ipcMain.handle('check-limit', (_, type: 'history' | 'templates' | 'pipelines', count: number) => {
    return licenseService.isLimitReached(type, count);
  });
}

app.whenReady().then(() => {
  // Initialize services
  licenseService = new LicenseService(store);
  clipboardManager = new ClipboardManager(store);
  aiService = new AIService(store);
  syncService = new SyncService(store, clipboardManager);

  // Initialize pipeline service with AI processor
  pipelineService = new PipelineService(async (text: string, action: string, config: any) => {
    switch (action) {
      case 'translate':
        return aiService.translate(text, config.targetLang || 'en');
      case 'rewrite':
        return aiService.rewrite(text, config.style || 'formal');
      case 'summarize':
        return aiService.summarize(text);
      case 'format':
        if (config.type === 'code') return aiService.formatCode(text, config.language);
        if (config.type === 'json') return aiService.formatJSON(text);
        return text;
      default:
        return text;
    }
  });

  // Load saved pipelines from store
  const savedPipelines = store.get('pipelines', []) as Pipeline[];
  savedPipelines.forEach(p => pipelineService.addPipeline(p));

  // Initialize automation engine
  automationEngine = new AutomationRuleEngine();

  // Load saved automation rules from store
  const savedRules = store.get('automationRules', []) as AutomationRule[];
  savedRules.forEach(r => automationEngine.addRule(r));

  // Register AI action handlers for automation
  automationEngine.registerActionHandler('translate', async (config, ctx) => {
    const result = await aiService.translate(ctx.content, config.targetLang || 'en');
    return { type: 'translate', content: result };
  });

  automationEngine.registerActionHandler('rewrite', async (config, ctx) => {
    const result = await aiService.rewrite(ctx.content, config.style || 'formal');
    return { type: 'rewrite', content: result };
  });

  // Initialize app integration service
  appIntegrationService = new AppIntegrationService();

  // Initialize smart category service
  smartCategoryService = new SmartCategoryService();

  // Initialize multi-clipboard service
  multiClipboardService = new MultiClipboardService();

  // Initialize chain paste service
  chainPasteService = new ChainPasteService();

  // Load saved chains from store
  const savedChains = store.get('chains', []) as any[];
  chainPasteService.importChains(savedChains);

  // Load saved integrations config from store
  const savedIntegrations = store.get('integrations', {}) as IntegrationConfig;
  appIntegrationService.setIntegrationConfig(savedIntegrations);

  // Load saved webhooks from store
  const savedWebhooks = store.get('webhooks', []) as WebhookConfig[];
  savedWebhooks.forEach(w => appIntegrationService.addWebhook(w));

  createWindow();
  createTray();
  registerShortcuts();
  setupIPC();

  // Start clipboard monitoring
  clipboardManager.startMonitoring();

  // Start API server for web access
  apiServer = new APIServer(clipboardManager, store);
  apiServer.start();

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
  apiServer.stop();
});
