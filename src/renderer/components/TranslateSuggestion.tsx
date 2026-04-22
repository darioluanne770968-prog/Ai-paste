import React, { useState } from 'react';
import { Languages, X, Loader2, Check } from 'lucide-react';
import { useStore } from '../store';

interface TranslateSuggestionProps {
  content: string;
  detectedLanguage: { language: string; confidence: number };
  onTranslate: (translatedText: string) => void;
  onDismiss: () => void;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  zh: 'Chinese',
  'zh-TW': 'Traditional Chinese',
  ja: 'Japanese',
  ko: 'Korean',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  ru: 'Russian',
  ar: 'Arabic',
};

const TRANSLATE_TARGETS: Record<string, string[]> = {
  en: ['zh', 'ja', 'ko', 'es', 'fr', 'de'],
  zh: ['en', 'ja', 'ko'],
  ja: ['en', 'zh', 'ko'],
  ko: ['en', 'zh', 'ja'],
  es: ['en', 'zh'],
  fr: ['en', 'zh'],
  de: ['en', 'zh'],
  ru: ['en', 'zh'],
  ar: ['en', 'zh'],
};

export function TranslateSuggestion({
  content,
  detectedLanguage,
  onTranslate,
  onDismiss,
}: TranslateSuggestionProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTarget, setSelectedTarget] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const { addToast } = useStore();

  const sourceLang = detectedLanguage.language;
  const targetOptions = TRANSLATE_TARGETS[sourceLang] || ['en'];
  const confidence = Math.round(detectedLanguage.confidence * 100);

  const handleTranslate = async (targetLang: string) => {
    setIsLoading(true);
    setSelectedTarget(targetLang);

    try {
      const result = await window.electronAPI?.aiTranslate(content, targetLang);
      if (result) {
        setTranslatedText(result);
      }
    } catch (error) {
      addToast('Translation failed', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseTranslation = () => {
    if (translatedText) {
      onTranslate(translatedText);
    }
  };

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 border border-blue-200 dark:border-blue-800 rounded-lg p-3 mb-2">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Languages className="w-4 h-4 text-blue-500" />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Detected: <strong>{LANGUAGE_NAMES[sourceLang] || sourceLang}</strong>
            <span className="text-xs text-gray-500 ml-1">({confidence}% confidence)</span>
          </span>
        </div>
        <button
          onClick={onDismiss}
          className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
        >
          <X className="w-4 h-4 text-gray-400" />
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-2">
        <span className="text-xs text-gray-500">Translate to:</span>
        {targetOptions.map((lang) => (
          <button
            key={lang}
            onClick={() => handleTranslate(lang)}
            disabled={isLoading}
            className={`px-2 py-1 text-xs rounded-md transition-colors ${
              selectedTarget === lang
                ? 'bg-blue-500 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-blue-100 dark:hover:bg-blue-900 border border-gray-200 dark:border-gray-700'
            }`}
          >
            {isLoading && selectedTarget === lang ? (
              <Loader2 className="w-3 h-3 animate-spin inline mr-1" />
            ) : null}
            {LANGUAGE_NAMES[lang] || lang}
          </button>
        ))}
      </div>

      {translatedText && (
        <div className="mt-3 p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-500">Translation:</span>
            <button
              onClick={handleUseTranslation}
              className="flex items-center gap-1 px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600 transition-colors"
            >
              <Check className="w-3 h-3" />
              Use Translation
            </button>
          </div>
          <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
            {translatedText}
          </p>
        </div>
      )}
    </div>
  );
}
