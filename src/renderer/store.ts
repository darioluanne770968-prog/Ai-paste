import { create } from 'zustand';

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

export interface Template {
  id: string;
  name: string;
  content: string;
  variables: string[];
  category?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  shortcut: string;
  maxHistoryItems: number;
  theme: 'light' | 'dark' | 'system';
  apiProvider: 'openai' | 'anthropic';
  apiKey: string;
  autoStart: boolean;
  syncEnabled: boolean;
  syncKey?: string;
}

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppState {
  // Clipboard
  history: ClipboardItem[];
  searchQuery: string;
  filteredHistory: ClipboardItem[];

  // Templates
  templates: Template[];

  // Settings
  settings: Settings;
  theme: string;

  // UI
  isLoading: boolean;
  toasts: Toast[];

  // Actions
  loadHistory: () => Promise<void>;
  loadSettings: () => Promise<void>;
  setSearchQuery: (query: string) => void;
  addToFavorites: (id: string) => Promise<void>;
  removeFromFavorites: (id: string) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  copyToClipboard: (content: string) => Promise<void>;

  // Templates
  loadTemplates: () => Promise<void>;
  saveTemplate: (template: Template) => Promise<void>;
  deleteTemplate: (id: string) => Promise<void>;

  // Settings
  saveSettings: (settings: Settings) => Promise<void>;

  // Toast
  addToast: (message: string, type: Toast['type']) => void;
  removeToast: (id: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  // Initial state
  history: [],
  searchQuery: '',
  filteredHistory: [],
  templates: [],
  settings: {
    shortcut: 'CommandOrControl+Shift+V',
    maxHistoryItems: 100,
    theme: 'system',
    apiProvider: 'openai',
    apiKey: '',
    autoStart: false,
    syncEnabled: false,
  },
  theme: 'system',
  isLoading: false,
  toasts: [],

  // Actions
  loadHistory: async () => {
    set({ isLoading: true });
    try {
      const history = await window.electronAPI?.getClipboardHistory() || [];
      set({ history, filteredHistory: history });
    } finally {
      set({ isLoading: false });
    }
  },

  loadSettings: async () => {
    try {
      const settings = await window.electronAPI?.getSettings() || get().settings;
      set({ settings, theme: settings.theme });
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  },

  setSearchQuery: (query: string) => {
    const { history } = get();
    const filtered = query
      ? history.filter(item =>
          item.content.toLowerCase().includes(query.toLowerCase()) ||
          item.tags?.some(tag => tag.toLowerCase().includes(query.toLowerCase()))
        )
      : history;
    set({ searchQuery: query, filteredHistory: filtered });
  },

  addToFavorites: async (id: string) => {
    await window.electronAPI?.addToFavorites(id);
    const { history } = get();
    const updated = history.map(item =>
      item.id === id ? { ...item, isFavorite: true } : item
    );
    set({ history: updated, filteredHistory: updated });
    get().addToast('Added to favorites', 'success');
  },

  removeFromFavorites: async (id: string) => {
    await window.electronAPI?.removeFromFavorites(id);
    const { history } = get();
    const updated = history.map(item =>
      item.id === id ? { ...item, isFavorite: false } : item
    );
    set({ history: updated, filteredHistory: updated });
    get().addToast('Removed from favorites', 'info');
  },

  deleteItem: async (id: string) => {
    await window.electronAPI?.deleteItem(id);
    const { history } = get();
    const updated = history.filter(item => item.id !== id);
    set({ history: updated, filteredHistory: updated });
    get().addToast('Item deleted', 'info');
  },

  clearHistory: async () => {
    await window.electronAPI?.clearHistory();
    const { history } = get();
    const favorites = history.filter(item => item.isFavorite);
    set({ history: favorites, filteredHistory: favorites });
    get().addToast('History cleared', 'info');
  },

  copyToClipboard: async (content: string) => {
    await window.electronAPI?.copyToClipboard(content);
    get().addToast('Copied to clipboard', 'success');
  },

  // Templates
  loadTemplates: async () => {
    try {
      const templates = await window.electronAPI?.getTemplates() || [];
      set({ templates });
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  },

  saveTemplate: async (template: Template) => {
    await window.electronAPI?.saveTemplate(template);
    await get().loadTemplates();
    get().addToast('Template saved', 'success');
  },

  deleteTemplate: async (id: string) => {
    await window.electronAPI?.deleteTemplate(id);
    const { templates } = get();
    set({ templates: templates.filter(t => t.id !== id) });
    get().addToast('Template deleted', 'info');
  },

  // Settings
  saveSettings: async (settings: Settings) => {
    await window.electronAPI?.saveSettings(settings);
    set({ settings, theme: settings.theme });
    get().addToast('Settings saved', 'success');
  },

  // Toast
  addToast: (message: string, type: Toast['type']) => {
    const id = Date.now().toString();
    const { toasts } = get();
    set({ toasts: [...toasts, { id, message, type }] });
    setTimeout(() => get().removeToast(id), 3000);
  },

  removeToast: (id: string) => {
    const { toasts } = get();
    set({ toasts: toasts.filter(t => t.id !== id) });
  },
}));

// Listen for new clipboard items
window.electronAPI?.onNewClipboardItem((item: ClipboardItem) => {
  const { history, searchQuery } = useStore.getState();
  const updated = [item, ...history.filter(i => i.id !== item.id)];
  useStore.setState({
    history: updated,
    filteredHistory: searchQuery
      ? updated.filter(i => i.content.toLowerCase().includes(searchQuery.toLowerCase()))
      : updated,
  });
});
