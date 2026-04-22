import React, { useState } from 'react';
import {
  Trash2, Star, Copy, Download, Merge, X,
  CheckSquare, Square, Loader2
} from 'lucide-react';
import { useStore, ClipboardItem } from '../store';

interface BatchOperationsBarProps {
  selectedIds: string[];
  items: ClipboardItem[];
  onClearSelection: () => void;
  onSelectAll: () => void;
  onOpenDiff: () => void;
}

export function BatchOperationsBar({
  selectedIds,
  items,
  onClearSelection,
  onSelectAll,
  onOpenDiff,
}: BatchOperationsBarProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const {
    addToFavorites,
    removeFromFavorites,
    deleteItem,
    copyToClipboard,
    addToast,
  } = useStore();

  const selectedItems = items.filter(item => selectedIds.includes(item.id));
  const allSelected = selectedIds.length === items.length;

  const handleBatchDelete = async () => {
    if (!confirm(`Delete ${selectedIds.length} items?`)) return;

    setIsProcessing(true);
    try {
      for (const id of selectedIds) {
        await deleteItem(id);
      }
      addToast(`Deleted ${selectedIds.length} items`, 'success');
      onClearSelection();
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBatchFavorite = async () => {
    setIsProcessing(true);
    try {
      for (const id of selectedIds) {
        const item = items.find(i => i.id === id);
        if (item && !item.isFavorite) {
          await addToFavorites(id);
        }
      }
      addToast(`Added ${selectedIds.length} items to favorites`, 'success');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBatchUnfavorite = async () => {
    setIsProcessing(true);
    try {
      for (const id of selectedIds) {
        const item = items.find(i => i.id === id);
        if (item?.isFavorite) {
          await removeFromFavorites(id);
        }
      }
      addToast(`Removed ${selectedIds.length} items from favorites`, 'success');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMerge = async () => {
    const merged = selectedItems
      .sort((a, b) => a.timestamp - b.timestamp)
      .map(item => item.content)
      .join('\n\n');

    await copyToClipboard(merged);
    addToast(`Merged ${selectedIds.length} items to clipboard`, 'success');
  };

  const handleExport = () => {
    const exportData = selectedItems.map(item => ({
      content: item.content,
      type: item.type,
      timestamp: new Date(item.timestamp).toISOString(),
      categories: item.categories,
    }));

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clipboard-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    addToast(`Exported ${selectedIds.length} items`, 'success');
  };

  const handleCopyAll = async () => {
    const allContent = selectedItems
      .map(item => item.content)
      .join('\n---\n');

    await copyToClipboard(allContent);
    addToast(`Copied ${selectedIds.length} items`, 'success');
  };

  if (selectedIds.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div className="flex items-center gap-2 px-4 py-3 bg-gray-900 dark:bg-gray-800 text-white rounded-xl shadow-2xl border border-gray-700">
        {/* Selection Info */}
        <div className="flex items-center gap-2 pr-3 border-r border-gray-700">
          <button
            onClick={allSelected ? onClearSelection : onSelectAll}
            className="p-1 hover:bg-gray-700 rounded"
            title={allSelected ? 'Deselect all' : 'Select all'}
          >
            {allSelected ? (
              <CheckSquare className="w-4 h-4" />
            ) : (
              <Square className="w-4 h-4" />
            )}
          </button>
          <span className="text-sm font-medium">
            {selectedIds.length} selected
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={handleCopyAll}
            disabled={isProcessing}
            className="flex items-center gap-1 px-3 py-1.5 text-sm hover:bg-gray-700 rounded-lg transition-colors"
            title="Copy all"
          >
            <Copy className="w-4 h-4" />
            <span className="hidden sm:inline">Copy</span>
          </button>

          <button
            onClick={handleMerge}
            disabled={isProcessing}
            className="flex items-center gap-1 px-3 py-1.5 text-sm hover:bg-gray-700 rounded-lg transition-colors"
            title="Merge and copy"
          >
            <Merge className="w-4 h-4" />
            <span className="hidden sm:inline">Merge</span>
          </button>

          {selectedIds.length >= 2 && (
            <button
              onClick={onOpenDiff}
              disabled={isProcessing}
              className="flex items-center gap-1 px-3 py-1.5 text-sm hover:bg-gray-700 rounded-lg transition-colors"
              title="Compare selected"
            >
              <span className="text-xs">Diff</span>
            </button>
          )}

          <button
            onClick={handleBatchFavorite}
            disabled={isProcessing}
            className="flex items-center gap-1 px-3 py-1.5 text-sm hover:bg-gray-700 rounded-lg transition-colors"
            title="Add to favorites"
          >
            <Star className="w-4 h-4" />
          </button>

          <button
            onClick={handleExport}
            disabled={isProcessing}
            className="flex items-center gap-1 px-3 py-1.5 text-sm hover:bg-gray-700 rounded-lg transition-colors"
            title="Export selected"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <div className="w-px h-6 bg-gray-700 mx-1" />

          <button
            onClick={handleBatchDelete}
            disabled={isProcessing}
            className="flex items-center gap-1 px-3 py-1.5 text-sm text-red-400 hover:bg-red-900/50 rounded-lg transition-colors"
            title="Delete selected"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>

        {/* Close */}
        <button
          onClick={onClearSelection}
          className="ml-2 p-1.5 hover:bg-gray-700 rounded-lg"
          title="Clear selection"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
