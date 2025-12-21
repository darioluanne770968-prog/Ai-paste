/**
 * 自动化规则引擎
 * 设置规则：复制邮箱→自动添加到联系人，复制代码→自动格式化
 */

export interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  conditions: RuleCondition[];
  actions: RuleAction[];
  priority: number;
  createdAt: number;
  lastTriggered?: number;
  triggerCount: number;
}

export interface RuleCondition {
  type: ConditionType;
  operator: ConditionOperator;
  value: any;
  caseSensitive?: boolean;
}

export type ConditionType =
  | 'content'
  | 'contentType'
  | 'contentLength'
  | 'sourceApp'
  | 'timeOfDay'
  | 'dayOfWeek'
  | 'language'
  | 'containsSensitive';

export type ConditionOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'matches'
  | 'greaterThan'
  | 'lessThan'
  | 'between'
  | 'in'
  | 'notIn';

export interface RuleAction {
  type: ActionType;
  config: Record<string, any>;
  delay?: number;
  condition?: string;
}

export type ActionType =
  | 'translate'
  | 'rewrite'
  | 'format'
  | 'addTag'
  | 'addToFavorites'
  | 'copyToClipboard'
  | 'notify'
  | 'runPipeline'
  | 'saveToFile'
  | 'sendWebhook'
  | 'openUrl'
  | 'delete'
  | 'mask'
  | 'executeScript';

export interface RuleContext {
  content: string;
  type: string;
  sourceApp?: string;
  timestamp: number;
  metadata: Record<string, any>;
}

export interface RuleResult {
  rule: AutomationRule;
  success: boolean;
  actionsExecuted: string[];
  output?: string;
  error?: string;
}

export class AutomationRuleEngine {
  private rules: Map<string, AutomationRule> = new Map();
  private actionHandlers: Map<ActionType, (config: any, context: RuleContext) => Promise<any>> = new Map();

  constructor() {
    this.initBuiltInRules();
    this.registerDefaultHandlers();
  }

  private initBuiltInRules() {
    // Auto-format JSON
    this.addRule({
      id: 'auto-format-json',
      name: 'Auto Format JSON',
      description: 'Automatically format JSON content',
      enabled: true,
      conditions: [
        { type: 'content', operator: 'matches', value: '^\\s*[\\{\\[]' },
        { type: 'contentType', operator: 'equals', value: 'json' },
      ],
      actions: [
        { type: 'format', config: { format: 'json' } },
      ],
      priority: 50,
      createdAt: Date.now(),
      triggerCount: 0,
    });

    // Mask sensitive content
    this.addRule({
      id: 'mask-sensitive',
      name: 'Mask Sensitive Data',
      description: 'Automatically mask passwords and API keys',
      enabled: true,
      conditions: [
        { type: 'containsSensitive', operator: 'equals', value: true },
      ],
      actions: [
        { type: 'notify', config: { message: 'Sensitive content detected', type: 'warning' } },
        { type: 'mask', config: { patterns: ['password', 'api_key', 'secret'] } },
      ],
      priority: 100,
      createdAt: Date.now(),
      triggerCount: 0,
    });

    // Auto-favorite code snippets
    this.addRule({
      id: 'favorite-code',
      name: 'Auto Favorite Code',
      description: 'Automatically favorite code snippets with functions',
      enabled: false,
      conditions: [
        { type: 'contentType', operator: 'equals', value: 'code' },
        { type: 'content', operator: 'matches', value: '(function|class|def)\\s+\\w+' },
      ],
      actions: [
        { type: 'addToFavorites', config: {} },
        { type: 'addTag', config: { tag: 'code-snippet' } },
      ],
      priority: 30,
      createdAt: Date.now(),
      triggerCount: 0,
    });

    // Translate foreign language
    this.addRule({
      id: 'auto-translate',
      name: 'Auto Translate',
      description: 'Automatically translate non-English text',
      enabled: false,
      conditions: [
        { type: 'language', operator: 'notEquals', value: 'en' },
        { type: 'contentLength', operator: 'greaterThan', value: 10 },
      ],
      actions: [
        { type: 'translate', config: { targetLang: 'en' } },
        { type: 'notify', config: { message: 'Content translated', type: 'info' } },
      ],
      priority: 40,
      createdAt: Date.now(),
      triggerCount: 0,
    });
  }

  private registerDefaultHandlers() {
    this.actionHandlers.set('notify', async (config, ctx) => {
      // Will be handled by renderer
      return { type: 'notification', ...config };
    });

    this.actionHandlers.set('addTag', async (config, ctx) => {
      return { type: 'tag', tag: config.tag };
    });

    this.actionHandlers.set('addToFavorites', async (config, ctx) => {
      return { type: 'favorite' };
    });

    this.actionHandlers.set('mask', async (config, ctx) => {
      let content = ctx.content;
      const patterns = config.patterns || [];

      for (const pattern of patterns) {
        const regex = new RegExp(`(${pattern}\\s*[:=]\\s*)([^\\s]+)`, 'gi');
        content = content.replace(regex, '$1****');
      }

      return { type: 'mask', content };
    });

    this.actionHandlers.set('format', async (config, ctx) => {
      if (config.format === 'json') {
        try {
          const parsed = JSON.parse(ctx.content);
          return { type: 'format', content: JSON.stringify(parsed, null, 2) };
        } catch {
          return { type: 'format', content: ctx.content };
        }
      }
      return { type: 'format', content: ctx.content };
    });

    this.actionHandlers.set('saveToFile', async (config, ctx) => {
      return { type: 'save', path: config.path, content: ctx.content };
    });

    this.actionHandlers.set('sendWebhook', async (config, ctx) => {
      try {
        const response = await fetch(config.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: ctx.content,
            type: ctx.type,
            timestamp: ctx.timestamp,
            ...config.extraData,
          }),
        });
        return { type: 'webhook', success: response.ok };
      } catch (error) {
        return { type: 'webhook', success: false, error: String(error) };
      }
    });

    this.actionHandlers.set('executeScript', async (config, ctx) => {
      try {
        const fn = new Function('content', 'context', config.script);
        const result = await fn(ctx.content, ctx);
        return { type: 'script', result };
      } catch (error) {
        return { type: 'script', error: String(error) };
      }
    });
  }

  addRule(rule: AutomationRule): void {
    this.rules.set(rule.id, rule);
  }

  getRule(id: string): AutomationRule | undefined {
    return this.rules.get(id);
  }

  getAllRules(): AutomationRule[] {
    return Array.from(this.rules.values()).sort((a, b) => b.priority - a.priority);
  }

  updateRule(id: string, updates: Partial<AutomationRule>): boolean {
    const rule = this.rules.get(id);
    if (!rule) return false;

    this.rules.set(id, { ...rule, ...updates });
    return true;
  }

  deleteRule(id: string): boolean {
    return this.rules.delete(id);
  }

  async evaluate(context: RuleContext): Promise<RuleResult[]> {
    const results: RuleResult[] = [];
    const sortedRules = this.getAllRules().filter(r => r.enabled);

    for (const rule of sortedRules) {
      if (this.matchesConditions(rule.conditions, context)) {
        const result = await this.executeActions(rule, context);
        results.push(result);

        // Update rule stats
        rule.lastTriggered = Date.now();
        rule.triggerCount++;
      }
    }

    return results;
  }

  private matchesConditions(conditions: RuleCondition[], context: RuleContext): boolean {
    return conditions.every(condition => this.matchCondition(condition, context));
  }

  private matchCondition(condition: RuleCondition, context: RuleContext): boolean {
    let value: any;

    switch (condition.type) {
      case 'content':
        value = condition.caseSensitive ? context.content : context.content.toLowerCase();
        break;
      case 'contentType':
        value = context.type;
        break;
      case 'contentLength':
        value = context.content.length;
        break;
      case 'sourceApp':
        value = context.sourceApp || '';
        break;
      case 'timeOfDay':
        value = new Date(context.timestamp).getHours();
        break;
      case 'dayOfWeek':
        value = new Date(context.timestamp).getDay();
        break;
      case 'language':
        value = this.detectLanguage(context.content);
        break;
      case 'containsSensitive':
        value = this.containsSensitiveData(context.content);
        break;
      default:
        return false;
    }

    const compareValue = condition.caseSensitive
      ? condition.value
      : typeof condition.value === 'string'
        ? condition.value.toLowerCase()
        : condition.value;

    switch (condition.operator) {
      case 'equals':
        return value === compareValue;
      case 'notEquals':
        return value !== compareValue;
      case 'contains':
        return String(value).includes(String(compareValue));
      case 'notContains':
        return !String(value).includes(String(compareValue));
      case 'startsWith':
        return String(value).startsWith(String(compareValue));
      case 'endsWith':
        return String(value).endsWith(String(compareValue));
      case 'matches':
        return new RegExp(String(compareValue), condition.caseSensitive ? '' : 'i').test(String(value));
      case 'greaterThan':
        return Number(value) > Number(compareValue);
      case 'lessThan':
        return Number(value) < Number(compareValue);
      case 'between':
        const [min, max] = compareValue as [number, number];
        return Number(value) >= min && Number(value) <= max;
      case 'in':
        return (compareValue as any[]).includes(value);
      case 'notIn':
        return !(compareValue as any[]).includes(value);
      default:
        return false;
    }
  }

  private async executeActions(rule: AutomationRule, context: RuleContext): Promise<RuleResult> {
    const result: RuleResult = {
      rule,
      success: true,
      actionsExecuted: [],
    };

    let currentContent = context.content;

    for (const action of rule.actions) {
      try {
        if (action.delay) {
          await new Promise(resolve => setTimeout(resolve, action.delay));
        }

        const handler = this.actionHandlers.get(action.type);
        if (handler) {
          const actionResult = await handler(action.config, { ...context, content: currentContent });
          result.actionsExecuted.push(action.type);

          if (actionResult?.content) {
            currentContent = actionResult.content;
          }
        }
      } catch (error) {
        result.success = false;
        result.error = `Action ${action.type} failed: ${error}`;
        break;
      }
    }

    result.output = currentContent;
    return result;
  }

  private detectLanguage(text: string): string {
    const chineseRatio = (text.match(/[\u4e00-\u9fa5]/g) || []).length / text.length;
    const japaneseRatio = (text.match(/[\u3040-\u309f\u30a0-\u30ff]/g) || []).length / text.length;
    const koreanRatio = (text.match(/[\uac00-\ud7af]/g) || []).length / text.length;

    if (chineseRatio > 0.3) return 'zh';
    if (japaneseRatio > 0.2) return 'ja';
    if (koreanRatio > 0.2) return 'ko';
    return 'en';
  }

  private containsSensitiveData(content: string): boolean {
    const sensitivePatterns = [
      /password\s*[:=]/i,
      /api[_-]?key\s*[:=]/i,
      /secret\s*[:=]/i,
      /token\s*[:=]/i,
      /-----BEGIN.*KEY-----/,
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/,
      /\b\d{3}[-.]?\d{4}[-.]?\d{4}\b/,
    ];

    return sensitivePatterns.some(pattern => pattern.test(content));
  }

  registerActionHandler(type: ActionType, handler: (config: any, context: RuleContext) => Promise<any>): void {
    this.actionHandlers.set(type, handler);
  }
}

export const automationEngine = new AutomationRuleEngine();
