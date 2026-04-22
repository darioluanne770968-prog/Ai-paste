import React, { useState, useEffect } from 'react';
import { Save, Upload, Download, Key, Keyboard, Moon, Sun, Monitor, Cloud, CloudOff } from 'lucide-react';
import { useStore, Settings } from '../store';
import { LicenseSettings } from './LicenseSettings';

export function SettingsPanel() {
  const { settings, saveSettings, addToast } = useStore();
  const [localSettings, setLocalSettings] = useState<Settings>(settings);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleSave = async () => {
    await saveSettings(localSettings);
  };

  const handleSync = async (direction: 'upload' | 'download') => {
    setIsSyncing(true);
    try {
      const result = direction === 'upload'
        ? await window.electronAPI?.syncUpload()
        : await window.electronAPI?.syncDownload();

      if (result?.success) {
        addToast(result.message, 'success');
      } else {
        addToast(result?.message || 'Sync failed', 'error');
      }
    } catch (error) {
      addToast(`Sync failed: ${error}`, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const themeOptions = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-6">Settings</h2>

      <div className="space-y-6 max-w-2xl">
        {/* License */}
        <LicenseSettings />
        {/* Appearance */}
        <section>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
            <Moon className="w-4 h-4" />
            Appearance
          </h3>
          <div className="flex gap-2">
            {themeOptions.map(option => {
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  onClick={() => setLocalSettings({ ...localSettings, theme: option.id as Settings['theme'] })}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg border transition-colors ${
                    localSettings.theme === option.id
                      ? 'bg-primary-100 dark:bg-primary-900 border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300'
                      : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-primary-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Keyboard Shortcut */}
        <section>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
            <Keyboard className="w-4 h-4" />
            Keyboard Shortcut
          </h3>
          <input
            type="text"
            value={localSettings.shortcut}
            onChange={(e) => setLocalSettings({ ...localSettings, shortcut: e.target.value })}
            placeholder="CommandOrControl+Shift+V"
            className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
          />
          <p className="text-xs text-gray-500 mt-1">
            Use: CommandOrControl, Shift, Alt, and letter keys (e.g., CommandOrControl+Shift+V)
          </p>
        </section>

        {/* AI Provider */}
        <section>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
            <Key className="w-4 h-4" />
            AI Provider
          </h3>
          <div className="space-y-3">
            <select
              value={localSettings.apiProvider}
              onChange={(e) => setLocalSettings({ ...localSettings, apiProvider: e.target.value as Settings['apiProvider'] })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
            >
              <option value="openai">OpenAI (GPT-4)</option>
              <option value="anthropic">Anthropic (Claude)</option>
            </select>

            <div>
              <label className="block text-xs text-gray-500 mb-1">API Key</label>
              <input
                type="password"
                value={localSettings.apiKey}
                onChange={(e) => setLocalSettings({ ...localSettings, apiKey: e.target.value })}
                placeholder="Enter your API key"
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>
          </div>
        </section>

        {/* History Settings */}
        <section>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            History Settings
          </h3>
          <div>
            <label className="block text-xs text-gray-500 mb-1">Max History Items</label>
            <input
              type="number"
              min="10"
              max="1000"
              value={localSettings.maxHistoryItems}
              onChange={(e) => setLocalSettings({ ...localSettings, maxHistoryItems: parseInt(e.target.value) || 100 })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>
        </section>

        {/* Sync Settings */}
        <section>
          <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center gap-2">
            {localSettings.syncEnabled ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
            Cloud Sync
          </h3>
          <div className="space-y-3">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={localSettings.syncEnabled}
                onChange={(e) => setLocalSettings({ ...localSettings, syncEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Enable cloud sync</span>
            </label>

            {localSettings.syncEnabled && (
              <>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Sync Encryption Key</label>
                  <input
                    type="password"
                    value={localSettings.syncKey || ''}
                    onChange={(e) => setLocalSettings({ ...localSettings, syncKey: e.target.value })}
                    placeholder="Enter encryption key for sync"
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => handleSync('upload')}
                    disabled={isSyncing}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
                  >
                    <Upload className="w-4 h-4" />
                    Upload
                  </button>
                  <button
                    onClick={() => handleSync('download')}
                    disabled={isSyncing}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Auto Start */}
        <section>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={localSettings.autoStart}
              onChange={(e) => setLocalSettings({ ...localSettings, autoStart: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">Launch at startup</span>
          </label>
        </section>

        {/* Save Button */}
        <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleSave}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium"
          >
            <Save className="w-4 h-4" />
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
}
