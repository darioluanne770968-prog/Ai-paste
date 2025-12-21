/**
 * 跨应用集成服务
 * 应用感知、Webhook、第三方服务同步
 */

import { app, BrowserWindow } from 'electron';

export interface AppContext {
  name: string;
  bundleId?: string;
  path?: string;
  pid?: number;
  title?: string;
}

export interface WebhookConfig {
  id: string;
  name: string;
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  bodyTemplate?: string;
  events: WebhookEvent[];
  enabled: boolean;
}

export type WebhookEvent = 'copy' | 'paste' | 'favorite' | 'delete' | 'ai_process' | 'rule_trigger';

export interface IntegrationConfig {
  notion?: {
    apiKey: string;
    databaseId: string;
    enabled: boolean;
  };
  obsidian?: {
    vaultPath: string;
    folder: string;
    enabled: boolean;
  };
  raycast?: {
    enabled: boolean;
  };
  alfred?: {
    enabled: boolean;
  };
}

export class AppIntegrationService {
  private webhooks: Map<string, WebhookConfig> = new Map();
  private integrations: IntegrationConfig = {};
  private currentApp: AppContext | null = null;

  // App detection recommendations based on detected app
  private appRecommendations: Record<string, string[]> = {
    'com.microsoft.VSCode': ['code:explain', 'code:optimize', 'code:format'],
    'com.apple.dt.Xcode': ['code:explain', 'code:optimize'],
    'com.jetbrains.intellij': ['code:explain', 'code:optimize', 'code:format'],
    'com.google.Chrome': ['translate', 'summarize', 'url:preview'],
    'com.apple.Safari': ['translate', 'summarize', 'url:preview'],
    'com.microsoft.Outlook': ['rewrite:formal', 'grammar', 'translate'],
    'com.apple.mail': ['rewrite:formal', 'grammar', 'translate'],
    'com.slack.Slack': ['rewrite:casual', 'translate'],
    'com.tinyspeck.slackmacgap': ['rewrite:casual', 'translate'],
    'com.microsoft.Word': ['rewrite', 'grammar', 'summarize'],
    'com.notion.id': ['format:markdown', 'summarize'],
    'md.obsidian': ['format:markdown', 'summarize', 'extract:keywords'],
    'com.figma.Desktop': ['translate', 'rewrite:concise'],
    'com.microsoft.Excel': ['format:json', 'extract:data'],
  };

  getRecommendedActions(appBundleId?: string): string[] {
    if (!appBundleId) return [];
    return this.appRecommendations[appBundleId] || [];
  }

  setCurrentApp(app: AppContext): void {
    this.currentApp = app;
  }

  getCurrentApp(): AppContext | null {
    return this.currentApp;
  }

  // Webhook management
  addWebhook(config: WebhookConfig): void {
    this.webhooks.set(config.id, config);
  }

  removeWebhook(id: string): boolean {
    return this.webhooks.delete(id);
  }

  getWebhooks(): WebhookConfig[] {
    return Array.from(this.webhooks.values());
  }

  async triggerWebhooks(event: WebhookEvent, data: any): Promise<void> {
    const webhooks = Array.from(this.webhooks.values())
      .filter(w => w.enabled && w.events.includes(event));

    await Promise.all(webhooks.map(webhook => this.executeWebhook(webhook, data)));
  }

  private async executeWebhook(webhook: WebhookConfig, data: any): Promise<boolean> {
    try {
      let body = webhook.bodyTemplate || JSON.stringify(data);

      // Replace template variables
      body = body.replace(/\{\{(\w+)\}\}/g, (_, key) => {
        return data[key] ?? '';
      });

      const response = await fetch(webhook.url, {
        method: webhook.method,
        headers: {
          'Content-Type': 'application/json',
          ...webhook.headers,
        },
        body: webhook.method !== 'GET' ? body : undefined,
      });

      return response.ok;
    } catch (error) {
      console.error('Webhook failed:', error);
      return false;
    }
  }

  // Notion integration
  async saveToNotion(content: string, metadata?: Record<string, any>): Promise<boolean> {
    const config = this.integrations.notion;
    if (!config?.enabled || !config.apiKey || !config.databaseId) {
      return false;
    }

    try {
      const response = await fetch('https://api.notion.com/v1/pages', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${config.apiKey}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          parent: { database_id: config.databaseId },
          properties: {
            Name: {
              title: [
                {
                  text: { content: content.substring(0, 100) + (content.length > 100 ? '...' : '') },
                },
              ],
            },
            Content: {
              rich_text: [
                {
                  text: { content: content.substring(0, 2000) },
                },
              ],
            },
            Type: {
              select: { name: metadata?.type || 'text' },
            },
            CreatedAt: {
              date: { start: new Date().toISOString() },
            },
          },
        }),
      });

      return response.ok;
    } catch (error) {
      console.error('Notion save failed:', error);
      return false;
    }
  }

  // Obsidian integration
  async saveToObsidian(content: string, title?: string): Promise<boolean> {
    const config = this.integrations.obsidian;
    if (!config?.enabled || !config.vaultPath) {
      return false;
    }

    try {
      const fs = require('fs');
      const path = require('path');

      const fileName = title
        ? `${title.replace(/[^\w\s-]/g, '')}.md`
        : `Clip-${Date.now()}.md`;
      const filePath = path.join(config.vaultPath, config.folder || '', fileName);

      const markdown = `---
created: ${new Date().toISOString()}
source: AI Paste
---

${content}
`;

      fs.writeFileSync(filePath, markdown, 'utf-8');
      return true;
    } catch (error) {
      console.error('Obsidian save failed:', error);
      return false;
    }
  }

  // Raycast/Alfred deep link support
  generateDeepLink(action: string, params?: Record<string, string>): string {
    const base = 'aipaste://';
    const query = params
      ? '?' + Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
      : '';
    return `${base}${action}${query}`;
  }

  // URL scheme handler
  handleDeepLink(url: string): { action: string; params: Record<string, string> } | null {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'aipaste:') return null;

      const action = parsed.pathname.replace(/^\/+/, '');
      const params: Record<string, string> = {};

      parsed.searchParams.forEach((value, key) => {
        params[key] = value;
      });

      return { action, params };
    } catch {
      return null;
    }
  }

  // Integration config management
  setIntegrationConfig(config: Partial<IntegrationConfig>): void {
    this.integrations = { ...this.integrations, ...config };
  }

  getIntegrationConfig(): IntegrationConfig {
    return this.integrations;
  }

  // Quick actions for common integrations
  async quickSave(content: string, target: 'notion' | 'obsidian'): Promise<boolean> {
    switch (target) {
      case 'notion':
        return this.saveToNotion(content);
      case 'obsidian':
        return this.saveToObsidian(content);
      default:
        return false;
    }
  }

  // Get active integrations
  getActiveIntegrations(): string[] {
    const active: string[] = [];

    if (this.integrations.notion?.enabled) active.push('notion');
    if (this.integrations.obsidian?.enabled) active.push('obsidian');
    if (this.integrations.raycast?.enabled) active.push('raycast');
    if (this.integrations.alfred?.enabled) active.push('alfred');

    return active;
  }
}

export const appIntegration = new AppIntegrationService();
