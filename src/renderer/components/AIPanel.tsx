import React, { useState } from 'react';
import { X, Languages, Wand2, FileText, CheckCircle, Code, Sparkles, Tag, Type, Loader2, Copy, PenLine, List } from 'lucide-react';
import { useStore, ClipboardItem } from '../store';

interface AIPanelProps {
  itemId: string;
  onClose: () => void;
}

type AIAction = 'translate' | 'rewrite' | 'summarize' | 'grammar' | 'explain' | 'optimize' | 'expand' | 'keywords' | 'style' | 'format' | 'continue' | 'expandBullets';

export function AIPanel({ itemId, onClose }: AIPanelProps) {
  const { history, copyToClipboard, addToast } = useStore();
  const item = history.find(i => i.id === itemId);

  const [activeAction, setActiveAction] = useState<AIAction | null>(null);
  const [result, setResult] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedLang, setSelectedLang] = useState('en');
  const [selectedStyle, setSelectedStyle] = useState('formal');
  const [continueLength, setContinueLength] = useState<'short' | 'medium' | 'long'>('medium');

  if (!item) return null;

  const aiActions = [
    { id: 'translate' as AIAction, icon: Languages, label: 'Translate', color: 'blue' },
    { id: 'rewrite' as AIAction, icon: Wand2, label: 'Rewrite', color: 'purple' },
    { id: 'summarize' as AIAction, icon: FileText, label: 'Summarize', color: 'green' },
    { id: 'grammar' as AIAction, icon: CheckCircle, label: 'Fix Grammar', color: 'yellow' },
    { id: 'explain' as AIAction, icon: Code, label: 'Explain Code', color: 'pink' },
    { id: 'optimize' as AIAction, icon: Sparkles, label: 'Optimize Code', color: 'cyan' },
    { id: 'expand' as AIAction, icon: Type, label: 'Expand', color: 'orange' },
    { id: 'keywords' as AIAction, icon: Tag, label: 'Keywords', color: 'indigo' },
    { id: 'style' as AIAction, icon: Wand2, label: 'Style Convert', color: 'rose' },
    { id: 'format' as AIAction, icon: Code, label: 'Format', color: 'teal' },
    { id: 'continue' as AIAction, icon: PenLine, label: 'Continue Writing', color: 'emerald' },
    { id: 'expandBullets' as AIAction, icon: List, label: 'Expand Bullets', color: 'amber' },
  ];

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'zh', name: '中文' },
    { code: 'ja', name: '日本語' },
    { code: 'ko', name: '한국어' },
    { code: 'es', name: 'Español' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
  ];

  const styles = [
    { id: 'formal', name: 'Formal' },
    { id: 'casual', name: 'Casual' },
    { id: 'concise', name: 'Concise' },
    { id: 'elaborate', name: 'Elaborate' },
    { id: 'persuasive', name: 'Persuasive' },
    { id: 'academic', name: 'Academic' },
    { id: 'creative', name: 'Creative' },
  ];

  const executeAction = async (action: AIAction) => {
    setActiveAction(action);
    setIsLoading(true);
    setResult('');

    try {
      let response = '';
      switch (action) {
        case 'translate':
          response = await window.electronAPI?.aiTranslate(item.content, selectedLang) || '';
          break;
        case 'rewrite':
          response = await window.electronAPI?.aiRewrite(item.content, selectedStyle) || '';
          break;
        case 'summarize':
          response = await window.electronAPI?.aiSummarize(item.content) || '';
          break;
        case 'grammar':
          response = await window.electronAPI?.aiFixGrammar(item.content) || '';
          break;
        case 'explain':
          response = await window.electronAPI?.aiExplainCode(item.content) || '';
          break;
        case 'optimize':
          response = await window.electronAPI?.aiOptimizeCode(item.content) || '';
          break;
        case 'expand':
          response = await window.electronAPI?.aiExpand(item.content) || '';
          break;
        case 'keywords':
          response = await window.electronAPI?.aiExtractKeywords(item.content) || '';
          break;
        case 'style':
          response = await window.electronAPI?.aiStyleConvert(item.content, selectedStyle) || '';
          break;
        case 'format':
          response = await window.electronAPI?.aiFormatConvert(item.content, 'auto', 'formatted') || '';
          break;
        case 'continue':
          response = await window.electronAPI?.aiContinueWriting(item.content, continueLength) || '';
          break;
        case 'expandBullets':
          response = await window.electronAPI?.aiExpandBulletPoints(item.content) || '';
          break;
      }
      setResult(response);
    } catch (error) {
      addToast(`AI operation failed: ${error}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyResult = () => {
    if (result) {
      copyToClipboard(result);
    }
  };

  return (
    <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <h3 className="font-medium text-gray-700 dark:text-gray-200">AI Tools</h3>
        <button
          onClick={onClose}
          className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
        >
          <X className="w-4 h-4 text-gray-500" />
        </button>
      </div>

      {/* Original Content Preview */}
      <div className="p-3 border-b border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-500 mb-1">Original:</p>
        <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-3">{item.content}</p>
      </div>

      {/* Action Options */}
      {(activeAction === 'translate' || !activeAction) && (
        <div className="p-3 border-b border-gray-200 dark:border-gray-700">
          <label className="text-xs text-gray-500 block mb-1">Target Language:</label>
          <select
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value)}
            className="w-full px-2 py-1.5 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200"
          >
            {languages.map(lang => (
              <option key={lang.code} value={lang.code}>{lang.name}</option>
            ))}
          </select>
        </div>
      )}

      {(activeAction === 'rewrite' || activeAction === 'style' || !activeAction) && (
        <div className="p-3 border-b border-gray-200 dark:border-gray-700">
          <label className="text-xs text-gray-500 block mb-1">Style:</label>
          <select
            value={selectedStyle}
            onChange={(e) => setSelectedStyle(e.target.value)}
            className="w-full px-2 py-1.5 text-sm rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200"
          >
            {styles.map(style => (
              <option key={style.id} value={style.id}>{style.name}</option>
            ))}
          </select>
        </div>
      )}

      {(activeAction === 'continue' || !activeAction) && (
        <div className="p-3 border-b border-gray-200 dark:border-gray-700">
          <label className="text-xs text-gray-500 block mb-1">Continue Length:</label>
          <div className="flex gap-2">
            {(['short', 'medium', 'long'] as const).map(len => (
              <button
                key={len}
                onClick={() => setContinueLength(len)}
                className={`flex-1 px-2 py-1.5 text-xs rounded border transition-colors ${
                  continueLength === len
                    ? 'bg-primary-100 dark:bg-primary-900 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300'
                    : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary-300'
                }`}
              >
                {len === 'short' ? '1-2 sentences' : len === 'medium' ? '1-2 paragraphs' : '3-4 paragraphs'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* AI Actions Grid */}
      <div className="p-3 grid grid-cols-2 gap-2">
        {aiActions.map(action => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              onClick={() => executeAction(action.id)}
              disabled={isLoading}
              className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg border transition-colors ${
                activeAction === action.id
                  ? 'bg-primary-100 dark:bg-primary-900 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300'
                  : 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-primary-300 dark:hover:border-primary-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate">{action.label}</span>
            </button>
          );
        })}
      </div>

      {/* Result Area */}
      <div className="flex-1 p-3 flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs text-gray-500">Result:</p>
          {result && (
            <button
              onClick={handleCopyResult}
              className="flex items-center gap-1 text-xs text-primary-500 hover:text-primary-600"
            >
              <Copy className="w-3 h-3" />
              Copy
            </button>
          )}
        </div>
        <div className="flex-1 p-2 rounded border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 text-primary-500 animate-spin" />
            </div>
          ) : result ? (
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{result}</p>
          ) : (
            <p className="text-sm text-gray-400 text-center">Select an AI action above</p>
          )}
        </div>
      </div>
    </div>
  );
}
