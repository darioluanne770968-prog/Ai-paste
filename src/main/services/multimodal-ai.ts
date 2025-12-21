/**
 * 多模态 AI 服务
 * 支持图片理解、OCR、二维码识别等
 */

import { nativeImage } from 'electron';
import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';

export interface ImageAnalysis {
  description: string;
  text?: string;
  objects: string[];
  colors: string[];
  qrCode?: string;
  faces?: number;
  sentiment?: string;
}

export interface MultimodalResult {
  success: boolean;
  data?: any;
  error?: string;
}

export class MultimodalAIService {
  private anthropic: Anthropic | null = null;
  private openai: OpenAI | null = null;

  configure(provider: 'openai' | 'anthropic', apiKey: string) {
    if (provider === 'anthropic') {
      this.anthropic = new Anthropic({ apiKey });
    } else {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async analyzeImage(imageData: string): Promise<ImageAnalysis> {
    // Remove data URL prefix if present
    const base64Data = imageData.replace(/^data:image\/\w+;base64,/, '');

    if (this.anthropic) {
      return this.analyzeWithClaude(base64Data);
    } else if (this.openai) {
      return this.analyzeWithGPT(imageData);
    }

    throw new Error('No AI provider configured');
  }

  private async analyzeWithClaude(base64Data: string): Promise<ImageAnalysis> {
    const response = await this.anthropic!.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/png',
                data: base64Data,
              },
            },
            {
              type: 'text',
              text: `Analyze this image and provide:
1. A brief description
2. Any text visible in the image (OCR)
3. Main objects/elements detected
4. Dominant colors
5. If there's a QR code, describe what it might contain
6. Number of faces if any
7. Overall sentiment/mood

Respond in JSON format:
{
  "description": "...",
  "text": "...",
  "objects": [...],
  "colors": [...],
  "qrCode": "...",
  "faces": 0,
  "sentiment": "..."
}`,
            },
          ],
        },
      ],
    });

    const content = response.content[0];
    if (content.type === 'text') {
      try {
        const jsonMatch = content.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch {}
    }

    return {
      description: content.type === 'text' ? content.text : 'Unable to analyze image',
      objects: [],
      colors: [],
    };
  }

  private async analyzeWithGPT(imageUrl: string): Promise<ImageAnalysis> {
    const response = await this.openai!.chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 2048,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: imageUrl },
            },
            {
              type: 'text',
              text: `Analyze this image and provide a JSON response:
{
  "description": "brief description",
  "text": "any visible text (OCR)",
  "objects": ["list", "of", "objects"],
  "colors": ["dominant", "colors"],
  "qrCode": "QR code content if any",
  "faces": number of faces,
  "sentiment": "overall mood"
}`,
            },
          ],
        },
      ],
    });

    const content = response.choices[0]?.message?.content;
    if (content) {
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      } catch {}
    }

    return {
      description: content || 'Unable to analyze image',
      objects: [],
      colors: [],
    };
  }

  async generateImageDescription(imageData: string): Promise<string> {
    const analysis = await this.analyzeImage(imageData);

    let description = analysis.description;

    if (analysis.text) {
      description += `\n\nText found: ${analysis.text}`;
    }

    if (analysis.objects.length > 0) {
      description += `\n\nObjects: ${analysis.objects.join(', ')}`;
    }

    return description;
  }

  async extractTextFromImage(imageData: string): Promise<string> {
    const analysis = await this.analyzeImage(imageData);
    return analysis.text || '';
  }

  async detectQRCode(imageData: string): Promise<string | null> {
    const analysis = await this.analyzeImage(imageData);
    return analysis.qrCode || null;
  }

  async completeCode(codeSnippet: string, context?: string): Promise<string> {
    const prompt = context
      ? `Given this context:\n${context}\n\nComplete the following code:\n${codeSnippet}`
      : `Complete the following code snippet:\n${codeSnippet}`;

    if (this.anthropic) {
      const response = await this.anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      });
      const content = response.content[0];
      return content.type === 'text' ? content.text : '';
    } else if (this.openai) {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      });
      return response.choices[0]?.message?.content || '';
    }

    throw new Error('No AI provider configured');
  }

  async smartAutocorrect(text: string): Promise<{ corrected: string; changes: string[] }> {
    const prompt = `Review and correct this text. Return JSON:
{
  "corrected": "the corrected text",
  "changes": ["list of changes made"]
}

Text: ${text}`;

    let response: string;

    if (this.anthropic) {
      const result = await this.anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      });
      const content = result.content[0];
      response = content.type === 'text' ? content.text : '';
    } else if (this.openai) {
      const result = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        max_tokens: 2048,
        messages: [{ role: 'user', content: prompt }],
      });
      response = result.choices[0]?.message?.content || '';
    } else {
      throw new Error('No AI provider configured');
    }

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch {}

    return { corrected: text, changes: [] };
  }
}

export const multimodalAI = new MultimodalAIService();
