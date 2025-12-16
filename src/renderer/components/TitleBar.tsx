import React from 'react';
import { Minus, X, Clipboard } from 'lucide-react';

export function TitleBar() {
  const handleMinimize = () => {
    window.electronAPI?.minimizeWindow();
  };

  const handleClose = () => {
    window.electronAPI?.hideWindow();
  };

  return (
    <div className="titlebar h-10 flex items-center justify-between px-3 bg-gray-100 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <div className="flex items-center gap-2">
        <Clipboard className="w-4 h-4 text-primary-500" />
        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">AI Paste</span>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={handleMinimize}
          className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          <Minus className="w-4 h-4 text-gray-500 dark:text-gray-400" />
        </button>
        <button
          onClick={handleClose}
          className="p-1.5 rounded hover:bg-red-100 dark:hover:bg-red-900 transition-colors group"
        >
          <X className="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-red-500" />
        </button>
      </div>
    </div>
  );
}
