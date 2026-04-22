import React, { useState, useEffect } from 'react';
import { Clipboard, X, Copy, Trash2, Edit2, Check, Save } from 'lucide-react';
import { useStore } from '../store';

interface ClipboardSlot {
  id: number;
  content: string;
  type: 'text' | 'image';
  timestamp: number;
  label?: string;
}

interface MultiClipboardPanelProps {
  onClose?: () => void;
}

export function MultiClipboardPanel({ onClose }: MultiClipboardPanelProps) {
  const [slots, setSlots] = useState<ClipboardSlot[]>([]);
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const { copyToClipboard, addToast, history } = useStore();

  useEffect(() => {
    loadSlots();
  }, []);

  const loadSlots = async () => {
    try {
      const data = await window.electronAPI?.getMultiClipboardSlots?.();
      if (data) {
        setSlots(data);
      } else {
        // Initialize with empty slots if API not available
        setSlots(Array.from({ length: 9 }, (_, i) => ({
          id: i + 1,
          content: '',
          type: 'text' as const,
          timestamp: 0,
        })));
      }
    } catch (error) {
      console.error('Failed to load slots:', error);
    }
  };

  const handleSetSlot = async (slotId: number, content: string) => {
    try {
      await window.electronAPI?.setMultiClipboardSlot?.(slotId, content);
      loadSlots();
      addToast(`Saved to slot ${slotId}`, 'success');
    } catch (error) {
      console.error('Failed to set slot:', error);
    }
  };

  const handleCopySlot = async (slot: ClipboardSlot) => {
    if (!slot.content) {
      addToast('Slot is empty', 'info');
      return;
    }
    await copyToClipboard(slot.content);
  };

  const handleClearSlot = async (slotId: number) => {
    try {
      await window.electronAPI?.clearMultiClipboardSlot?.(slotId);
      loadSlots();
      addToast(`Cleared slot ${slotId}`, 'info');
    } catch (error) {
      console.error('Failed to clear slot:', error);
    }
  };

  const handleSetLabel = async (slotId: number) => {
    if (editingSlot === slotId) {
      // Save label
      try {
        const slot = slots.find(s => s.id === slotId);
        if (slot) {
          await window.electronAPI?.setMultiClipboardSlot?.(slotId, slot.content, slot.type, editLabel);
          loadSlots();
        }
      } catch (error) {
        console.error('Failed to set label:', error);
      }
      setEditingSlot(null);
      setEditLabel('');
    } else {
      // Start editing
      const slot = slots.find(s => s.id === slotId);
      setEditingSlot(slotId);
      setEditLabel(slot?.label || '');
    }
  };

  const handleDragStart = (e: React.DragEvent, item: any) => {
    e.dataTransfer.setData('text/plain', item.content);
    e.dataTransfer.setData('application/json', JSON.stringify({ source: 'history', id: item.id }));
  };

  const handleDrop = (e: React.DragEvent, slotId: number) => {
    e.preventDefault();
    const content = e.dataTransfer.getData('text/plain');
    if (content) {
      handleSetSlot(slotId, content);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clipboard className="w-5 h-5 text-primary-500" />
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
            Multi-Clipboard
          </h2>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        )}
      </div>

      {/* Info */}
      <div className="px-4 py-2 bg-gray-50 dark:bg-gray-800 text-xs text-gray-500 border-b border-gray-200 dark:border-gray-700">
        Use Cmd/Ctrl + Shift + (1-9) to paste from slots. Drag items from history to save.
      </div>

      {/* Slots Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-3 gap-3">
          {slots.map((slot) => (
            <div
              key={slot.id}
              onDrop={(e) => handleDrop(e, slot.id)}
              onDragOver={handleDragOver}
              className={`relative p-3 rounded-lg border-2 border-dashed transition-colors ${
                slot.content
                  ? 'border-primary-300 dark:border-primary-700 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800'
              }`}
            >
              {/* Slot Number */}
              <div className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-primary-500 text-white text-xs flex items-center justify-center font-bold">
                {slot.id}
              </div>

              {/* Label */}
              <div className="mb-2 flex items-center gap-1">
                {editingSlot === slot.id ? (
                  <input
                    type="text"
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    placeholder="Label..."
                    className="flex-1 text-xs px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
                    autoFocus
                    onKeyPress={(e) => e.key === 'Enter' && handleSetLabel(slot.id)}
                  />
                ) : (
                  <span className="flex-1 text-xs text-gray-500 truncate">
                    {slot.label || `Slot ${slot.id}`}
                  </span>
                )}
                <button
                  onClick={() => handleSetLabel(slot.id)}
                  className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
                >
                  {editingSlot === slot.id ? (
                    <Check className="w-3 h-3 text-green-500" />
                  ) : (
                    <Edit2 className="w-3 h-3 text-gray-400" />
                  )}
                </button>
              </div>

              {/* Content */}
              <div className="min-h-[60px] mb-2">
                {slot.content ? (
                  <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-3 break-words">
                    {slot.content}
                  </p>
                ) : (
                  <p className="text-sm text-gray-400 text-center py-4">
                    Drop here or click to add
                  </p>
                )}
              </div>

              {/* Actions */}
              {slot.content && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleCopySlot(slot)}
                    className="flex-1 flex items-center justify-center gap-1 px-2 py-1 text-xs bg-primary-500 text-white rounded hover:bg-primary-600 transition-colors"
                  >
                    <Copy className="w-3 h-3" />
                    Copy
                  </button>
                  <button
                    onClick={() => handleClearSlot(slot.id)}
                    className="p-1 text-gray-500 hover:text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Timestamp */}
              {slot.timestamp > 0 && (
                <p className="text-xs text-gray-400 mt-1 text-center">
                  {new Date(slot.timestamp).toLocaleTimeString()}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Recent History for Drag */}
      <div className="border-t border-gray-200 dark:border-gray-700 p-4">
        <p className="text-xs text-gray-500 mb-2">Recent items (drag to slot):</p>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {history.slice(0, 6).map((item) => (
            <div
              key={item.id}
              draggable
              onDragStart={(e) => handleDragStart(e, item)}
              className="flex-shrink-0 w-32 p-2 bg-gray-100 dark:bg-gray-800 rounded-lg cursor-grab active:cursor-grabbing border border-gray-200 dark:border-gray-700 hover:border-primary-300"
            >
              <p className="text-xs text-gray-700 dark:text-gray-300 line-clamp-2">
                {item.content}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
