/**
 * 剪贴板管道 (Pipeline) 服务
 * 支持链式处理：复制→翻译→润色→复制回剪贴板
 */

export interface PipelineStep {
  id: string;
  type: PipelineStepType;
  config: Record<string, any>;
  enabled: boolean;
}

export type PipelineStepType =
  | 'translate'
  | 'rewrite'
  | 'summarize'
  | 'format'
  | 'replace'
  | 'trim'
  | 'case'
  | 'prefix'
  | 'suffix'
  | 'extract'
  | 'filter'
  | 'custom';

export interface Pipeline {
  id: string;
  name: string;
  description?: string;
  steps: PipelineStep[];
  trigger?: PipelineTrigger;
  isActive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface PipelineTrigger {
  type: 'manual' | 'auto' | 'hotkey' | 'app' | 'content';
  conditions?: TriggerCondition[];
  hotkey?: string;
  apps?: string[];
}

export interface TriggerCondition {
  field: 'content' | 'type' | 'length' | 'app';
  operator: 'contains' | 'startsWith' | 'endsWith' | 'matches' | 'equals' | 'gt' | 'lt';
  value: string | number;
}

export interface PipelineContext {
  input: string;
  output: string;
  metadata: Record<string, any>;
  history: { step: string; input: string; output: string }[];
}

export class PipelineService {
  private pipelines: Map<string, Pipeline> = new Map();
  private aiProcessor: (text: string, action: string, config: any) => Promise<string>;

  constructor(aiProcessor: (text: string, action: string, config: any) => Promise<string>) {
    this.aiProcessor = aiProcessor;
    this.initBuiltInPipelines();
  }

  private initBuiltInPipelines() {
    // 翻译并润色
    this.addPipeline({
      id: 'translate-polish',
      name: 'Translate & Polish',
      description: 'Translate to target language and polish the result',
      steps: [
        { id: '1', type: 'translate', config: { targetLang: 'en' }, enabled: true },
        { id: '2', type: 'rewrite', config: { style: 'formal' }, enabled: true },
      ],
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // 代码清理
    this.addPipeline({
      id: 'code-cleanup',
      name: 'Code Cleanup',
      description: 'Format and optimize code',
      steps: [
        { id: '1', type: 'trim', config: {}, enabled: true },
        { id: '2', type: 'format', config: { type: 'code' }, enabled: true },
      ],
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // 文章摘要
    this.addPipeline({
      id: 'article-digest',
      name: 'Article Digest',
      description: 'Extract and format key points',
      steps: [
        { id: '1', type: 'summarize', config: { format: 'bullets' }, enabled: true },
        { id: '2', type: 'format', config: { type: 'markdown' }, enabled: true },
      ],
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // 敏感信息清理
    this.addPipeline({
      id: 'sanitize',
      name: 'Sanitize Content',
      description: 'Remove sensitive information',
      steps: [
        { id: '1', type: 'replace', config: { patterns: [
          { pattern: /\b[\w.-]+@[\w.-]+\.\w+\b/g, replacement: '[EMAIL]' },
          { pattern: /\b\d{3}[-.]?\d{4}[-.]?\d{4}\b/g, replacement: '[PHONE]' },
          { pattern: /\b\d{17}[\dXx]\b/g, replacement: '[ID]' },
        ]}, enabled: true },
      ],
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  addPipeline(pipeline: Pipeline): void {
    this.pipelines.set(pipeline.id, pipeline);
  }

  getPipeline(id: string): Pipeline | undefined {
    return this.pipelines.get(id);
  }

  getAllPipelines(): Pipeline[] {
    return Array.from(this.pipelines.values());
  }

  deletePipeline(id: string): boolean {
    return this.pipelines.delete(id);
  }

  async execute(pipelineId: string, input: string): Promise<PipelineContext> {
    const pipeline = this.pipelines.get(pipelineId);
    if (!pipeline) {
      throw new Error(`Pipeline not found: ${pipelineId}`);
    }

    return this.runPipeline(pipeline, input);
  }

  async runPipeline(pipeline: Pipeline, input: string): Promise<PipelineContext> {
    const context: PipelineContext = {
      input,
      output: input,
      metadata: {},
      history: [],
    };

    for (const step of pipeline.steps) {
      if (!step.enabled) continue;

      const stepInput = context.output;
      try {
        context.output = await this.executeStep(step, context.output, context);
        context.history.push({
          step: step.id,
          input: stepInput,
          output: context.output,
        });
      } catch (error) {
        context.metadata.error = `Step ${step.id} failed: ${error}`;
        break;
      }
    }

    return context;
  }

  private async executeStep(
    step: PipelineStep,
    input: string,
    context: PipelineContext
  ): Promise<string> {
    switch (step.type) {
      case 'translate':
        return this.aiProcessor(input, 'translate', step.config);

      case 'rewrite':
        return this.aiProcessor(input, 'rewrite', step.config);

      case 'summarize':
        return this.aiProcessor(input, 'summarize', step.config);

      case 'format':
        return this.aiProcessor(input, 'format', step.config);

      case 'trim':
        return input.trim();

      case 'case':
        return this.transformCase(input, step.config.caseType || 'lower');

      case 'replace':
        return this.replacePatterns(input, step.config.patterns || []);

      case 'prefix':
        return (step.config.text || '') + input;

      case 'suffix':
        return input + (step.config.text || '');

      case 'extract':
        return this.extractPattern(input, step.config.pattern);

      case 'filter':
        return this.filterLines(input, step.config);

      case 'custom':
        // Custom JavaScript transformation
        if (step.config.transform) {
          const fn = new Function('input', 'context', step.config.transform);
          return fn(input, context);
        }
        return input;

      default:
        return input;
    }
  }

  private transformCase(input: string, caseType: string): string {
    switch (caseType) {
      case 'upper': return input.toUpperCase();
      case 'lower': return input.toLowerCase();
      case 'title': return input.replace(/\b\w/g, c => c.toUpperCase());
      case 'sentence': return input.charAt(0).toUpperCase() + input.slice(1).toLowerCase();
      case 'camel': return input.replace(/[-_\s]+(.)?/g, (_, c) => c ? c.toUpperCase() : '');
      case 'snake': return input.replace(/([A-Z])/g, '_$1').toLowerCase().replace(/^_/, '');
      case 'kebab': return input.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, '');
      default: return input;
    }
  }

  private replacePatterns(input: string, patterns: { pattern: RegExp | string; replacement: string }[]): string {
    let result = input;
    for (const { pattern, replacement } of patterns) {
      const regex = typeof pattern === 'string' ? new RegExp(pattern, 'g') : pattern;
      result = result.replace(regex, replacement);
    }
    return result;
  }

  private extractPattern(input: string, pattern: string): string {
    const regex = new RegExp(pattern, 'g');
    const matches = input.match(regex);
    return matches ? matches.join('\n') : '';
  }

  private filterLines(input: string, config: { include?: string; exclude?: string }): string {
    let lines = input.split('\n');

    if (config.include) {
      const includeRegex = new RegExp(config.include);
      lines = lines.filter(line => includeRegex.test(line));
    }

    if (config.exclude) {
      const excludeRegex = new RegExp(config.exclude);
      lines = lines.filter(line => !excludeRegex.test(line));
    }

    return lines.join('\n');
  }

  // Check if a pipeline should be triggered
  shouldTrigger(pipeline: Pipeline, content: string, appName?: string): boolean {
    if (!pipeline.trigger || !pipeline.isActive) return false;

    if (pipeline.trigger.type === 'manual') return false;

    if (pipeline.trigger.type === 'app' && pipeline.trigger.apps) {
      if (!appName || !pipeline.trigger.apps.includes(appName)) return false;
    }

    if (pipeline.trigger.conditions) {
      for (const condition of pipeline.trigger.conditions) {
        if (!this.checkCondition(condition, content, appName)) {
          return false;
        }
      }
    }

    return true;
  }

  private checkCondition(condition: TriggerCondition, content: string, appName?: string): boolean {
    let value: string | number;

    switch (condition.field) {
      case 'content':
        value = content;
        break;
      case 'type':
        value = this.detectContentType(content);
        break;
      case 'length':
        value = content.length;
        break;
      case 'app':
        value = appName || '';
        break;
      default:
        return false;
    }

    switch (condition.operator) {
      case 'contains':
        return String(value).includes(String(condition.value));
      case 'startsWith':
        return String(value).startsWith(String(condition.value));
      case 'endsWith':
        return String(value).endsWith(String(condition.value));
      case 'matches':
        return new RegExp(String(condition.value)).test(String(value));
      case 'equals':
        return value === condition.value;
      case 'gt':
        return Number(value) > Number(condition.value);
      case 'lt':
        return Number(value) < Number(condition.value);
      default:
        return false;
    }
  }

  private detectContentType(content: string): string {
    if (/^https?:\/\//.test(content)) return 'url';
    if (/^[\w.-]+@[\w.-]+\.\w+$/.test(content)) return 'email';
    if (/^[\d\s\-\+\(\)]{10,}$/.test(content)) return 'phone';
    if (/^(function|const|let|var|class|import)/.test(content)) return 'code';
    if (/^\s*[\{\[]/.test(content)) return 'json';
    return 'text';
  }

  // Create a quick pipeline from a simple description
  async createFromDescription(description: string): Promise<Pipeline> {
    // This would use AI to parse the description and create a pipeline
    // Simplified implementation
    const steps: PipelineStep[] = [];

    if (/translat/i.test(description)) {
      const lang = description.match(/to\s+(\w+)/i)?.[1] || 'en';
      steps.push({ id: '1', type: 'translate', config: { targetLang: lang }, enabled: true });
    }

    if (/polish|rewrite|improve/i.test(description)) {
      steps.push({ id: '2', type: 'rewrite', config: { style: 'formal' }, enabled: true });
    }

    if (/summar/i.test(description)) {
      steps.push({ id: '3', type: 'summarize', config: {}, enabled: true });
    }

    if (/format/i.test(description)) {
      steps.push({ id: '4', type: 'format', config: {}, enabled: true });
    }

    return {
      id: `custom-${Date.now()}`,
      name: description.substring(0, 50),
      description,
      steps,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }
}
