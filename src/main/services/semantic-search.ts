/**
 * 语义搜索服务
 * 支持自然语言搜索剪贴板历史
 */

import { ClipboardItem } from '../clipboard-manager';

interface SearchResult {
  item: ClipboardItem;
  score: number;
  matchType: 'exact' | 'fuzzy' | 'semantic' | 'temporal';
  highlights: string[];
}

interface TemporalQuery {
  type: 'relative' | 'absolute';
  timestamp?: number;
  range?: { start: number; end: number };
}

export class SemanticSearchService {
  private stopWords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
    'could', 'should', 'may', 'might', 'must', 'shall',
    'that', 'this', 'these', 'those', 'i', 'you', 'he', 'she', 'it',
    'we', 'they', 'what', 'which', 'who', 'whom', 'whose',
    'where', 'when', 'why', 'how', 'all', 'each', 'every',
    'both', 'few', 'more', 'most', 'other', 'some', 'such',
    'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
    'too', 'very', 'just', 'and', 'but', 'or', 'if', 'because',
    '的', '是', '在', '有', '和', '与', '了', '我', '你', '他', '她',
    '它', '们', '这', '那', '什么', '怎么', '哪', '为什么', '可以',
  ]);

  search(query: string, items: ClipboardItem[]): SearchResult[] {
    const results: SearchResult[] = [];
    const normalizedQuery = this.normalizeQuery(query);

    // Parse temporal expressions
    const temporal = this.parseTemporalQuery(query);

    // Parse content type hints
    const typeHint = this.parseTypeHint(query);

    // Extract keywords
    const keywords = this.extractKeywords(normalizedQuery);

    for (const item of items) {
      let score = 0;
      const highlights: string[] = [];
      let matchType: SearchResult['matchType'] = 'fuzzy';

      // Exact match (highest priority)
      if (item.content.toLowerCase().includes(normalizedQuery.toLowerCase())) {
        score += 100;
        matchType = 'exact';
        highlights.push(normalizedQuery);
      }

      // Keyword matching
      for (const keyword of keywords) {
        if (item.content.toLowerCase().includes(keyword.toLowerCase())) {
          score += 20;
          highlights.push(keyword);
        }
      }

      // Type matching
      if (typeHint && item.type === typeHint) {
        score += 30;
      }

      // Temporal matching
      if (temporal) {
        const temporalScore = this.scoreTemporalMatch(item.timestamp, temporal);
        if (temporalScore > 0) {
          score += temporalScore;
          matchType = 'temporal';
        }
      }

      // Fuzzy matching using Levenshtein distance
      const fuzzyScore = this.fuzzyMatch(normalizedQuery, item.content);
      score += fuzzyScore * 10;

      // Semantic similarity (simplified)
      const semanticScore = this.semanticSimilarity(keywords, item.content);
      if (semanticScore > 0.5) {
        score += semanticScore * 50;
        matchType = 'semantic';
      }

      // Recency boost
      const recencyBoost = this.recencyScore(item.timestamp);
      score += recencyBoost * 5;

      // Usage frequency boost
      score += Math.min(item.usageCount * 2, 20);

      if (score > 10) {
        results.push({ item, score, matchType, highlights });
      }
    }

    return results.sort((a, b) => b.score - a.score);
  }

  private normalizeQuery(query: string): string {
    return query
      .replace(/[^\w\s\u4e00-\u9fa5]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private extractKeywords(query: string): string[] {
    const words = query.toLowerCase().split(/\s+/);
    return words.filter(word =>
      word.length > 1 && !this.stopWords.has(word)
    );
  }

  private parseTemporalQuery(query: string): TemporalQuery | null {
    const lowerQuery = query.toLowerCase();
    const now = Date.now();

    // Relative time patterns
    const patterns: { pattern: RegExp; offset: number }[] = [
      { pattern: /just now|刚刚|刚才/, offset: 5 * 60 * 1000 },
      { pattern: /today|今天/, offset: 24 * 60 * 60 * 1000 },
      { pattern: /yesterday|昨天/, offset: 2 * 24 * 60 * 60 * 1000 },
      { pattern: /this week|这周|本周/, offset: 7 * 24 * 60 * 60 * 1000 },
      { pattern: /last week|上周/, offset: 14 * 24 * 60 * 60 * 1000 },
      { pattern: /this month|这个月|本月/, offset: 30 * 24 * 60 * 60 * 1000 },
      { pattern: /(\d+)\s*(minutes?|分钟)\s*ago/, offset: -1 },
      { pattern: /(\d+)\s*(hours?|小时)\s*ago/, offset: -2 },
      { pattern: /(\d+)\s*(days?|天)\s*ago/, offset: -3 },
    ];

    for (const { pattern, offset } of patterns) {
      const match = lowerQuery.match(pattern);
      if (match) {
        if (offset > 0) {
          return {
            type: 'relative',
            range: { start: now - offset, end: now },
          };
        } else {
          // Dynamic offset
          const num = parseInt(match[1]);
          let multiplier = 60 * 1000; // minutes
          if (offset === -2) multiplier = 60 * 60 * 1000; // hours
          if (offset === -3) multiplier = 24 * 60 * 60 * 1000; // days
          return {
            type: 'relative',
            range: { start: now - num * multiplier * 2, end: now - num * multiplier / 2 },
          };
        }
      }
    }

    return null;
  }

  private parseTypeHint(query: string): ClipboardItem['type'] | null {
    const lowerQuery = query.toLowerCase();

    if (/code|代码|程序/.test(lowerQuery)) return 'code';
    if (/link|url|网址|链接/.test(lowerQuery)) return 'link';
    if (/image|图片|图像|picture/.test(lowerQuery)) return 'image';
    if (/html/.test(lowerQuery)) return 'html';

    return null;
  }

  private scoreTemporalMatch(timestamp: number, temporal: TemporalQuery): number {
    if (temporal.range) {
      if (timestamp >= temporal.range.start && timestamp <= temporal.range.end) {
        // Closer to the target time = higher score
        const mid = (temporal.range.start + temporal.range.end) / 2;
        const distance = Math.abs(timestamp - mid);
        const maxDistance = (temporal.range.end - temporal.range.start) / 2;
        return 50 * (1 - distance / maxDistance);
      }
    }
    return 0;
  }

  private fuzzyMatch(query: string, content: string): number {
    // Simplified fuzzy matching using bigrams
    const queryBigrams = this.getBigrams(query.toLowerCase());
    const contentBigrams = this.getBigrams(content.toLowerCase().substring(0, 500));

    if (queryBigrams.size === 0) return 0;

    let matches = 0;
    for (const bigram of queryBigrams) {
      if (contentBigrams.has(bigram)) {
        matches++;
      }
    }

    return matches / queryBigrams.size;
  }

  private getBigrams(text: string): Set<string> {
    const bigrams = new Set<string>();
    for (let i = 0; i < text.length - 1; i++) {
      bigrams.add(text.substring(i, i + 2));
    }
    return bigrams;
  }

  private semanticSimilarity(keywords: string[], content: string): number {
    // Simplified semantic similarity using keyword expansion
    const synonyms: Record<string, string[]> = {
      'address': ['location', 'place', '地址', '位置'],
      'email': ['mail', 'message', '邮件', '邮箱'],
      'code': ['program', 'script', 'function', '代码', '程序'],
      'password': ['secret', 'key', 'credential', '密码', '密钥'],
      'phone': ['mobile', 'telephone', 'number', '电话', '手机'],
      'url': ['link', 'website', 'site', '链接', '网址'],
      'image': ['picture', 'photo', 'img', '图片', '照片'],
    };

    let score = 0;
    const lowerContent = content.toLowerCase();

    for (const keyword of keywords) {
      // Direct match
      if (lowerContent.includes(keyword)) {
        score += 0.3;
      }

      // Synonym match
      const relatedWords = synonyms[keyword] || [];
      for (const synonym of relatedWords) {
        if (lowerContent.includes(synonym)) {
          score += 0.2;
        }
      }
    }

    return Math.min(score, 1);
  }

  private recencyScore(timestamp: number): number {
    const age = Date.now() - timestamp;
    const hourInMs = 60 * 60 * 1000;

    if (age < hourInMs) return 10;
    if (age < 24 * hourInMs) return 8;
    if (age < 7 * 24 * hourInMs) return 5;
    if (age < 30 * 24 * hourInMs) return 2;

    return 0;
  }

  // Natural language query examples
  getSuggestions(): string[] {
    return [
      'code I copied yesterday',
      'that email address',
      'links from today',
      'password I saved',
      '昨天复制的代码',
      '刚才的网址',
      '那个邮箱地址',
    ];
  }
}

export const semanticSearch = new SemanticSearchService();
