// API client for web browser access (when not running in Electron)

const API_BASE = 'http://127.0.0.1:21547/api';

// Check if we're running in Electron
export const isElectron = (): boolean => {
  return typeof window !== 'undefined' && typeof window.electronAPI !== 'undefined';
};

// HTTP API client for browser access
export const apiClient = {
  async getClipboardHistory() {
    const res = await fetch(`${API_BASE}/history`);
    const data = await res.json();
    return data.success ? data.data : [];
  },

  async getFavorites() {
    const res = await fetch(`${API_BASE}/favorites`);
    const data = await res.json();
    return data.success ? data.data : [];
  },

  async getTemplates() {
    const res = await fetch(`${API_BASE}/templates`);
    const data = await res.json();
    return data.success ? data.data : [];
  },

  async getSettings() {
    const res = await fetch(`${API_BASE}/settings`);
    const data = await res.json();
    return data.success ? data.data : {};
  },

  async addToFavorites(id: string) {
    await fetch(`${API_BASE}/favorite/${id}`, { method: 'POST' });
  },

  async removeFromFavorites(id: string) {
    await fetch(`${API_BASE}/favorite/${id}`, { method: 'DELETE' });
  },

  async deleteItem(id: string) {
    await fetch(`${API_BASE}/item/${id}`, { method: 'DELETE' });
  },

  async searchHistory(query: string) {
    const res = await fetch(`${API_BASE}/search?q=${encodeURIComponent(query)}`);
    const data = await res.json();
    return data.success ? data.data : [];
  },

  async ping() {
    try {
      const res = await fetch(`${API_BASE}/ping`);
      const data = await res.json();
      return data.success;
    } catch {
      return false;
    }
  },

  // These operations are not available in web mode
  async copyToClipboard(content: string) {
    // Use browser clipboard API
    await navigator.clipboard.writeText(content);
  },

  async clearHistory() {
    // Not available in web mode
    console.warn('clearHistory not available in web mode');
  },

  async saveTemplate(_template: unknown) {
    console.warn('saveTemplate not available in web mode');
  },

  async deleteTemplate(_id: string) {
    console.warn('deleteTemplate not available in web mode');
  },

  async saveSettings(_settings: unknown) {
    console.warn('saveSettings not available in web mode');
  },

  async getCategories() {
    return [];
  },

  async categorizeContent(_content: string) {
    return [];
  },

  async detectLanguage(_content: string) {
    return null;
  },

  // Stub for event listener (polling will be used instead)
  onNewClipboardItem(_callback: (item: unknown) => void) {
    // Not available in web mode - use polling instead
  },
};

// Get the appropriate API based on environment
export const getAPI = () => {
  if (isElectron()) {
    return window.electronAPI;
  }
  return apiClient;
};
