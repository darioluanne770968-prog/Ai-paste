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

  // Templates
  getTemplates: () => ipcRenderer.invoke('get-templates'),
  saveTemplate: (template: any) => ipcRenderer.invoke('save-template', template),
  deleteTemplate: (id: string) => ipcRenderer.invoke('delete-template', id),
  applyTemplate: (template: any, variables: Record<string, string>) => ipcRenderer.invoke('apply-template', template, variables),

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
