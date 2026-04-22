import React, { useEffect, useState } from 'react';
import {
  Languages, Link, Mail, Terminal, Code, Database,
  FileJson, FileText, Copy, ExternalLink, Wand2
} from 'lucide-react';
import { ClipboardItem } from '../store';

interface ContextActionBarProps {
  item: ClipboardItem;
  onAction: (action: string, config?: any) => void;
}

interface SuggestedAction {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  action: string;
  config?: any;
}

export function ContextActionBar({ item, onAction }: ContextActionBarProps) {
  const [suggestions, setSuggestions] = useState<SuggestedAction[]>([]);

  useEffect(() => {
    const actions = getSuggestedActions(item);
    setSuggestions(actions);
  }, [item.id, item.categories, item.detectedLanguage]);

  const getSuggestedActions = (item: ClipboardItem): SuggestedAction[] => {
    const actions: SuggestedAction[] = [];
    const categories = item.categories || [];
    const lang = item.detectedLanguage?.language;

    // Always show copy action
    actions.push({
      id: 'copy',
      label: 'Copy',
      icon: Copy,
      color: 'gray',
      action: 'copy',
    });

    // Language-based actions
    if (lang && lang !== 'en') {
      actions.push({
        id: 'translate-en',
        label: 'Translate to English',
        icon: Languages,
        color: 'blue',
        action: 'translate',
        config: { targetLang: 'en' },
      });
    } else if (lang === 'en') {
      actions.push({
        id: 'translate-zh',
        label: 'Translate to Chinese',
        icon: Languages,
        color: 'blue',
        action: 'translate',
        config: { targetLang: 'zh' },
      });
    }

    // Category-based actions
    if (categories.includes('code')) {
      actions.push({
        id: 'explain-code',
        label: 'Explain Code',
        icon: Code,
        color: 'purple',
        action: 'explain',
      });
      actions.push({
        id: 'optimize-code',
        label: 'Optimize',
        icon: Wand2,
        color: 'cyan',
        action: 'optimize',
      });
    }

    if (categories.includes('link')) {
      actions.push({
        id: 'open-link',
        label: 'Open Link',
        icon: ExternalLink,
        color: 'green',
        action: 'open-link',
      });
    }

    if (categories.includes('email')) {
      actions.push({
        id: 'compose-email',
        label: 'Compose Email',
        icon: Mail,
        color: 'yellow',
        action: 'compose-email',
      });
    }

    if (categories.includes('json')) {
      actions.push({
        id: 'format-json',
        label: 'Format JSON',
        icon: FileJson,
        color: 'purple',
        action: 'format-json',
      });
    }

    if (categories.includes('command')) {
      actions.push({
        id: 'run-command',
        label: 'Copy Command',
        icon: Terminal,
        color: 'indigo',
        action: 'copy',
      });
    }

    if (categories.includes('sql')) {
      actions.push({
        id: 'format-sql',
        label: 'Format SQL',
        icon: Database,
        color: 'sky',
        action: 'format-sql',
      });
    }

    // Generic text actions
    if (!categories.includes('code') && !categories.includes('json')) {
      actions.push({
        id: 'rewrite',
        label: 'Rewrite',
        icon: Wand2,
        color: 'rose',
        action: 'rewrite',
      });
      actions.push({
        id: 'summarize',
        label: 'Summarize',
        icon: FileText,
        color: 'green',
        action: 'summarize',
      });
    }

    return actions.slice(0, 5); // Limit to 5 actions
  };

  const getColorClasses = (color: string) => {
    const colorMap: Record<string, string> = {
      gray: 'bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300',
      blue: 'bg-blue-100 hover:bg-blue-200 text-blue-700 dark:bg-blue-900 dark:hover:bg-blue-800 dark:text-blue-300',
      green: 'bg-green-100 hover:bg-green-200 text-green-700 dark:bg-green-900 dark:hover:bg-green-800 dark:text-green-300',
      purple: 'bg-purple-100 hover:bg-purple-200 text-purple-700 dark:bg-purple-900 dark:hover:bg-purple-800 dark:text-purple-300',
      yellow: 'bg-yellow-100 hover:bg-yellow-200 text-yellow-700 dark:bg-yellow-900 dark:hover:bg-yellow-800 dark:text-yellow-300',
      cyan: 'bg-cyan-100 hover:bg-cyan-200 text-cyan-700 dark:bg-cyan-900 dark:hover:bg-cyan-800 dark:text-cyan-300',
      indigo: 'bg-indigo-100 hover:bg-indigo-200 text-indigo-700 dark:bg-indigo-900 dark:hover:bg-indigo-800 dark:text-indigo-300',
      sky: 'bg-sky-100 hover:bg-sky-200 text-sky-700 dark:bg-sky-900 dark:hover:bg-sky-800 dark:text-sky-300',
      rose: 'bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-900 dark:hover:bg-rose-800 dark:text-rose-300',
    };
    return colorMap[color] || colorMap.gray;
  };

  if (suggestions.length === 0) return null;

  return (
    <div className="flex items-center gap-1 p-2 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
      <span className="text-xs text-gray-500 mr-2">Quick Actions:</span>
      {suggestions.map((action) => {
        const Icon = action.icon;
        return (
          <button
            key={action.id}
            onClick={() => onAction(action.action, action.config)}
            className={`flex items-center gap-1 px-2 py-1 text-xs rounded-md transition-colors ${getColorClasses(action.color)}`}
            title={action.label}
          >
            <Icon className="w-3 h-3" />
            <span className="hidden sm:inline">{action.label}</span>
          </button>
        );
      })}
    </div>
  );
}
