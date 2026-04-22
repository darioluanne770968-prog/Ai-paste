import { create } from 'zustand';
import { getAPI, isElectron, apiClient } from './api-client';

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
  categories?: string[];
  detectedLanguage?: { language: string; confidence: number };
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  isBuiltIn: boolean;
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

  // Categories
  categories: Category[];
  selectedCategory: string | null;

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

  // Categories
  loadCategories: () => Promise<void>;
  setSelectedCategory: (category: string | null) => void;
  categorizeItem: (id: string) => Promise<void>;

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
  categories: [],
  selectedCategory: null,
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
      const api = getAPI();
      const history = await api?.getClipboardHistory() || [];
      set({ history, filteredHistory: history });
    } finally {
      set({ isLoading: false });
    }
  },

  loadSettings: async () => {
    try {
      const api = getAPI();
      const settings = await api?.getSettings() || get().settings;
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
    const api = getAPI();
    await api?.addToFavorites(id);
    const { history } = get();
    const updated = history.map(item =>
      item.id === id ? { ...item, isFavorite: true } : item
    );
    set({ history: updated, filteredHistory: updated });
    get().addToast('Added to favorites', 'success');
  },

  removeFromFavorites: async (id: string) => {
    const api = getAPI();
    await api?.removeFromFavorites(id);
    const { history } = get();
    const updated = history.map(item =>
      item.id === id ? { ...item, isFavorite: false } : item
    );
    set({ history: updated, filteredHistory: updated });
    get().addToast('Removed from favorites', 'info');
  },

  deleteItem: async (id: string) => {
    const api = getAPI();
    await api?.deleteItem(id);
    const { history } = get();
    const updated = history.filter(item => item.id !== id);
    set({ history: updated, filteredHistory: updated });
    get().addToast('Item deleted', 'info');
  },

  clearHistory: async () => {
    const api = getAPI();
    await api?.clearHistory();
    const { history } = get();
    const favorites = history.filter(item => item.isFavorite);
    set({ history: favorites, filteredHistory: favorites });
    get().addToast('History cleared', 'info');
  },

  copyToClipboard: async (content: string) => {
    const api = getAPI();
    await api?.copyToClipboard(content);
    get().addToast('Copied to clipboard', 'success');
  },

  // Templates
  loadTemplates: async () => {
    try {
      const api = getAPI();
      const templates = await api?.getTemplates() || [];
      set({ templates });
    } catch (error) {
      console.error('Failed to load templates:', error);
    }
  },

  saveTemplate: async (template: Template) => {
    const api = getAPI();
    await api?.saveTemplate(template);
    await get().loadTemplates();
    get().addToast('Template saved', 'success');
  },

  deleteTemplate: async (id: string) => {
    const api = getAPI();
    await api?.deleteTemplate(id);
    const { templates } = get();
    set({ templates: templates.filter(t => t.id !== id) });
    get().addToast('Template deleted', 'info');
  },

  // Categories
  loadCategories: async () => {
    try {
      const api = getAPI();
      const categories = await api?.getCategories() || [];
      set({ categories });
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  },

  setSelectedCategory: (category: string | null) => {
    const { history, searchQuery } = get();
    let filtered = history;

    if (category) {
      filtered = history.filter(item => item.categories?.includes(category));
    }

    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.content.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    set({ selectedCategory: category, filteredHistory: filtered });
  },

  categorizeItem: async (id: string) => {
    const { history } = get();
    const item = history.find(i => i.id === id);
    if (!item) return;

    try {
      const api = getAPI();
      const categories = await api?.categorizeContent(item.content) || [];
      const language = await api?.detectLanguage(item.content);

      const updated = history.map(i =>
        i.id === id ? { ...i, categories, detectedLanguage: language } : i
      );
      set({ history: updated, filteredHistory: updated });
    } catch (error) {
      console.error('Failed to categorize item:', error);
    }
  },

  // Settings
  saveSettings: async (settings: Settings) => {
    const api = getAPI();
    await api?.saveSettings(settings);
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

// Listen for new clipboard items (Electron mode)
if (isElectron()) {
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
} else {
  // Web mode: Poll for updates every 2 seconds
  let lastHistoryLength = 0;

  const pollClipboard = async () => {
    try {
      const isConnected = await apiClient.ping();
      if (isConnected) {
        const history = await apiClient.getClipboardHistory();
        const currentState = useStore.getState();

        // Only update if history has changed
        if (history.length !== lastHistoryLength ||
            (history[0]?.id !== currentState.history[0]?.id)) {
          lastHistoryLength = history.length;
          useStore.setState({
            history,
            filteredHistory: currentState.searchQuery
              ? history.filter((i: ClipboardItem) =>
                  i.content.toLowerCase().includes(currentState.searchQuery.toLowerCase()))
              : history,
          });
        }
      }
    } catch (error) {
      // Desktop app might not be running
      console.debug('API server not available');
    }
  };

  // Start polling
  setInterval(pollClipboard, 2000);
  // Initial load
  pollClipboard();
}
