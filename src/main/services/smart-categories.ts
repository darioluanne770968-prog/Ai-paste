/**
 * Smart Categories Service
 * AI-powered automatic content categorization
 */

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  patterns?: string[];
  keywords?: string[];
  isBuiltIn: boolean;
}

export const BUILT_IN_CATEGORIES: Category[] = [
  { id: 'code', name: 'Code', icon: '💻', color: '#3B82F6', patterns: ['^(function|class|const|let|var|import|export|def|public|private)'], keywords: ['function', 'return', 'if', 'else', 'for', 'while'], isBuiltIn: true },
  { id: 'link', name: 'Links', icon: '🔗', color: '#10B981', patterns: ['^https?://'], keywords: ['http', 'www', '.com', '.org'], isBuiltIn: true },
  { id: 'email', name: 'Email', icon: '📧', color: '#F59E0B', patterns: ['[\\w.-]+@[\\w.-]+\\.\\w+'], keywords: ['@', 'subject:', 'from:', 'to:'], isBuiltIn: true },
  { id: 'json', name: 'JSON', icon: '📋', color: '#8B5CF6', patterns: ['^\\s*[\\{\\[]'], keywords: ['":', '{}', '[]'], isBuiltIn: true },
  { id: 'markdown', name: 'Markdown', icon: '📝', color: '#EC4899', patterns: ['^#{1,6}\\s', '^\\*\\*', '^- \\['], keywords: ['##', '**', '```', '- ['], isBuiltIn: true },
  { id: 'phone', name: 'Phone', icon: '📞', color: '#06B6D4', patterns: ['[\\d\\s\\-\\+\\(\\)]{10,}'], keywords: ['+86', '+1', 'tel:'], isBuiltIn: true },
  { id: 'address', name: 'Address', icon: '📍', color: '#EF4444', patterns: [], keywords: ['street', 'avenue', 'road', 'city', 'state', 'zip', '省', '市', '区', '路', '号'], isBuiltIn: true },
  { id: 'credential', name: 'Credentials', icon: '🔐', color: '#DC2626', patterns: ['(password|api[_-]?key|secret|token)\\s*[:=]'], keywords: ['password', 'api_key', 'secret', 'token', 'bearer'], isBuiltIn: true },
  { id: 'command', name: 'Command', icon: '⌨️', color: '#6366F1', patterns: ['^(npm|yarn|git|docker|kubectl|pip|brew)\\s'], keywords: ['npm ', 'git ', 'docker ', 'sudo '], isBuiltIn: true },
  { id: 'sql', name: 'SQL', icon: '🗄️', color: '#0EA5E9', patterns: ['^(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)\\s', 'i'], keywords: ['SELECT', 'FROM', 'WHERE', 'JOIN', 'INSERT INTO'], isBuiltIn: true },
];

export class SmartCategoryService {
  private categories: Map<string, Category> = new Map();

  constructor() {
    // Load built-in categories
    BUILT_IN_CATEGORIES.forEach(cat => this.categories.set(cat.id, cat));
  }

  addCategory(category: Category): void {
    this.categories.set(category.id, category);
  }

  removeCategory(id: string): boolean {
    const cat = this.categories.get(id);
    if (cat?.isBuiltIn) return false; // Can't remove built-in
    return this.categories.delete(id);
  }

  getCategory(id: string): Category | undefined {
    return this.categories.get(id);
  }

  getAllCategories(): Category[] {
    return Array.from(this.categories.values());
  }

  /**
   * Categorize content based on patterns and keywords
   */
  categorize(content: string): string[] {
    const matchedCategories: string[] = [];
    const contentLower = content.toLowerCase();

    for (const category of this.categories.values()) {
      let matched = false;

      // Check patterns
      if (category.patterns && category.patterns.length > 0) {
        for (const pattern of category.patterns) {
          try {
            const regex = new RegExp(pattern, 'im');
            if (regex.test(content)) {
              matched = true;
              break;
            }
          } catch {
            // Invalid regex, skip
          }
        }
      }

      // Check keywords if no pattern matched
      if (!matched && category.keywords && category.keywords.length > 0) {
        const keywordMatches = category.keywords.filter(kw =>
          contentLower.includes(kw.toLowerCase())
        );
        if (keywordMatches.length >= 2 ||
            (keywordMatches.length === 1 && content.length < 100)) {
          matched = true;
        }
      }

      if (matched) {
        matchedCategories.push(category.id);
      }
    }

    // Default to 'text' if no categories matched
    if (matchedCategories.length === 0) {
      matchedCategories.push('text');
    }

    return matchedCategories;
  }

  /**
   * Get suggested category with confidence score
   */
  suggestCategory(content: string): { category: string; confidence: number }[] {
    const suggestions: { category: string; confidence: number }[] = [];
    const contentLower = content.toLowerCase();

    for (const category of this.categories.values()) {
      let score = 0;

      // Pattern matching gives higher confidence
      if (category.patterns && category.patterns.length > 0) {
        for (const pattern of category.patterns) {
          try {
            const regex = new RegExp(pattern, 'im');
            if (regex.test(content)) {
              score += 0.7;
              break;
            }
          } catch {
            // Invalid regex, skip
          }
        }
      }

      // Keyword matching
      if (category.keywords && category.keywords.length > 0) {
        const matchCount = category.keywords.filter(kw =>
          contentLower.includes(kw.toLowerCase())
        ).length;
        score += (matchCount / category.keywords.length) * 0.3;
      }

      if (score > 0) {
        suggestions.push({ category: category.id, confidence: Math.min(score, 1) });
      }
    }

    return suggestions.sort((a, b) => b.confidence - a.confidence);
  }

  /**
   * Detect language of content
   */
  detectLanguage(content: string): { language: string; confidence: number } {
    const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length;
    const japaneseChars = (content.match(/[\u3040-\u309f\u30a0-\u30ff]/g) || []).length;
    const koreanChars = (content.match(/[\uac00-\ud7af]/g) || []).length;
    const englishChars = (content.match(/[a-zA-Z]/g) || []).length;
    const total = content.length;

    if (total === 0) return { language: 'unknown', confidence: 0 };

    const chineseRatio = chineseChars / total;
    const japaneseRatio = japaneseChars / total;
    const koreanRatio = koreanChars / total;
    const englishRatio = englishChars / total;

    if (chineseRatio > 0.3) return { language: 'zh', confidence: chineseRatio };
    if (japaneseRatio > 0.2) return { language: 'ja', confidence: japaneseRatio };
    if (koreanRatio > 0.2) return { language: 'ko', confidence: koreanRatio };
    if (englishRatio > 0.5) return { language: 'en', confidence: englishRatio };

    return { language: 'en', confidence: 0.5 };
  }
}

export const smartCategories = new SmartCategoryService();
