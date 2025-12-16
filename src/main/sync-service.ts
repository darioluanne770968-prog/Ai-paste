import Store from 'electron-store';
import { ClipboardManager, ClipboardItem } from './clipboard-manager';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

interface SyncData {
  version: number;
  timestamp: number;
  items: ClipboardItem[];
  templates: any[];
  checksum: string;
}

export class SyncService {
  private store: Store;
  private clipboardManager: ClipboardManager;
  private syncPath: string;

  constructor(store: Store, clipboardManager: ClipboardManager) {
    this.store = store;
    this.clipboardManager = clipboardManager;
    this.syncPath = path.join(app.getPath('userData'), 'sync');

    // Ensure sync directory exists
    if (!fs.existsSync(this.syncPath)) {
      fs.mkdirSync(this.syncPath, { recursive: true });
    }
  }

  private generateChecksum(data: any): string {
    const str = JSON.stringify(data);
    return crypto.createHash('sha256').update(str).digest('hex').substring(0, 16);
  }

  private encrypt(data: string, key: string): string {
    const algorithm = 'aes-256-gcm';
    const iv = crypto.randomBytes(16);
    const keyBuffer = crypto.scryptSync(key, 'salt', 32);
    const cipher = crypto.createCipheriv(algorithm, keyBuffer, iv);

    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
  }

  private decrypt(encryptedData: string, key: string): string {
    const algorithm = 'aes-256-gcm';
    const parts = encryptedData.split(':');

    if (parts.length !== 3) {
      throw new Error('Invalid encrypted data format');
    }

    const iv = Buffer.from(parts[0], 'hex');
    const authTag = Buffer.from(parts[1], 'hex');
    const encrypted = parts[2];

    const keyBuffer = crypto.scryptSync(key, 'salt', 32);
    const decipher = crypto.createDecipheriv(algorithm, keyBuffer, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
  }

  async upload(): Promise<{ success: boolean; message: string }> {
    try {
      const settings = this.store.get('settings', {}) as any;

      if (!settings.syncEnabled) {
        return { success: false, message: 'Sync is not enabled' };
      }

      const syncKey = settings.syncKey || 'default-sync-key';

      const items = this.clipboardManager.getHistory();
      const templates = this.store.get('templates', []) as any[];

      const syncData: SyncData = {
        version: 1,
        timestamp: Date.now(),
        items: items.filter(item => item.isFavorite || item.usageCount > 3),
        templates,
        checksum: '',
      };

      syncData.checksum = this.generateChecksum({ items: syncData.items, templates: syncData.templates });

      const jsonData = JSON.stringify(syncData);
      const encryptedData = this.encrypt(jsonData, syncKey);

      // Save to local sync file (can be extended to cloud storage)
      const syncFilePath = path.join(this.syncPath, 'sync-data.enc');
      fs.writeFileSync(syncFilePath, encryptedData);

      // Store last sync time
      this.store.set('lastSyncUpload', Date.now());

      return {
        success: true,
        message: `Synced ${syncData.items.length} items and ${templates.length} templates`
      };
    } catch (error) {
      return {
        success: false,
        message: `Upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  async download(): Promise<{ success: boolean; message: string }> {
    try {
      const settings = this.store.get('settings', {}) as any;

      if (!settings.syncEnabled) {
        return { success: false, message: 'Sync is not enabled' };
      }

      const syncKey = settings.syncKey || 'default-sync-key';
      const syncFilePath = path.join(this.syncPath, 'sync-data.enc');

      if (!fs.existsSync(syncFilePath)) {
        return { success: false, message: 'No sync data found' };
      }

      const encryptedData = fs.readFileSync(syncFilePath, 'utf8');
      const jsonData = this.decrypt(encryptedData, syncKey);
      const syncData: SyncData = JSON.parse(jsonData);

      // Verify checksum
      const calculatedChecksum = this.generateChecksum({
        items: syncData.items,
        templates: syncData.templates
      });

      if (calculatedChecksum !== syncData.checksum) {
        return { success: false, message: 'Data integrity check failed' };
      }

      // Merge items
      const currentHistory = this.clipboardManager.getHistory();
      const mergedItems = this.mergeItems(currentHistory, syncData.items);

      // Update store
      this.store.set('clipboardHistory', mergedItems);

      // Merge templates
      const currentTemplates = this.store.get('templates', []) as any[];
      const mergedTemplates = this.mergeTemplates(currentTemplates, syncData.templates);
      this.store.set('templates', mergedTemplates);

      this.store.set('lastSyncDownload', Date.now());

      return {
        success: true,
        message: `Downloaded ${syncData.items.length} items and ${syncData.templates.length} templates`
      };
    } catch (error) {
      return {
        success: false,
        message: `Download failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private mergeItems(local: ClipboardItem[], remote: ClipboardItem[]): ClipboardItem[] {
    const merged = new Map<string, ClipboardItem>();

    // Add local items
    for (const item of local) {
      merged.set(item.id, item);
    }

    // Merge remote items
    for (const item of remote) {
      const existing = merged.get(item.id);
      if (!existing) {
        // Check for content match
        const contentMatch = Array.from(merged.values()).find(i => i.content === item.content);
        if (contentMatch) {
          // Update existing if remote is newer
          if (item.timestamp > contentMatch.timestamp) {
            contentMatch.timestamp = item.timestamp;
            contentMatch.usageCount = Math.max(contentMatch.usageCount, item.usageCount);
            contentMatch.isFavorite = contentMatch.isFavorite || item.isFavorite;
          }
        } else {
          merged.set(item.id, item);
        }
      } else {
        // Update if remote is newer
        if (item.timestamp > existing.timestamp) {
          existing.timestamp = item.timestamp;
          existing.usageCount = Math.max(existing.usageCount, item.usageCount);
          existing.isFavorite = existing.isFavorite || item.isFavorite;
        }
      }
    }

    // Sort by timestamp descending
    return Array.from(merged.values()).sort((a, b) => b.timestamp - a.timestamp);
  }

  private mergeTemplates(local: any[], remote: any[]): any[] {
    const merged = new Map<string, any>();

    for (const template of local) {
      merged.set(template.id, template);
    }

    for (const template of remote) {
      if (!merged.has(template.id)) {
        merged.set(template.id, template);
      } else {
        const existing = merged.get(template.id);
        if (template.updatedAt > (existing.updatedAt || 0)) {
          merged.set(template.id, template);
        }
      }
    }

    return Array.from(merged.values());
  }

  getLastSyncTime(): { upload: number | null; download: number | null } {
    return {
      upload: this.store.get('lastSyncUpload', null) as number | null,
      download: this.store.get('lastSyncDownload', null) as number | null,
    };
  }
}
