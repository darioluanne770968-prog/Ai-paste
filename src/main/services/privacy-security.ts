/**
 * 隐私与安全服务
 * 本地AI、端到端加密、隐身模式、敏感数据保护
 */

import * as crypto from 'crypto';

export interface SecurityConfig {
  localAIEnabled: boolean;
  localAIEndpoint?: string;
  localAIModel?: string;
  e2eEncryptionEnabled: boolean;
  encryptionKey?: string;
  incognitoMode: boolean;
  autoDeleteSensitive: boolean;
  sensitiveRetentionMs: number;
  appWhitelist: string[];
  appBlacklist: string[];
}

export interface SensitivePattern {
  id: string;
  name: string;
  pattern: RegExp;
  action: 'mask' | 'delete' | 'warn' | 'encrypt';
  enabled: boolean;
}

export interface EncryptedData {
  iv: string;
  authTag: string;
  data: string;
}

export class PrivacySecurityService {
  private config: SecurityConfig = {
    localAIEnabled: false,
    e2eEncryptionEnabled: false,
    incognitoMode: false,
    autoDeleteSensitive: true,
    sensitiveRetentionMs: 5 * 60 * 1000, // 5 minutes
    appWhitelist: [],
    appBlacklist: [],
  };

  private sensitivePatterns: Map<string, SensitivePattern> = new Map();
  private masterKey: Buffer | null = null;
  private incognitoHistory: any[] = [];

  constructor() {
    this.initDefaultPatterns();
  }

  private initDefaultPatterns() {
    const patterns: SensitivePattern[] = [
      {
        id: 'password',
        name: 'Password',
        pattern: /password\s*[:=]\s*['"]?([^'"\s]+)['"]?/gi,
        action: 'mask',
        enabled: true,
      },
      {
        id: 'api-key',
        name: 'API Key',
        pattern: /api[_-]?key\s*[:=]\s*['"]?([^'"\s]+)['"]?/gi,
        action: 'mask',
        enabled: true,
      },
      {
        id: 'secret',
        name: 'Secret',
        pattern: /secret\s*[:=]\s*['"]?([^'"\s]+)['"]?/gi,
        action: 'mask',
        enabled: true,
      },
      {
        id: 'token',
        name: 'Token',
        pattern: /token\s*[:=]\s*['"]?([^'"\s]+)['"]?/gi,
        action: 'mask',
        enabled: true,
      },
      {
        id: 'private-key',
        name: 'Private Key',
        pattern: /-----BEGIN.*PRIVATE KEY-----[\s\S]*?-----END.*PRIVATE KEY-----/g,
        action: 'delete',
        enabled: true,
      },
      {
        id: 'credit-card',
        name: 'Credit Card',
        pattern: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
        action: 'mask',
        enabled: true,
      },
      {
        id: 'ssn',
        name: 'SSN',
        pattern: /\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b/g,
        action: 'mask',
        enabled: true,
      },
      {
        id: 'openai-key',
        name: 'OpenAI API Key',
        pattern: /sk-[a-zA-Z0-9]{48}/g,
        action: 'mask',
        enabled: true,
      },
      {
        id: 'github-token',
        name: 'GitHub Token',
        pattern: /ghp_[a-zA-Z0-9]{36}/g,
        action: 'mask',
        enabled: true,
      },
      {
        id: 'aws-key',
        name: 'AWS Key',
        pattern: /AKIA[0-9A-Z]{16}/g,
        action: 'mask',
        enabled: true,
      },
    ];

    patterns.forEach(p => this.sensitivePatterns.set(p.id, p));
  }

  // Configuration
  setConfig(config: Partial<SecurityConfig>): void {
    this.config = { ...this.config, ...config };
  }

  getConfig(): SecurityConfig {
    return { ...this.config };
  }

  // Incognito mode
  enableIncognitoMode(): void {
    this.config.incognitoMode = true;
    this.incognitoHistory = [];
  }

  disableIncognitoMode(): void {
    this.config.incognitoMode = false;
    this.incognitoHistory = []; // Clear incognito history
  }

  isIncognitoMode(): boolean {
    return this.config.incognitoMode;
  }

  // Store item in incognito mode (not persisted)
  addIncognitoItem(item: any): void {
    if (this.config.incognitoMode) {
      this.incognitoHistory.unshift(item);
      // Keep only last 50 items
      if (this.incognitoHistory.length > 50) {
        this.incognitoHistory.pop();
      }
    }
  }

  getIncognitoHistory(): any[] {
    return this.incognitoHistory;
  }

  clearIncognitoHistory(): void {
    this.incognitoHistory = [];
  }

  // Sensitive data detection
  detectSensitiveData(content: string): { hasSensitive: boolean; matches: { pattern: string; count: number }[] } {
    const matches: { pattern: string; count: number }[] = [];
    let hasSensitive = false;

    for (const pattern of this.sensitivePatterns.values()) {
      if (!pattern.enabled) continue;

      const patternMatches = content.match(pattern.pattern);
      if (patternMatches) {
        hasSensitive = true;
        matches.push({
          pattern: pattern.name,
          count: patternMatches.length,
        });
      }
    }

    return { hasSensitive, matches };
  }

  // Mask sensitive content
  maskSensitiveContent(content: string): string {
    let masked = content;

    for (const pattern of this.sensitivePatterns.values()) {
      if (!pattern.enabled || pattern.action !== 'mask') continue;

      masked = masked.replace(pattern.pattern, (match) => {
        // Preserve structure but hide value
        const parts = match.split(/[:=]/);
        if (parts.length === 2) {
          return `${parts[0]}:****`;
        }
        return '*'.repeat(Math.min(match.length, 12));
      });
    }

    return masked;
  }

  // Should content be deleted
  shouldDelete(content: string): boolean {
    for (const pattern of this.sensitivePatterns.values()) {
      if (!pattern.enabled || pattern.action !== 'delete') continue;

      if (pattern.pattern.test(content)) {
        return true;
      }
    }
    return false;
  }

  // App whitelist/blacklist
  shouldMonitorApp(appName: string, bundleId?: string): boolean {
    const { appWhitelist, appBlacklist } = this.config;

    // Check blacklist first
    if (appBlacklist.length > 0) {
      if (appBlacklist.includes(appName) || (bundleId && appBlacklist.includes(bundleId))) {
        return false;
      }
    }

    // If whitelist is set, only monitor whitelisted apps
    if (appWhitelist.length > 0) {
      return appWhitelist.includes(appName) || (bundleId ? appWhitelist.includes(bundleId) : false);
    }

    return true;
  }

  // Encryption
  initializeEncryption(password: string): void {
    this.masterKey = crypto.scryptSync(password, 'ai-paste-salt', 32);
    this.config.e2eEncryptionEnabled = true;
  }

  encrypt(data: string): EncryptedData | null {
    if (!this.masterKey) return null;

    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-gcm', this.masterKey, iv);

    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    return {
      iv: iv.toString('hex'),
      authTag: cipher.getAuthTag().toString('hex'),
      data: encrypted,
    };
  }

  decrypt(encrypted: EncryptedData): string | null {
    if (!this.masterKey) return null;

    try {
      const iv = Buffer.from(encrypted.iv, 'hex');
      const authTag = Buffer.from(encrypted.authTag, 'hex');

      const decipher = crypto.createDecipheriv('aes-256-gcm', this.masterKey, iv);
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(encrypted.data, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch {
      return null;
    }
  }

  // Local AI (Ollama)
  async callLocalAI(prompt: string, systemPrompt?: string): Promise<string> {
    if (!this.config.localAIEnabled || !this.config.localAIEndpoint) {
      throw new Error('Local AI not configured');
    }

    const response = await fetch(`${this.config.localAIEndpoint}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.config.localAIModel || 'llama3.2',
        prompt: systemPrompt ? `${systemPrompt}\n\n${prompt}` : prompt,
        stream: false,
      }),
    });

    const data = await response.json() as { response: string };
    return data.response;
  }

  async testLocalAIConnection(): Promise<boolean> {
    if (!this.config.localAIEndpoint) return false;

    try {
      const response = await fetch(`${this.config.localAIEndpoint}/api/tags`);
      return response.ok;
    } catch {
      return false;
    }
  }

  async getLocalAIModels(): Promise<string[]> {
    if (!this.config.localAIEndpoint) return [];

    try {
      const response = await fetch(`${this.config.localAIEndpoint}/api/tags`);
      const data = await response.json() as { models?: Array<{ name: string }> };
      return data.models?.map((m) => m.name) || [];
    } catch {
      return [];
    }
  }

  // Auto-delete sensitive items
  scheduleAutoDelete(itemId: string, callback: () => void): NodeJS.Timeout {
    return setTimeout(() => {
      callback();
    }, this.config.sensitiveRetentionMs);
  }

  // Pattern management
  addSensitivePattern(pattern: SensitivePattern): void {
    this.sensitivePatterns.set(pattern.id, pattern);
  }

  removeSensitivePattern(id: string): boolean {
    return this.sensitivePatterns.delete(id);
  }

  getSensitivePatterns(): SensitivePattern[] {
    return Array.from(this.sensitivePatterns.values());
  }

  togglePattern(id: string, enabled: boolean): boolean {
    const pattern = this.sensitivePatterns.get(id);
    if (pattern) {
      pattern.enabled = enabled;
      return true;
    }
    return false;
  }

  // Generate security report
  generateSecurityReport(): string {
    const patterns = this.getSensitivePatterns();
    const enabledPatterns = patterns.filter(p => p.enabled);

    let report = `# Security Configuration Report\n\n`;
    report += `Generated: ${new Date().toLocaleString()}\n\n`;

    report += `## Status\n`;
    report += `- Incognito Mode: ${this.config.incognitoMode ? 'Enabled' : 'Disabled'}\n`;
    report += `- E2E Encryption: ${this.config.e2eEncryptionEnabled ? 'Enabled' : 'Disabled'}\n`;
    report += `- Local AI: ${this.config.localAIEnabled ? 'Enabled' : 'Disabled'}\n`;
    report += `- Auto-delete Sensitive: ${this.config.autoDeleteSensitive ? 'Enabled' : 'Disabled'}\n\n`;

    report += `## Sensitive Data Patterns\n`;
    report += `Active patterns: ${enabledPatterns.length}/${patterns.length}\n\n`;

    for (const pattern of enabledPatterns) {
      report += `- ${pattern.name}: ${pattern.action}\n`;
    }

    if (this.config.appWhitelist.length > 0) {
      report += `\n## App Whitelist\n`;
      this.config.appWhitelist.forEach(app => {
        report += `- ${app}\n`;
      });
    }

    if (this.config.appBlacklist.length > 0) {
      report += `\n## App Blacklist\n`;
      this.config.appBlacklist.forEach(app => {
        report += `- ${app}\n`;
      });
    }

    return report;
  }
}

export const privacySecurity = new PrivacySecurityService();
