/**
 * 智能分析服务
 * 使用习惯分析、智能标签、内容关联图谱
 */

import { ClipboardItem } from '../clipboard-manager';

export interface UsageStats {
  totalItems: number;
  totalCopies: number;
  totalPastes: number;
  byType: Record<string, number>;
  byHour: number[];
  byDayOfWeek: number[];
  topKeywords: { word: string; count: number }[];
  avgContentLength: number;
  favoriteRatio: number;
  aiUsage: Record<string, number>;
}

export interface ContentRelation {
  sourceId: string;
  targetId: string;
  similarity: number;
  relationType: 'similar' | 'duplicate' | 'related' | 'continuation';
}

export interface SmartTag {
  id: string;
  name: string;
  color: string;
  rules: TagRule[];
  autoApply: boolean;
}

export interface TagRule {
  type: 'contains' | 'matches' | 'type' | 'length' | 'ai';
  value: any;
}

export class AnalyticsService {
  private usageData: {
    copies: { timestamp: number; type: string }[];
    pastes: { timestamp: number; itemId: string }[];
    aiUsage: { action: string; timestamp: number }[];
  } = {
    copies: [],
    pastes: [],
    aiUsage: [],
  };

  private smartTags: Map<string, SmartTag> = new Map();
  private contentRelations: ContentRelation[] = [];

  constructor() {
    this.initDefaultTags();
  }

  private initDefaultTags() {
    const defaultTags: SmartTag[] = [
      {
        id: 'code',
        name: 'Code',
        color: '#8b5cf6',
        rules: [{ type: 'type', value: 'code' }],
        autoApply: true,
      },
      {
        id: 'url',
        name: 'Link',
        color: '#3b82f6',
        rules: [{ type: 'type', value: 'link' }],
        autoApply: true,
      },
      {
        id: 'email',
        name: 'Email',
        color: '#10b981',
        rules: [{ type: 'matches', value: '^[\\w.-]+@[\\w.-]+\\.\\w+$' }],
        autoApply: true,
      },
      {
        id: 'important',
        name: 'Important',
        color: '#ef4444',
        rules: [{ type: 'contains', value: 'important|urgent|asap' }],
        autoApply: true,
      },
      {
        id: 'json',
        name: 'JSON',
        color: '#f59e0b',
        rules: [{ type: 'matches', value: '^\\s*[\\{\\[]' }],
        autoApply: true,
      },
      {
        id: 'long',
        name: 'Long Text',
        color: '#6366f1',
        rules: [{ type: 'length', value: { min: 500 } }],
        autoApply: true,
      },
    ];

    defaultTags.forEach(tag => this.smartTags.set(tag.id, tag));
  }

  // Track events
  trackCopy(type: string): void {
    this.usageData.copies.push({ timestamp: Date.now(), type });
    this.trimOldData();
  }

  trackPaste(itemId: string): void {
    this.usageData.pastes.push({ timestamp: Date.now(), itemId });
    this.trimOldData();
  }

  trackAIUsage(action: string): void {
    this.usageData.aiUsage.push({ action, timestamp: Date.now() });
  }

  private trimOldData(): void {
    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    this.usageData.copies = this.usageData.copies.filter(c => c.timestamp > thirtyDaysAgo);
    this.usageData.pastes = this.usageData.pastes.filter(p => p.timestamp > thirtyDaysAgo);
    this.usageData.aiUsage = this.usageData.aiUsage.filter(a => a.timestamp > thirtyDaysAgo);
  }

  // Generate usage statistics
  generateStats(items: ClipboardItem[]): UsageStats {
    const byType: Record<string, number> = {};
    const byHour: number[] = new Array(24).fill(0);
    const byDayOfWeek: number[] = new Array(7).fill(0);
    const wordFrequency: Map<string, number> = new Map();
    let totalLength = 0;
    let favoriteCount = 0;

    for (const item of items) {
      // By type
      byType[item.type] = (byType[item.type] || 0) + 1;

      // By time
      const date = new Date(item.timestamp);
      byHour[date.getHours()]++;
      byDayOfWeek[date.getDay()]++;

      // Content analysis
      totalLength += item.content.length;

      if (item.isFavorite) favoriteCount++;

      // Extract keywords
      const words = item.content.toLowerCase()
        .split(/\W+/)
        .filter(w => w.length > 3);

      for (const word of words) {
        wordFrequency.set(word, (wordFrequency.get(word) || 0) + 1);
      }
    }

    // AI usage stats
    const aiUsage: Record<string, number> = {};
    for (const usage of this.usageData.aiUsage) {
      aiUsage[usage.action] = (aiUsage[usage.action] || 0) + 1;
    }

    // Top keywords
    const topKeywords = Array.from(wordFrequency.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word, count]) => ({ word, count }));

    return {
      totalItems: items.length,
      totalCopies: this.usageData.copies.length,
      totalPastes: this.usageData.pastes.length,
      byType,
      byHour,
      byDayOfWeek,
      topKeywords,
      avgContentLength: items.length > 0 ? totalLength / items.length : 0,
      favoriteRatio: items.length > 0 ? favoriteCount / items.length : 0,
      aiUsage,
    };
  }

  // Smart tagging
  applySmartTags(item: ClipboardItem): string[] {
    const appliedTags: string[] = [];

    for (const tag of this.smartTags.values()) {
      if (!tag.autoApply) continue;

      if (this.matchesTagRules(item, tag.rules)) {
        appliedTags.push(tag.id);
      }
    }

    return appliedTags;
  }

  private matchesTagRules(item: ClipboardItem, rules: TagRule[]): boolean {
    return rules.every(rule => {
      switch (rule.type) {
        case 'contains':
          return new RegExp(rule.value, 'i').test(item.content);
        case 'matches':
          return new RegExp(rule.value).test(item.content);
        case 'type':
          return item.type === rule.value;
        case 'length':
          const len = item.content.length;
          return (rule.value.min === undefined || len >= rule.value.min) &&
                 (rule.value.max === undefined || len <= rule.value.max);
        default:
          return false;
      }
    });
  }

  addSmartTag(tag: SmartTag): void {
    this.smartTags.set(tag.id, tag);
  }

  getSmartTags(): SmartTag[] {
    return Array.from(this.smartTags.values());
  }

  // Duplicate/similarity detection
  findSimilar(item: ClipboardItem, items: ClipboardItem[], threshold: number = 0.7): ClipboardItem[] {
    return items.filter(other => {
      if (other.id === item.id) return false;
      const similarity = this.calculateSimilarity(item.content, other.content);
      return similarity >= threshold;
    });
  }

  findDuplicates(items: ClipboardItem[]): Map<string, string[]> {
    const duplicates = new Map<string, string[]>();
    const seen = new Map<string, string>();

    for (const item of items) {
      const normalized = item.content.trim().toLowerCase();
      const existing = seen.get(normalized);

      if (existing) {
        const group = duplicates.get(existing) || [existing];
        group.push(item.id);
        duplicates.set(existing, group);
      } else {
        seen.set(normalized, item.id);
      }
    }

    return duplicates;
  }

  private calculateSimilarity(a: string, b: string): number {
    // Jaccard similarity based on word sets
    const wordsA = new Set(a.toLowerCase().split(/\W+/).filter(w => w.length > 2));
    const wordsB = new Set(b.toLowerCase().split(/\W+/).filter(w => w.length > 2));

    if (wordsA.size === 0 && wordsB.size === 0) return 1;
    if (wordsA.size === 0 || wordsB.size === 0) return 0;

    let intersection = 0;
    for (const word of wordsA) {
      if (wordsB.has(word)) intersection++;
    }

    const union = wordsA.size + wordsB.size - intersection;
    return intersection / union;
  }

  // Build content relation graph
  buildRelationGraph(items: ClipboardItem[]): ContentRelation[] {
    const relations: ContentRelation[] = [];
    const processed = new Set<string>();

    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const key = `${items[i].id}-${items[j].id}`;
        if (processed.has(key)) continue;

        const similarity = this.calculateSimilarity(items[i].content, items[j].content);

        if (similarity >= 0.3) {
          let relationType: ContentRelation['relationType'];

          if (similarity >= 0.95) {
            relationType = 'duplicate';
          } else if (similarity >= 0.7) {
            relationType = 'similar';
          } else if (this.isContinuation(items[i], items[j])) {
            relationType = 'continuation';
          } else {
            relationType = 'related';
          }

          relations.push({
            sourceId: items[i].id,
            targetId: items[j].id,
            similarity,
            relationType,
          });

          processed.add(key);
        }
      }
    }

    this.contentRelations = relations;
    return relations;
  }

  private isContinuation(a: ClipboardItem, b: ClipboardItem): boolean {
    // Check if items were copied within short time span
    const timeDiff = Math.abs(a.timestamp - b.timestamp);
    return timeDiff < 60000; // Within 1 minute
  }

  getRelationGraph(): ContentRelation[] {
    return this.contentRelations;
  }

  // Generate insights report
  generateInsightsReport(items: ClipboardItem[]): string {
    const stats = this.generateStats(items);
    const duplicates = this.findDuplicates(items);

    let report = `# Clipboard Analytics Report\n\n`;
    report += `Generated: ${new Date().toLocaleString()}\n\n`;

    report += `## Overview\n`;
    report += `- Total items: ${stats.totalItems}\n`;
    report += `- Total copies (30 days): ${stats.totalCopies}\n`;
    report += `- Total pastes (30 days): ${stats.totalPastes}\n`;
    report += `- Favorite ratio: ${(stats.favoriteRatio * 100).toFixed(1)}%\n`;
    report += `- Average content length: ${stats.avgContentLength.toFixed(0)} characters\n\n`;

    report += `## Content Types\n`;
    for (const [type, count] of Object.entries(stats.byType)) {
      const percentage = ((count / stats.totalItems) * 100).toFixed(1);
      report += `- ${type}: ${count} (${percentage}%)\n`;
    }

    report += `\n## Peak Usage Hours\n`;
    const peakHour = stats.byHour.indexOf(Math.max(...stats.byHour));
    report += `- Most active hour: ${peakHour}:00\n`;

    report += `\n## Top Keywords\n`;
    for (const { word, count } of stats.topKeywords.slice(0, 10)) {
      report += `- "${word}": ${count} times\n`;
    }

    report += `\n## AI Usage\n`;
    for (const [action, count] of Object.entries(stats.aiUsage)) {
      report += `- ${action}: ${count} times\n`;
    }

    if (duplicates.size > 0) {
      report += `\n## Duplicate Detection\n`;
      report += `Found ${duplicates.size} duplicate groups\n`;
    }

    return report;
  }
}

export const analytics = new AnalyticsService();
