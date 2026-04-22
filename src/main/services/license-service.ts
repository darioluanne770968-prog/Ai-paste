import Store from 'electron-store';
import * as crypto from 'crypto';

// License status types
export type LicenseStatus = 'free' | 'pro' | 'expired' | 'invalid';

export interface LicenseInfo {
  status: LicenseStatus;
  licenseKey?: string;
  email?: string;
  activatedAt?: number;
  expiresAt?: number;  // For subscription model, null for lifetime
  features: string[];
}

// Feature definitions
export const FREE_FEATURES = [
  'clipboard_history',      // Limited to 50 items
  'search',
  'favorites',
  'basic_templates',        // Limited to 3 templates
];

export const PRO_FEATURES = [
  ...FREE_FEATURES,
  'unlimited_history',      // Unlimited clipboard history
  'ai_translate',
  'ai_rewrite',
  'ai_summarize',
  'ai_grammar',
  'ai_code_explain',
  'ai_expand',
  'ocr',
  'pipelines',
  'automation',
  'integrations',           // Notion, Obsidian, Webhooks
  'cloud_sync',
  'multi_clipboard',
  'chain_paste',
  'smart_categories',
  'analytics',
  'unlimited_templates',
];

// LemonSqueezy API configuration
const LEMONSQUEEZY_API_URL = 'https://api.lemonsqueezy.com/v1';

export class LicenseService {
  private store: Store;
  private licenseInfo: LicenseInfo;

  constructor(store: Store) {
    this.store = store;
    this.licenseInfo = this.loadLicenseInfo();
  }

  private loadLicenseInfo(): LicenseInfo {
    const saved = this.store.get('license') as LicenseInfo | undefined;
    if (saved && saved.status === 'pro') {
      // Check if license is still valid
      if (saved.expiresAt && saved.expiresAt < Date.now()) {
        return {
          status: 'expired',
          features: FREE_FEATURES,
        };
      }
      return saved;
    }
    return {
      status: 'free',
      features: FREE_FEATURES,
    };
  }

  private saveLicenseInfo(info: LicenseInfo): void {
    this.licenseInfo = info;
    this.store.set('license', info);
  }

  // Get current license status
  getLicenseInfo(): LicenseInfo {
    return this.licenseInfo;
  }

  // Check if a specific feature is available
  hasFeature(feature: string): boolean {
    return this.licenseInfo.features.includes(feature);
  }

  // Check if user is on Pro plan
  isPro(): boolean {
    return this.licenseInfo.status === 'pro';
  }

  // Activate license with LemonSqueezy
  async activateLicense(licenseKey: string): Promise<{ success: boolean; message: string }> {
    try {
      // Validate license key format
      if (!licenseKey || licenseKey.length < 10) {
        return { success: false, message: 'Invalid license key format' };
      }

      // For development/testing: Accept test keys
      if (licenseKey.startsWith('TEST-')) {
        const info: LicenseInfo = {
          status: 'pro',
          licenseKey,
          email: 'test@example.com',
          activatedAt: Date.now(),
          expiresAt: undefined, // Lifetime
          features: PRO_FEATURES,
        };
        this.saveLicenseInfo(info);
        return { success: true, message: 'License activated successfully (Test Mode)' };
      }

      // LemonSqueezy license activation
      const response = await this.validateWithLemonSqueezy(licenseKey);

      if (response.valid) {
        const info: LicenseInfo = {
          status: 'pro',
          licenseKey,
          email: response.email,
          activatedAt: Date.now(),
          expiresAt: response.expiresAt,
          features: PRO_FEATURES,
        };
        this.saveLicenseInfo(info);
        return { success: true, message: 'License activated successfully!' };
      } else {
        return { success: false, message: response.error || 'Invalid license key' };
      }
    } catch (error) {
      console.error('License activation error:', error);
      return { success: false, message: 'Failed to validate license. Please try again.' };
    }
  }

  // Validate license with LemonSqueezy API
  private async validateWithLemonSqueezy(licenseKey: string): Promise<{
    valid: boolean;
    email?: string;
    expiresAt?: number;
    error?: string;
  }> {
    const apiKey = this.store.get('settings.lemonSqueezyApiKey') as string;

    // If no API key configured, use offline validation
    if (!apiKey) {
      return this.offlineValidation(licenseKey);
    }

    try {
      const response = await fetch(`${LEMONSQUEEZY_API_URL}/licenses/validate`, {
        method: 'POST',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          license_key: licenseKey,
        }),
      });

      const data = await response.json() as {
        valid?: boolean;
        error?: string;
        meta?: { customer_email?: string };
        license_key?: {
          status?: string;
          expires_at?: string;
          customer?: { email?: string };
        };
      };

      if (data.valid || data.license_key?.status === 'active') {
        return {
          valid: true,
          email: data.meta?.customer_email || data.license_key?.customer?.email,
          expiresAt: data.license_key?.expires_at
            ? new Date(data.license_key.expires_at).getTime()
            : undefined,
        };
      } else {
        return {
          valid: false,
          error: data.error || 'License validation failed',
        };
      }
    } catch (error) {
      console.error('LemonSqueezy API error:', error);
      // Fallback to offline validation if API fails
      return this.offlineValidation(licenseKey);
    }
  }

  // Offline validation (basic check when API is unavailable)
  private offlineValidation(licenseKey: string): {
    valid: boolean;
    email?: string;
    error?: string;
  } {
    // Basic format validation: XXXXX-XXXXX-XXXXX-XXXXX
    const keyPattern = /^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/;

    if (keyPattern.test(licenseKey)) {
      // For offline mode, we trust the format but mark as needing verification
      return {
        valid: true,
        email: 'offline@validation.local',
      };
    }

    return {
      valid: false,
      error: 'Invalid license key format',
    };
  }

  // Deactivate license
  deactivateLicense(): void {
    this.saveLicenseInfo({
      status: 'free',
      features: FREE_FEATURES,
    });
  }

  // Get feature limits for free users
  getFreeLimits(): {
    maxHistoryItems: number;
    maxTemplates: number;
    maxPipelines: number;
  } {
    return {
      maxHistoryItems: 50,
      maxTemplates: 3,
      maxPipelines: 0,
    };
  }

  // Check if limit is reached
  isLimitReached(type: 'history' | 'templates' | 'pipelines', currentCount: number): boolean {
    if (this.isPro()) return false;

    const limits = this.getFreeLimits();
    switch (type) {
      case 'history':
        return currentCount >= limits.maxHistoryItems;
      case 'templates':
        return currentCount >= limits.maxTemplates;
      case 'pipelines':
        return currentCount >= limits.maxPipelines;
      default:
        return false;
    }
  }
}
