import { create } from 'zustand';

export type LicenseStatus = 'free' | 'pro' | 'expired' | 'invalid';

export interface LicenseInfo {
  status: LicenseStatus;
  licenseKey?: string;
  email?: string;
  activatedAt?: number;
  expiresAt?: number;
  features: string[];
}

interface LicenseState {
  licenseInfo: LicenseInfo;
  isLoading: boolean;
  showUpgradeModal: boolean;
  upgradeFeature: string | null;

  // Actions
  loadLicense: () => Promise<void>;
  activateLicense: (key: string) => Promise<{ success: boolean; message: string }>;
  deactivateLicense: () => Promise<void>;
  hasFeature: (feature: string) => boolean;
  isPro: () => boolean;
  openUpgradeModal: (feature?: string) => void;
  closeUpgradeModal: () => void;
}

export const useLicenseStore = create<LicenseState>((set, get) => ({
  licenseInfo: {
    status: 'free',
    features: ['clipboard_history', 'search', 'favorites', 'basic_templates'],
  },
  isLoading: false,
  showUpgradeModal: false,
  upgradeFeature: null,

  loadLicense: async () => {
    set({ isLoading: true });
    try {
      const info = await window.electronAPI?.getLicenseInfo();
      if (info) {
        set({ licenseInfo: info });
      }
    } catch (error) {
      console.error('Failed to load license:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  activateLicense: async (key: string) => {
    set({ isLoading: true });
    try {
      const result = await window.electronAPI?.activateLicense(key);
      if (result?.success) {
        await get().loadLicense();
      }
      return result || { success: false, message: 'Failed to activate license' };
    } catch (error) {
      return { success: false, message: String(error) };
    } finally {
      set({ isLoading: false });
    }
  },

  deactivateLicense: async () => {
    set({ isLoading: true });
    try {
      await window.electronAPI?.deactivateLicense();
      await get().loadLicense();
    } finally {
      set({ isLoading: false });
    }
  },

  hasFeature: (feature: string) => {
    return get().licenseInfo.features.includes(feature);
  },

  isPro: () => {
    return get().licenseInfo.status === 'pro';
  },

  openUpgradeModal: (feature?: string) => {
    set({ showUpgradeModal: true, upgradeFeature: feature || null });
  },

  closeUpgradeModal: () => {
    set({ showUpgradeModal: false, upgradeFeature: null });
  },
}));

// Feature names in Chinese for display
export const FEATURE_NAMES: Record<string, string> = {
  'unlimited_history': '无限历史记录',
  'ai_translate': 'AI 翻译',
  'ai_rewrite': 'AI 改写',
  'ai_summarize': 'AI 总结',
  'ai_grammar': 'AI 语法修复',
  'ai_code_explain': 'AI 代码解释',
  'ai_expand': 'AI 扩展',
  'ocr': 'OCR 文字识别',
  'pipelines': 'Pipeline 工作流',
  'automation': '自动化规则',
  'integrations': '第三方集成',
  'cloud_sync': '云同步',
  'multi_clipboard': '多剪贴板',
  'chain_paste': '链式粘贴',
  'smart_categories': '智能分类',
  'analytics': '使用分析',
  'unlimited_templates': '无限模板',
};
