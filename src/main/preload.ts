import { contextBridge, ipcRenderer } from 'electron';

const electronAPI = {
  // Clipboard
  getClipboardHistory: () => ipcRenderer.invoke('get-clipboard-history'),
  getFavorites: () => ipcRenderer.invoke('get-favorites'),
  addToFavorites: (id: string) => ipcRenderer.invoke('add-to-favorites', id),
  removeFromFavorites: (id: string) => ipcRenderer.invoke('remove-from-favorites', id),
  deleteItem: (id: string) => ipcRenderer.invoke('delete-item', id),
  clearHistory: () => ipcRenderer.invoke('clear-history'),
  copyToClipboard: (content: string) => ipcRenderer.invoke('copy-to-clipboard', content),
  searchHistory: (query: string) => ipcRenderer.invoke('search-history', query),

  // AI
  aiTranslate: (text: string, targetLang: string) => ipcRenderer.invoke('ai-translate', text, targetLang),
  aiRewrite: (text: string, style: string) => ipcRenderer.invoke('ai-rewrite', text, style),
  aiSummarize: (text: string) => ipcRenderer.invoke('ai-summarize', text),
  aiFixGrammar: (text: string) => ipcRenderer.invoke('ai-fix-grammar', text),
  aiFormatConvert: (text: string, from: string, to: string) => ipcRenderer.invoke('ai-format-convert', text, from, to),
  aiExplainCode: (code: string) => ipcRenderer.invoke('ai-explain-code', code),
  aiOptimizeCode: (code: string) => ipcRenderer.invoke('ai-optimize-code', code),
  aiExpand: (text: string) => ipcRenderer.invoke('ai-expand', text),
  aiExtractKeywords: (text: string) => ipcRenderer.invoke('ai-extract-keywords', text),
  aiStyleConvert: (text: string, style: string) => ipcRenderer.invoke('ai-style-convert', text, style),
  aiContinueWriting: (text: string, length: 'short' | 'medium' | 'long') => ipcRenderer.invoke('ai-continue-writing', text, length),
  aiExpandBulletPoints: (text: string) => ipcRenderer.invoke('ai-expand-bullet-points', text),
  aiCategorize: (text: string) => ipcRenderer.invoke('ai-categorize', text),

  // Smart Categories
  getCategories: () => ipcRenderer.invoke('get-categories'),
  categorizeContent: (content: string) => ipcRenderer.invoke('categorize-content', content),
  suggestCategory: (content: string) => ipcRenderer.invoke('suggest-category', content),
  detectLanguage: (content: string) => ipcRenderer.invoke('detect-language', content),
  addCustomCategory: (category: any) => ipcRenderer.invoke('add-custom-category', category),
  removeCustomCategory: (id: string) => ipcRenderer.invoke('remove-custom-category', id),

  // Templates
  getTemplates: () => ipcRenderer.invoke('get-templates'),
  saveTemplate: (template: any) => ipcRenderer.invoke('save-template', template),
  deleteTemplate: (id: string) => ipcRenderer.invoke('delete-template', id),
  applyTemplate: (template: any, variables: Record<string, string>) => ipcRenderer.invoke('apply-template', template, variables),

  // Pipelines
  getPipelines: () => ipcRenderer.invoke('get-pipelines'),
  savePipeline: (pipeline: any) => ipcRenderer.invoke('save-pipeline', pipeline),
  deletePipeline: (id: string) => ipcRenderer.invoke('delete-pipeline', id),
  runPipeline: (id: string, input: string) => ipcRenderer.invoke('run-pipeline', id, input),
  testPipelineStep: (step: any, input: string) => ipcRenderer.invoke('test-pipeline-step', step, input),

  // Automation Rules
  getAutomationRules: () => ipcRenderer.invoke('get-automation-rules'),
  saveAutomationRule: (rule: any) => ipcRenderer.invoke('save-automation-rule', rule),
  deleteAutomationRule: (id: string) => ipcRenderer.invoke('delete-automation-rule', id),
  toggleAutomationRule: (id: string, enabled: boolean) => ipcRenderer.invoke('toggle-automation-rule', id, enabled),
  testAutomationRule: (id: string, content: string) => ipcRenderer.invoke('test-automation-rule', id, content),

  // Integrations
  getIntegrations: () => ipcRenderer.invoke('get-integrations'),
  saveIntegrations: (config: any) => ipcRenderer.invoke('save-integrations', config),
  testIntegration: (type: string) => ipcRenderer.invoke('test-integration', type),
  quickSave: (content: string, target: string) => ipcRenderer.invoke('quick-save', content, target),

  // Webhooks
  getWebhooks: () => ipcRenderer.invoke('get-webhooks'),
  saveWebhook: (webhook: any) => ipcRenderer.invoke('save-webhook', webhook),
  deleteWebhook: (id: string) => ipcRenderer.invoke('delete-webhook', id),
  testWebhook: (id: string) => ipcRenderer.invoke('test-webhook', id),

  // Multi-Clipboard
  getMultiClipboardSlots: () => ipcRenderer.invoke('get-multi-clipboard-slots'),
  setMultiClipboardSlot: (slotId: number, content: string, type?: 'text' | 'image', label?: string) => ipcRenderer.invoke('set-multi-clipboard-slot', slotId, content, type, label),
  getMultiClipboardSlot: (slotId: number) => ipcRenderer.invoke('get-multi-clipboard-slot', slotId),
  clearMultiClipboardSlot: (slotId: number) => ipcRenderer.invoke('clear-multi-clipboard-slot', slotId),

  // Chain Paste
  getChains: () => ipcRenderer.invoke('get-chains'),
  createChain: (name: string, contents: string[], separator: string) => ipcRenderer.invoke('create-chain', name, contents, separator),
  deleteChain: (chainId: string) => ipcRenderer.invoke('delete-chain', chainId),
  startChain: (chainId: string) => ipcRenderer.invoke('start-chain', chainId),
  stopChain: () => ipcRenderer.invoke('stop-chain'),
  getNextChainItem: () => ipcRenderer.invoke('get-next-chain-item'),
  getChainAsString: (chainId: string) => ipcRenderer.invoke('get-chain-as-string', chainId),

  // OCR
  ocrRecognize: (imagePath: string) => ipcRenderer.invoke('ocr-recognize', imagePath),

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (settings: any) => ipcRenderer.invoke('save-settings', settings),

  // Sync
  syncUpload: () => ipcRenderer.invoke('sync-upload'),
  syncDownload: () => ipcRenderer.invoke('sync-download'),

  // Window
  hideWindow: () => ipcRenderer.invoke('window-hide'),
  minimizeWindow: () => ipcRenderer.invoke('window-minimize'),
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),

  // License
  getLicenseInfo: () => ipcRenderer.invoke('get-license-info'),
  activateLicense: (key: string) => ipcRenderer.invoke('activate-license', key),
  deactivateLicense: () => ipcRenderer.invoke('deactivate-license'),
  checkFeature: (feature: string) => ipcRenderer.invoke('check-feature', feature),
  isPro: () => ipcRenderer.invoke('is-pro'),
  getFreeLimits: () => ipcRenderer.invoke('get-free-limits'),
  checkLimit: (type: 'history' | 'templates' | 'pipelines', count: number) => ipcRenderer.invoke('check-limit', type, count),

  // Events
  onNewClipboardItem: (callback: (item: any) => void) => {
    ipcRenderer.on('new-clipboard-item', (_, item) => callback(item));
  },
  onNavigate: (callback: (page: string) => void) => {
    ipcRenderer.on('navigate', (_, page) => callback(page));
  },
  onItemPasted: (callback: (id: string) => void) => {
    ipcRenderer.on('item-pasted', (_, id) => callback(id));
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;
