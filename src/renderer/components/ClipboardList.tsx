import React, { useEffect } from 'react';
import { Star, Trash2, Copy, Code, Link, Image, FileText, Globe } from 'lucide-react';
import { useStore, ClipboardItem } from '../store';

interface ClipboardListProps {
  mode: 'history' | 'favorites';
  onItemSelect: (id: string) => void;
  selectedId: string | null;
}

const CATEGORY_COLORS: Record<string, string> = {
  code: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  link: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  email: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  json: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  markdown: 'bg-pink-100 text-pink-700 dark:bg-pink-900 dark:text-pink-300',
  phone: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300',
  address: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  credential: 'bg-red-200 text-red-800 dark:bg-red-950 dark:text-red-400',
  command: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300',
  sql: 'bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300',
  text: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
};

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  zh: '中文',
  ja: '日本語',
  ko: '한국어',
};

export function ClipboardList({ mode, onItemSelect, selectedId }: ClipboardListProps) {
  const { filteredHistory, addToFavorites, removeFromFavorites, deleteItem, copyToClipboard, categories, loadCategories, categorizeItem } = useStore();

  useEffect(() => {
    loadCategories();
  }, []);

  // Auto-categorize items that don't have categories
  useEffect(() => {
    filteredHistory.forEach(item => {
      if (!item.categories || item.categories.length === 0) {
        categorizeItem(item.id);
      }
    });
  }, [filteredHistory.length]);

  const items = mode === 'favorites'
    ? filteredHistory.filter(item => item.isFavorite)
    : filteredHistory;

  const getTypeIcon = (type: ClipboardItem['type']) => {
    switch (type) {
      case 'code':
        return <Code className="w-4 h-4 text-purple-500" />;
      case 'link':
        return <Link className="w-4 h-4 text-blue-500" />;
      case 'image':
        return <Image className="w-4 h-4 text-green-500" />;
      case 'html':
        return <Code className="w-4 h-4 text-orange-500" />;
      default:
        return <FileText className="w-4 h-4 text-gray-400" />;
    }
  };

  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  const handleCopy = async (item: ClipboardItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.type === 'image' && item.imageData) {
      // For images, copy the image data
      await copyToClipboard(item.imageData);
    } else {
      await copyToClipboard(item.content);
    }
  };

  const handleFavorite = async (item: ClipboardItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.isFavorite) {
      await removeFromFavorites(item.id);
    } else {
      await addToFavorites(item.id);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteItem(id);
  };

  if (items.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400">
        <div className="text-center">
          <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>{mode === 'favorites' ? 'No favorites yet' : 'Clipboard is empty'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-2 space-y-1">
      {items.map((item) => (
        <div
          key={item.id}
          onClick={() => onItemSelect(item.id)}
          className={`group p-3 rounded-lg cursor-pointer transition-all ${
            selectedId === item.id
              ? 'bg-primary-100 dark:bg-primary-900/30 border border-primary-300 dark:border-primary-700'
              : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700'
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-1">
              {getTypeIcon(item.type)}
            </div>

            <div className="flex-1 min-w-0">
              {item.type === 'image' && item.imageData ? (
                <img
                  src={item.imageData}
                  alt="Clipboard image"
                  className="max-h-24 rounded border border-gray-200 dark:border-gray-600"
                />
              ) : (
                <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2 whitespace-pre-wrap break-words">
                  {item.preview || item.content}
                </p>
              )}

              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className="text-xs text-gray-400">{formatTime(item.timestamp)}</span>
                {item.usageCount > 1 && (
                  <span className="text-xs text-gray-400">• Used {item.usageCount}x</span>
                )}
                <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 capitalize">
                  {item.type}
                </span>
                {item.categories?.slice(0, 2).map(cat => (
                  <span
                    key={cat}
                    className={`text-xs px-1.5 py-0.5 rounded capitalize ${CATEGORY_COLORS[cat] || CATEGORY_COLORS.text}`}
                  >
                    {cat}
                  </span>
                ))}
                {item.detectedLanguage && item.detectedLanguage.confidence > 0.5 && (
                  <span className="text-xs text-gray-400 flex items-center gap-0.5">
                    <Globe className="w-3 h-3" />
                    {LANGUAGE_NAMES[item.detectedLanguage.language] || item.detectedLanguage.language}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={(e) => handleCopy(item, e)}
                className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                title="Copy"
              >
                <Copy className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              </button>
              <button
                onClick={(e) => handleFavorite(item, e)}
                className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                title={item.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star className={`w-4 h-4 ${item.isFavorite ? 'text-yellow-500 fill-yellow-500' : 'text-gray-500 dark:text-gray-400'}`} />
              </button>
              <button
                onClick={(e) => handleDelete(item.id, e)}
                className="p-1.5 rounded hover:bg-red-100 dark:hover:bg-red-900/30"
                title="Delete"
              >
                <Trash2 className="w-4 h-4 text-gray-500 dark:text-gray-400 hover:text-red-500" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
