import Store from 'electron-store';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';

type AIProvider = 'openai' | 'anthropic';

export class AIService {
  private store: Store;
  private openai: OpenAI | null = null;
  private anthropic: Anthropic | null = null;

  constructor(store: Store) {
    this.store = store;
    this.initClients();
  }

  private initClients() {
    const settings = this.store.get('settings', {}) as any;
    const apiKey = settings.apiKey;
    const provider = settings.apiProvider as AIProvider;

    if (apiKey) {
      if (provider === 'openai') {
        this.openai = new OpenAI({ apiKey });
      } else if (provider === 'anthropic') {
        this.anthropic = new Anthropic({ apiKey });
      }
    }
  }

  private async callAI(prompt: string, systemPrompt?: string): Promise<string> {
    const settings = this.store.get('settings', {}) as any;
    const provider = settings.apiProvider as AIProvider;

    if (provider === 'anthropic' && this.anthropic) {
      const message = await this.anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 4096,
        system: systemPrompt || 'You are a helpful assistant.',
        messages: [{ role: 'user', content: prompt }],
      });
      const content = message.content[0];
      if (content.type === 'text') {
        return content.text;
      }
      return '';
    } else if (this.openai) {
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
      if (systemPrompt) {
        messages.push({ role: 'system', content: systemPrompt });
      }
      messages.push({ role: 'user', content: prompt });

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages,
        max_tokens: 4096,
      });
      return completion.choices[0]?.message?.content || '';
    }

    throw new Error('No AI provider configured. Please set up API key in settings.');
  }

  async translate(text: string, targetLang: string): Promise<string> {
    const langMap: Record<string, string> = {
      'en': 'English',
      'zh': 'Chinese (Simplified)',
      'zh-TW': 'Chinese (Traditional)',
      'ja': 'Japanese',
      'ko': 'Korean',
      'es': 'Spanish',
      'fr': 'French',
      'de': 'German',
      'ru': 'Russian',
      'ar': 'Arabic',
    };

    const targetLanguage = langMap[targetLang] || targetLang;
    const prompt = `Translate the following text to ${targetLanguage}. Only output the translation, no explanations:\n\n${text}`;

    return this.callAI(prompt, 'You are a professional translator. Translate accurately while maintaining the original tone and style.');
  }

  async rewrite(text: string, style: string): Promise<string> {
    const stylePrompts: Record<string, string> = {
      'formal': 'Rewrite in a formal, professional tone',
      'casual': 'Rewrite in a casual, friendly tone',
      'concise': 'Rewrite to be more concise and clear',
      'elaborate': 'Expand and elaborate on the content',
      'persuasive': 'Rewrite to be more persuasive and compelling',
      'academic': 'Rewrite in an academic style with proper terminology',
      'creative': 'Rewrite in a more creative and engaging way',
    };

    const instruction = stylePrompts[style] || `Rewrite in ${style} style`;
    const prompt = `${instruction}. Only output the rewritten text:\n\n${text}`;

    return this.callAI(prompt, 'You are an expert writer. Maintain the original meaning while applying the requested style.');
  }

  async summarize(text: string): Promise<string> {
    const prompt = `Summarize the following text into key points. Use bullet points for clarity:\n\n${text}`;

    return this.callAI(prompt, 'You are an expert at extracting and summarizing key information. Be concise but comprehensive.');
  }

  async fixGrammar(text: string): Promise<string> {
    const prompt = `Fix any grammar, spelling, or punctuation errors in the following text. Only output the corrected text:\n\n${text}`;

    return this.callAI(prompt, 'You are a professional proofreader. Fix errors while preserving the original style and meaning.');
  }

  async convertFormat(text: string, fromFormat: string, toFormat: string): Promise<string> {
    const prompt = `Convert the following ${fromFormat} to ${toFormat}. Only output the converted text:\n\n${text}`;

    return this.callAI(prompt, 'You are an expert at format conversion. Ensure the output is valid and well-formatted.');
  }

  async explainCode(code: string): Promise<string> {
    const prompt = `Explain what this code does in simple terms. Include:\n1. Overall purpose\n2. Key functions/components\n3. Step-by-step explanation\n\nCode:\n\`\`\`\n${code}\n\`\`\``;

    return this.callAI(prompt, 'You are an expert programmer and teacher. Explain code clearly for developers of all levels.');
  }

  async optimizeCode(code: string): Promise<string> {
    const prompt = `Optimize the following code for better performance, readability, and best practices. Provide the optimized code with comments explaining the improvements:\n\n\`\`\`\n${code}\n\`\`\``;

    return this.callAI(prompt, 'You are a senior software engineer. Optimize code while maintaining functionality.');
  }

  async expand(text: string): Promise<string> {
    const prompt = `Expand the following brief text into a more detailed, complete version. Maintain the original intent and add relevant details:\n\n${text}`;

    return this.callAI(prompt, 'You are a creative writer. Expand content naturally while maintaining the original message.');
  }

  async extractKeywords(text: string): Promise<string> {
    const prompt = `Extract the main keywords and key phrases from the following text. Return them as a comma-separated list:\n\n${text}`;

    return this.callAI(prompt, 'You are an expert at content analysis. Extract the most relevant keywords.');
  }

  async convertStyle(text: string, targetStyle: string): Promise<string> {
    const styleDescriptions: Record<string, string> = {
      'formal': 'formal and professional language',
      'informal': 'casual and conversational tone',
      'technical': 'technical and precise terminology',
      'simple': 'simple and easy-to-understand language',
      'business': 'business-appropriate professional tone',
      'friendly': 'warm and friendly tone',
      'authoritative': 'confident and authoritative voice',
    };

    const styleDesc = styleDescriptions[targetStyle] || targetStyle;
    const prompt = `Rewrite the following text using ${styleDesc}. Only output the rewritten text:\n\n${text}`;

    return this.callAI(prompt, 'You are an expert copywriter. Adapt content to different styles while preserving meaning.');
  }

  async formatJSON(text: string): Promise<string> {
    try {
      const parsed = JSON.parse(text);
      return JSON.stringify(parsed, null, 2);
    } catch {
      const prompt = `Format the following as valid, properly indented JSON:\n\n${text}`;
      return this.callAI(prompt, 'You are a data formatting expert. Output only valid JSON.');
    }
  }

  async formatCode(code: string, language?: string): Promise<string> {
    const langHint = language ? ` (${language})` : '';
    const prompt = `Format and properly indent the following code${langHint}. Only output the formatted code:\n\n${code}`;

    return this.callAI(prompt, 'You are a code formatting expert. Apply consistent formatting and indentation.');
  }

  async smartMerge(texts: string[]): Promise<string> {
    const combined = texts.join('\n\n---\n\n');
    const prompt = `Intelligently merge and organize the following text snippets into a coherent, well-structured document:\n\n${combined}`;

    return this.callAI(prompt, 'You are an editor. Combine content naturally, removing redundancy and improving flow.');
  }

  async continueWriting(text: string, length: 'short' | 'medium' | 'long' = 'medium'): Promise<string> {
    const lengthGuide = {
      short: '1-2 sentences',
      medium: '1-2 paragraphs',
      long: '3-4 paragraphs',
    };

    const prompt = `Continue writing the following text naturally. Add approximately ${lengthGuide[length]} of new content that flows seamlessly from the original. Only output the continuation, not the original text:\n\n${text}`;

    return this.callAI(prompt, 'You are a skilled writer. Continue the text in the same style, tone, and context as the original.');
  }

  async expandBulletPoints(text: string): Promise<string> {
    const prompt = `Expand the following bullet points or short notes into detailed, well-written paragraphs. Maintain the structure but add depth and context:\n\n${text}`;

    return this.callAI(prompt, 'You are a content writer. Transform brief notes into comprehensive, engaging content.');
  }

  async categorizeContent(text: string): Promise<string[]> {
    const prompt = `Analyze the following content and categorize it. Return ONLY a JSON array of category strings (e.g., ["code", "javascript", "utility"]).
Categories can include: code, text, email, link, json, markdown, command, sql, credential, phone, address, or custom descriptive categories.

Content:
${text.substring(0, 1000)}`;

    try {
      const result = await this.callAI(prompt, 'You are a content classifier. Output only a valid JSON array of category strings.');
      const cleaned = result.replace(/```json\n?|\n?```/g, '').trim();
      return JSON.parse(cleaned);
    } catch {
      return ['text'];
    }
  }
}
