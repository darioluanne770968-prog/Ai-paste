/**
 * 智能意图识别服务
 * 自动识别复制内容的意图并推荐操作
 */

export interface Intent {
  type: IntentType;
  confidence: number;
  suggestedActions: SuggestedAction[];
  metadata?: Record<string, any>;
}

export type IntentType =
  | 'translation'
  | 'email'
  | 'search'
  | 'code'
  | 'contact'
  | 'address'
  | 'url'
  | 'phone'
  | 'date'
  | 'price'
  | 'credential'
  | 'json'
  | 'markdown'
  | 'general';

export interface SuggestedAction {
  id: string;
  label: string;
  icon: string;
  priority: number;
  handler: string;
}

export class IntentRecognitionService {
  private patterns: Map<IntentType, RegExp[]> = new Map();

  constructor() {
    this.initPatterns();
  }

  private initPatterns() {
    // Email patterns
    this.patterns.set('email', [
      /^[\w.-]+@[\w.-]+\.\w+$/i,
      /mailto:/i,
      /^(dear|hi|hello|regards|sincerely)/im,
      /^(subject|from|to|cc|bcc):/im,
    ]);

    // URL patterns
    this.patterns.set('url', [
      /^https?:\/\//i,
      /^www\./i,
      /\.(com|org|net|io|dev|app|co)\b/i,
    ]);

    // Phone patterns
    this.patterns.set('phone', [
      /^[\d\s\-\+\(\)]{10,}$/,
      /^\+?\d{1,3}[\s-]?\d{3,4}[\s-]?\d{4}$/,
      /^1[3-9]\d{9}$/, // Chinese mobile
    ]);

    // Code patterns
    this.patterns.set('code', [
      /^(function|const|let|var|class|import|export|def|public|private|async|await)\s/m,
      /[{}\[\]();].*[{}\[\]();]/,
      /^\s*(if|for|while|switch|try|catch|return)\s*[\(\{]/m,
      /=>|->|\$\{|`.*`/,
      /^(package|using|include|require)\s/m,
    ]);

    // JSON patterns
    this.patterns.set('json', [
      /^\s*[\{\[]/,
      /"[\w]+"\s*:/,
    ]);

    // Markdown patterns
    this.patterns.set('markdown', [
      /^#{1,6}\s/m,
      /\*\*.*\*\*/,
      /\[.*\]\(.*\)/,
      /^[-*]\s/m,
      /```[\s\S]*```/,
    ]);

    // Contact/Address patterns
    this.patterns.set('address', [
      /\b\d{5,6}\b.*?(street|road|ave|blvd|dr|lane|way|省|市|区|县|路|街|号)/i,
      /(省|市|区|县|镇|村|路|街|号|栋|单元|室)/,
    ]);

    this.patterns.set('contact', [
      /^[\u4e00-\u9fa5]{2,4}$/,  // Chinese name
      /^[A-Z][a-z]+\s[A-Z][a-z]+$/,  // English name
    ]);

    // Date patterns
    this.patterns.set('date', [
      /\d{4}[-\/]\d{1,2}[-\/]\d{1,2}/,
      /\d{1,2}[-\/]\d{1,2}[-\/]\d{4}/,
      /(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
      /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i,
    ]);

    // Price patterns
    this.patterns.set('price', [
      /[$¥€£]\s*[\d,]+\.?\d*/,
      /[\d,]+\.?\d*\s*(元|美元|欧元|英镑|USD|CNY|EUR)/,
    ]);

    // Credential patterns (sensitive)
    this.patterns.set('credential', [
      /password\s*[:=]/i,
      /api[_-]?key\s*[:=]/i,
      /secret\s*[:=]/i,
      /token\s*[:=]/i,
      /-----BEGIN.*KEY-----/,
      /^sk-[a-zA-Z0-9]+$/,
      /^ghp_[a-zA-Z0-9]+$/,
    ]);

    // Translation detection (mixed language)
    this.patterns.set('translation', [
      /[\u4e00-\u9fa5].*[a-zA-Z]|[a-zA-Z].*[\u4e00-\u9fa5]/,
      /[\u3040-\u309f\u30a0-\u30ff]/,  // Japanese
      /[\uac00-\ud7af]/,  // Korean
    ]);
  }

  recognize(content: string): Intent {
    const intents: { type: IntentType; score: number }[] = [];

    // Check each pattern
    for (const [type, patterns] of this.patterns) {
      let matchCount = 0;
      for (const pattern of patterns) {
        if (pattern.test(content)) {
          matchCount++;
        }
      }
      if (matchCount > 0) {
        intents.push({
          type,
          score: matchCount / patterns.length,
        });
      }
    }

    // Sort by score
    intents.sort((a, b) => b.score - a.score);

    const primaryIntent = intents[0] || { type: 'general' as IntentType, score: 0.5 };

    return {
      type: primaryIntent.type,
      confidence: primaryIntent.score,
      suggestedActions: this.getSuggestedActions(primaryIntent.type, content),
      metadata: this.extractMetadata(primaryIntent.type, content),
    };
  }

  private getSuggestedActions(type: IntentType, content: string): SuggestedAction[] {
    const actions: SuggestedAction[] = [];

    // Common actions
    actions.push({
      id: 'copy',
      label: 'Copy',
      icon: 'copy',
      priority: 100,
      handler: 'copy',
    });

    // Type-specific actions
    switch (type) {
      case 'translation':
        actions.push(
          { id: 'translate-en', label: 'Translate to English', icon: 'languages', priority: 90, handler: 'translate:en' },
          { id: 'translate-zh', label: 'Translate to Chinese', icon: 'languages', priority: 89, handler: 'translate:zh' },
        );
        break;

      case 'email':
        actions.push(
          { id: 'compose-email', label: 'Compose Email', icon: 'mail', priority: 90, handler: 'email:compose' },
          { id: 'polish', label: 'Polish Text', icon: 'wand', priority: 85, handler: 'rewrite:formal' },
        );
        break;

      case 'url':
        actions.push(
          { id: 'open-url', label: 'Open URL', icon: 'external-link', priority: 90, handler: 'url:open' },
          { id: 'preview', label: 'Preview', icon: 'eye', priority: 85, handler: 'url:preview' },
        );
        break;

      case 'code':
        actions.push(
          { id: 'explain', label: 'Explain Code', icon: 'code', priority: 90, handler: 'code:explain' },
          { id: 'optimize', label: 'Optimize', icon: 'zap', priority: 85, handler: 'code:optimize' },
          { id: 'format', label: 'Format', icon: 'align-left', priority: 80, handler: 'code:format' },
        );
        break;

      case 'json':
        actions.push(
          { id: 'format-json', label: 'Format JSON', icon: 'braces', priority: 90, handler: 'json:format' },
          { id: 'validate', label: 'Validate', icon: 'check', priority: 85, handler: 'json:validate' },
        );
        break;

      case 'phone':
        actions.push(
          { id: 'call', label: 'Call', icon: 'phone', priority: 90, handler: 'phone:call' },
          { id: 'save-contact', label: 'Save Contact', icon: 'user-plus', priority: 85, handler: 'contact:save' },
        );
        break;

      case 'credential':
        actions.push(
          { id: 'mask', label: 'Mask Content', icon: 'eye-off', priority: 95, handler: 'security:mask' },
          { id: 'delete', label: 'Delete Now', icon: 'trash', priority: 90, handler: 'delete' },
        );
        break;

      case 'address':
        actions.push(
          { id: 'map', label: 'Open in Maps', icon: 'map', priority: 90, handler: 'map:open' },
        );
        break;

      default:
        actions.push(
          { id: 'summarize', label: 'Summarize', icon: 'file-text', priority: 80, handler: 'summarize' },
          { id: 'rewrite', label: 'Rewrite', icon: 'edit', priority: 75, handler: 'rewrite' },
        );
    }

    return actions.sort((a, b) => b.priority - a.priority);
  }

  private extractMetadata(type: IntentType, content: string): Record<string, any> {
    const metadata: Record<string, any> = {};

    switch (type) {
      case 'email':
        const emailMatch = content.match(/[\w.-]+@[\w.-]+\.\w+/);
        if (emailMatch) {
          metadata.email = emailMatch[0];
        }
        break;

      case 'url':
        try {
          const url = new URL(content.startsWith('http') ? content : `https://${content}`);
          metadata.url = url.href;
          metadata.domain = url.hostname;
        } catch {}
        break;

      case 'phone':
        metadata.phone = content.replace(/[^\d+]/g, '');
        break;

      case 'price':
        const priceMatch = content.match(/[\d,]+\.?\d*/);
        if (priceMatch) {
          metadata.amount = parseFloat(priceMatch[0].replace(/,/g, ''));
        }
        break;
    }

    return metadata;
  }

  // 检测是否需要翻译
  detectLanguage(text: string): { language: string; needsTranslation: boolean } {
    const chineseRatio = (text.match(/[\u4e00-\u9fa5]/g) || []).length / text.length;
    const japaneseRatio = (text.match(/[\u3040-\u309f\u30a0-\u30ff]/g) || []).length / text.length;
    const koreanRatio = (text.match(/[\uac00-\ud7af]/g) || []).length / text.length;
    const englishRatio = (text.match(/[a-zA-Z]/g) || []).length / text.length;

    if (chineseRatio > 0.3) return { language: 'zh', needsTranslation: englishRatio > 0.1 };
    if (japaneseRatio > 0.2) return { language: 'ja', needsTranslation: true };
    if (koreanRatio > 0.2) return { language: 'ko', needsTranslation: true };
    if (englishRatio > 0.5) return { language: 'en', needsTranslation: chineseRatio > 0.05 };

    return { language: 'unknown', needsTranslation: false };
  }
}

export const intentService = new IntentRecognitionService();
