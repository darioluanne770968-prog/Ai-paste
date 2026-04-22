import React, { useState, useMemo } from 'react';
import { ArrowLeftRight, Copy, X } from 'lucide-react';
import { useStore, ClipboardItem } from '../store';

interface DiffComparePanelProps {
  items: ClipboardItem[];
  onClose: () => void;
}

interface DiffLine {
  type: 'same' | 'add' | 'remove' | 'modify';
  left: string;
  right: string;
  lineNum: { left: number | null; right: number | null };
}

export function DiffComparePanel({ items, onClose }: DiffComparePanelProps) {
  const [leftIndex, setLeftIndex] = useState(0);
  const [rightIndex, setRightIndex] = useState(Math.min(1, items.length - 1));
  const { copyToClipboard } = useStore();

  const leftItem = items[leftIndex];
  const rightItem = items[rightIndex];

  const diffLines = useMemo(() => {
    if (!leftItem || !rightItem) return [];

    const leftLines = leftItem.content.split('\n');
    const rightLines = rightItem.content.split('\n');
    const result: DiffLine[] = [];

    // Simple line-by-line diff algorithm
    const maxLines = Math.max(leftLines.length, rightLines.length);

    for (let i = 0; i < maxLines; i++) {
      const left = leftLines[i] ?? '';
      const right = rightLines[i] ?? '';

      if (i >= leftLines.length) {
        result.push({
          type: 'add',
          left: '',
          right,
          lineNum: { left: null, right: i + 1 },
        });
      } else if (i >= rightLines.length) {
        result.push({
          type: 'remove',
          left,
          right: '',
          lineNum: { left: i + 1, right: null },
        });
      } else if (left === right) {
        result.push({
          type: 'same',
          left,
          right,
          lineNum: { left: i + 1, right: i + 1 },
        });
      } else {
        result.push({
          type: 'modify',
          left,
          right,
          lineNum: { left: i + 1, right: i + 1 },
        });
      }
    }

    return result;
  }, [leftItem, rightItem]);

  const stats = useMemo(() => {
    return {
      same: diffLines.filter(l => l.type === 'same').length,
      add: diffLines.filter(l => l.type === 'add').length,
      remove: diffLines.filter(l => l.type === 'remove').length,
      modify: diffLines.filter(l => l.type === 'modify').length,
    };
  }, [diffLines]);

  const getLineClass = (type: DiffLine['type'], side: 'left' | 'right') => {
    switch (type) {
      case 'add':
        return side === 'right' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-gray-100 dark:bg-gray-800';
      case 'remove':
        return side === 'left' ? 'bg-red-100 dark:bg-red-900/30' : 'bg-gray-100 dark:bg-gray-800';
      case 'modify':
        return side === 'left'
          ? 'bg-yellow-100 dark:bg-yellow-900/30'
          : 'bg-blue-100 dark:bg-blue-900/30';
      default:
        return '';
    }
  };

  const swapSides = () => {
    setLeftIndex(rightIndex);
    setRightIndex(leftIndex);
  };

  if (items.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-gray-500">
        <ArrowLeftRight className="w-12 h-12 mb-4 opacity-50" />
        <p>Select at least 2 items to compare</p>
        <button
          onClick={onClose}
          className="mt-4 px-4 py-2 text-sm bg-gray-200 dark:bg-gray-700 rounded-lg"
        >
          Close
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Diff Compare
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Item Selectors */}
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <label className="text-xs text-gray-500 block mb-1">Left (Original)</label>
            <select
              value={leftIndex}
              onChange={(e) => setLeftIndex(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
            >
              {items.map((item, i) => (
                <option key={item.id} value={i}>
                  {item.content.substring(0, 50)}...
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={swapSides}
            className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg mt-4"
            title="Swap sides"
          >
            <ArrowLeftRight className="w-5 h-5 text-gray-500" />
          </button>

          <div className="flex-1">
            <label className="text-xs text-gray-500 block mb-1">Right (Modified)</label>
            <select
              value={rightIndex}
              onChange={(e) => setRightIndex(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
            >
              {items.map((item, i) => (
                <option key={item.id} value={i}>
                  {item.content.substring(0, 50)}...
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Stats */}
        <div className="flex gap-4 mt-3 text-xs">
          <span className="text-gray-500">{stats.same} same</span>
          <span className="text-green-600 dark:text-green-400">+{stats.add} added</span>
          <span className="text-red-600 dark:text-red-400">-{stats.remove} removed</span>
          <span className="text-yellow-600 dark:text-yellow-400">~{stats.modify} modified</span>
        </div>
      </div>

      {/* Diff View */}
      <div className="flex-1 overflow-auto">
        <div className="min-w-full">
          {diffLines.map((line, i) => (
            <div key={i} className="flex border-b border-gray-100 dark:border-gray-800">
              {/* Left Side */}
              <div className={`flex-1 flex ${getLineClass(line.type, 'left')}`}>
                <span className="w-10 px-2 py-1 text-xs text-gray-400 text-right border-r border-gray-200 dark:border-gray-700 flex-shrink-0">
                  {line.lineNum.left || ''}
                </span>
                <pre className="flex-1 px-2 py-1 text-xs text-gray-700 dark:text-gray-300 font-mono overflow-hidden whitespace-pre-wrap break-all">
                  {line.left || '\u00A0'}
                </pre>
              </div>

              {/* Divider */}
              <div className="w-px bg-gray-300 dark:bg-gray-600" />

              {/* Right Side */}
              <div className={`flex-1 flex ${getLineClass(line.type, 'right')}`}>
                <span className="w-10 px-2 py-1 text-xs text-gray-400 text-right border-r border-gray-200 dark:border-gray-700 flex-shrink-0">
                  {line.lineNum.right || ''}
                </span>
                <pre className="flex-1 px-2 py-1 text-xs text-gray-700 dark:text-gray-300 font-mono overflow-hidden whitespace-pre-wrap break-all">
                  {line.right || '\u00A0'}
                </pre>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-gray-200 dark:border-gray-700 flex gap-2">
        <button
          onClick={() => copyToClipboard(leftItem?.content || '')}
          className="flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
        >
          <Copy className="w-3 h-3" />
          Copy Left
        </button>
        <button
          onClick={() => copyToClipboard(rightItem?.content || '')}
          className="flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
        >
          <Copy className="w-3 h-3" />
          Copy Right
        </button>
      </div>
    </div>
  );
}
