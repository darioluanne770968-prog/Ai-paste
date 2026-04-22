import React, { useState, useEffect } from 'react';
import {
  Link2, X, Plus, Trash2, Play, Pause, SkipBack, SkipForward,
  GripVertical, Edit2, Check, Copy, ChevronDown, ChevronUp
} from 'lucide-react';
import { useStore } from '../store';

interface ChainItem {
  id: string;
  content: string;
  order: number;
}

interface ChainConfig {
  id: string;
  name: string;
  items: ChainItem[];
  separator: string;
  createdAt: number;
  updatedAt: number;
}

interface ChainPastePanelProps {
  onClose?: () => void;
}

export function ChainPastePanel({ onClose }: ChainPastePanelProps) {
  const [chains, setChains] = useState<ChainConfig[]>([]);
  const [activeChain, setActiveChain] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCreating, setIsCreating] = useState(false);
  const [newChainName, setNewChainName] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [expandedChain, setExpandedChain] = useState<string | null>(null);
  const { history, copyToClipboard, addToast } = useStore();

  useEffect(() => {
    loadChains();
  }, []);

  const loadChains = async () => {
    try {
      const data = await window.electronAPI?.getChains?.();
      if (data) {
        setChains(data);
      }
    } catch (error) {
      console.error('Failed to load chains:', error);
    }
  };

  const handleCreateChain = async () => {
    if (!newChainName.trim() || selectedItems.length === 0) {
      addToast('Please enter a name and select items', 'error');
      return;
    }

    try {
      const contents = selectedItems.map(id => {
        const item = history.find(h => h.id === id);
        return item?.content || '';
      }).filter(Boolean);

      await window.electronAPI?.createChain?.(newChainName, contents, '\n');
      loadChains();
      setIsCreating(false);
      setNewChainName('');
      setSelectedItems([]);
      addToast('Chain created', 'success');
    } catch (error) {
      console.error('Failed to create chain:', error);
    }
  };

  const handleDeleteChain = async (chainId: string) => {
    if (!confirm('Delete this chain?')) return;

    try {
      await window.electronAPI?.deleteChain?.(chainId);
      loadChains();
      if (activeChain === chainId) {
        setActiveChain(null);
      }
      addToast('Chain deleted', 'info');
    } catch (error) {
      console.error('Failed to delete chain:', error);
    }
  };

  const handleStartChain = async (chainId: string) => {
    try {
      await window.electronAPI?.startChain?.(chainId);
      setActiveChain(chainId);
      setCurrentIndex(0);
      addToast('Chain started - press hotkey to paste next item', 'success');
    } catch (error) {
      console.error('Failed to start chain:', error);
    }
  };

  const handleStopChain = async () => {
    try {
      await window.electronAPI?.stopChain?.();
      setActiveChain(null);
      setCurrentIndex(0);
    } catch (error) {
      console.error('Failed to stop chain:', error);
    }
  };

  const handlePasteNext = async () => {
    if (!activeChain) return;

    const chain = chains.find(c => c.id === activeChain);
    if (!chain) return;

    if (currentIndex < chain.items.length) {
      await copyToClipboard(chain.items[currentIndex].content);
      setCurrentIndex(prev => prev + 1);

      if (currentIndex + 1 >= chain.items.length) {
        addToast('Chain completed!', 'success');
        handleStopChain();
      }
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleReset = () => {
    setCurrentIndex(0);
  };

  const toggleItemSelection = (itemId: string) => {
    setSelectedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleCopyChain = async (chain: ChainConfig) => {
    const allContent = chain.items
      .sort((a, b) => a.order - b.order)
      .map(item => item.content)
      .join(chain.separator);
    await copyToClipboard(allContent);
  };

  const getActiveChain = () => chains.find(c => c.id === activeChain);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Link2 className="w-5 h-5 text-primary-500" />
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Chain Paste
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCreating(!isCreating)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Chain
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          )}
        </div>
      </div>

      {/* Active Chain Player */}
      {activeChain && (
        <div className="p-4 bg-primary-50 dark:bg-primary-900/20 border-b border-primary-200 dark:border-primary-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
              Now Playing: {getActiveChain()?.name}
            </span>
            <span className="text-xs text-primary-600 dark:text-primary-400">
              {currentIndex + 1} / {getActiveChain()?.items.length || 0}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 bg-primary-200 dark:bg-primary-800 rounded-full mb-3">
            <div
              className="h-2 bg-primary-500 rounded-full transition-all"
              style={{
                width: `${((currentIndex) / (getActiveChain()?.items.length || 1)) * 100}%`
              }}
            />
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={handleReset}
              className="p-2 hover:bg-primary-200 dark:hover:bg-primary-800 rounded-lg"
              title="Reset to start"
            >
              <SkipBack className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </button>
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="p-2 hover:bg-primary-200 dark:hover:bg-primary-800 rounded-lg disabled:opacity-50"
              title="Previous"
            >
              <ChevronUp className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </button>
            <button
              onClick={handlePasteNext}
              className="p-3 bg-primary-500 hover:bg-primary-600 rounded-full"
              title="Copy next item"
            >
              <Copy className="w-5 h-5 text-white" />
            </button>
            <button
              onClick={() => setCurrentIndex(prev => Math.min(prev + 1, (getActiveChain()?.items.length || 1) - 1))}
              disabled={currentIndex >= (getActiveChain()?.items.length || 0) - 1}
              className="p-2 hover:bg-primary-200 dark:hover:bg-primary-800 rounded-lg disabled:opacity-50"
              title="Skip"
            >
              <ChevronDown className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </button>
            <button
              onClick={handleStopChain}
              className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg"
              title="Stop"
            >
              <Pause className="w-5 h-5 text-red-500" />
            </button>
          </div>

          {/* Current Item Preview */}
          {getActiveChain()?.items[currentIndex] && (
            <div className="mt-3 p-2 bg-white dark:bg-gray-800 rounded border border-primary-200 dark:border-primary-700">
              <p className="text-xs text-gray-500 mb-1">Next to paste:</p>
              <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
                {getActiveChain()?.items[currentIndex].content}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Create New Chain */}
      {isCreating && (
        <div className="p-4 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={newChainName}
              onChange={(e) => setNewChainName(e.target.value)}
              placeholder="Chain name..."
              className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            />
            <button
              onClick={handleCreateChain}
              className="px-4 py-2 text-sm bg-green-500 text-white rounded-lg hover:bg-green-600"
            >
              Create
            </button>
            <button
              onClick={() => {
                setIsCreating(false);
                setSelectedItems([]);
              }}
              className="px-4 py-2 text-sm bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg"
            >
              Cancel
            </button>
          </div>

          <p className="text-xs text-gray-500 mb-2">
            Select items from history ({selectedItems.length} selected):
          </p>
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto">
            {history.slice(0, 20).map((item) => (
              <button
                key={item.id}
                onClick={() => toggleItemSelection(item.id)}
                className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                  selectedItems.includes(item.id)
                    ? 'bg-primary-100 dark:bg-primary-900 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300'
                    : 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:border-primary-300'
                }`}
              >
                {item.content.substring(0, 30)}...
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chains List */}
      <div className="flex-1 overflow-y-auto p-4">
        {chains.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500">
            <Link2 className="w-12 h-12 mb-4 opacity-50" />
            <p>No chains created yet</p>
            <p className="text-sm">Create a chain to paste multiple items in sequence</p>
          </div>
        ) : (
          <div className="space-y-3">
            {chains.map((chain) => (
              <div
                key={chain.id}
                className={`rounded-lg border transition-colors ${
                  activeChain === chain.id
                    ? 'border-primary-300 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/20'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
                }`}
              >
                {/* Chain Header */}
                <div className="p-3 flex items-center justify-between">
                  <div
                    className="flex-1 cursor-pointer"
                    onClick={() => setExpandedChain(expandedChain === chain.id ? null : chain.id)}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-800 dark:text-gray-200">
                        {chain.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        ({chain.items.length} items)
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Created {new Date(chain.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    {activeChain !== chain.id && (
                      <button
                        onClick={() => handleStartChain(chain.id)}
                        className="p-2 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-lg"
                        title="Start chain"
                      >
                        <Play className="w-4 h-4 text-green-500" />
                      </button>
                    )}
                    <button
                      onClick={() => handleCopyChain(chain)}
                      className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg"
                      title="Copy all"
                    >
                      <Copy className="w-4 h-4 text-gray-500" />
                    </button>
                    <button
                      onClick={() => handleDeleteChain(chain.id)}
                      className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-lg"
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>

                {/* Expanded Items */}
                {expandedChain === chain.id && (
                  <div className="px-3 pb-3 border-t border-gray-200 dark:border-gray-700 pt-2">
                    {chain.items.map((item, index) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 py-1.5 text-sm"
                      >
                        <span className="w-6 h-6 flex-shrink-0 flex items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 text-xs text-gray-500">
                          {index + 1}
                        </span>
                        <p className="flex-1 text-gray-700 dark:text-gray-300 truncate">
                          {item.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
