import React, { useState } from 'react';
import { Search, Mail, Phone, Link, Hash, Copy, Check, AlertCircle } from 'lucide-react';
import { useStore } from '../store';

interface ExtractedItem {
  type: string;
  value: string;
  index: number;
}

const PRESET_PATTERNS = [
  { id: 'email', name: 'Emails', icon: Mail, pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g },
  { id: 'phone', name: 'Phone Numbers', icon: Phone, pattern: /(?:\+?1[-.\s]?)?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}|(?:\+86[-\s]?)?1[3-9][0-9]{9}/g },
  { id: 'url', name: 'URLs', icon: Link, pattern: /https?:\/\/[^\s<>"{}|\\^`\[\]]+/g },
  { id: 'ipv4', name: 'IPv4 Addresses', icon: Hash, pattern: /\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/g },
  { id: 'hex', name: 'Hex Colors', icon: Hash, pattern: /#(?:[0-9a-fA-F]{3}){1,2}\b/g },
  { id: 'uuid', name: 'UUIDs', icon: Hash, pattern: /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi },
];

interface RegexExtractPanelProps {
  content: string;
  onClose: () => void;
}

export function RegexExtractPanel({ content, onClose }: RegexExtractPanelProps) {
  const [customPattern, setCustomPattern] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const { copyToClipboard, addToast } = useStore();

  const extractWithPattern = (pattern: RegExp, type: string) => {
    try {
      const matches: ExtractedItem[] = [];
      let match;
      const regex = new RegExp(pattern.source, pattern.flags);

      while ((match = regex.exec(content)) !== null) {
        matches.push({
          type,
          value: match[0],
          index: match.index,
        });
        if (!regex.global) break;
      }

      setExtracted(matches);
      setError(null);

      if (matches.length === 0) {
        addToast('No matches found', 'info');
      }
    } catch (err) {
      setError('Invalid regex pattern');
      setExtracted([]);
    }
  };

  const handlePresetClick = (preset: typeof PRESET_PATTERNS[0]) => {
    setSelectedPreset(preset.id);
    setCustomPattern('');
    extractWithPattern(preset.pattern, preset.name);
  };

  const handleCustomExtract = () => {
    if (!customPattern.trim()) return;

    try {
      const regex = new RegExp(customPattern, 'g');
      setSelectedPreset(null);
      extractWithPattern(regex, 'Custom');
    } catch (err) {
      setError('Invalid regex pattern');
      setExtracted([]);
    }
  };

  const handleCopyItem = async (value: string, index: number) => {
    await copyToClipboard(value);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleCopyAll = async () => {
    const allValues = extracted.map(item => item.value).join('\n');
    await copyToClipboard(allValues);
    addToast(`Copied ${extracted.length} items`, 'success');
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Regex Extract
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            Close
          </button>
        </div>

        {/* Preset Patterns */}
        <div className="flex flex-wrap gap-2 mb-4">
          {PRESET_PATTERNS.map((preset) => {
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                onClick={() => handlePresetClick(preset)}
                className={`flex items-center gap-1 px-3 py-1.5 text-sm rounded-lg border transition-colors ${
                  selectedPreset === preset.id
                    ? 'bg-primary-100 dark:bg-primary-900 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300'
                    : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-primary-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {preset.name}
              </button>
            );
          })}
        </div>

        {/* Custom Pattern */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={customPattern}
              onChange={(e) => setCustomPattern(e.target.value)}
              placeholder="Enter custom regex pattern..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              onKeyPress={(e) => e.key === 'Enter' && handleCustomExtract()}
            />
          </div>
          <button
            onClick={handleCustomExtract}
            className="px-4 py-2 text-sm bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
          >
            Extract
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 mt-2 text-sm text-red-500">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto p-4">
        {extracted.length > 0 && (
          <>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">
                Found {extracted.length} match{extracted.length !== 1 ? 'es' : ''}
              </span>
              <button
                onClick={handleCopyAll}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              >
                <Copy className="w-3 h-3" />
                Copy All
              </button>
            </div>

            <div className="space-y-2">
              {extracted.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 dark:text-gray-300 font-mono truncate">
                      {item.value}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {item.type} • Position: {item.index}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopyItem(item.value, index)}
                    className="ml-2 p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                  >
                    {copiedIndex === index ? (
                      <Check className="w-4 h-4 text-green-500" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {extracted.length === 0 && !error && (
          <div className="flex flex-col items-center justify-center h-full text-gray-400">
            <Search className="w-12 h-12 mb-2 opacity-50" />
            <p>Select a preset or enter a custom pattern</p>
          </div>
        )}
      </div>

      {/* Source Preview */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-500 mb-1">Source:</p>
        <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2 font-mono">
          {content}
        </p>
      </div>
    </div>
  );
}
