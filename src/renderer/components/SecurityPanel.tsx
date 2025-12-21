import React, { useState, useEffect } from 'react';
import { Shield, Eye, EyeOff, Server, Lock, Unlock, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';

interface SecurityConfig {
  localAIEnabled: boolean;
  localAIEndpoint?: string;
  localAIModel?: string;
  e2eEncryptionEnabled: boolean;
  incognitoMode: boolean;
  autoDeleteSensitive: boolean;
  sensitiveRetentionMs: number;
  appWhitelist: string[];
  appBlacklist: string[];
}

interface SensitivePattern {
  id: string;
  name: string;
  action: string;
  enabled: boolean;
}

export function SecurityPanel() {
  const [config, setConfig] = useState<SecurityConfig>({
    localAIEnabled: false,
    localAIEndpoint: 'http://localhost:11434',
    localAIModel: 'llama3.2',
    e2eEncryptionEnabled: false,
    incognitoMode: false,
    autoDeleteSensitive: true,
    sensitiveRetentionMs: 300000,
    appWhitelist: [],
    appBlacklist: [],
  });

  const [patterns, setPatterns] = useState<SensitivePattern[]>([]);
  const [localAIStatus, setLocalAIStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking');
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [encryptionPassword, setEncryptionPassword] = useState('');

  useEffect(() => {
    loadConfig();
    loadPatterns();
  }, []);

  useEffect(() => {
    if (config.localAIEnabled) {
      checkLocalAI();
    }
  }, [config.localAIEnabled, config.localAIEndpoint]);

  const loadConfig = async () => {
    const data = await window.electronAPI?.getSecurityConfig?.();
    if (data) setConfig(data);
  };

  const loadPatterns = async () => {
    const data = await window.electronAPI?.getSensitivePatterns?.();
    if (data) setPatterns(data);
  };

  const saveConfig = async () => {
    await window.electronAPI?.saveSecurityConfig?.(config);
  };

  const checkLocalAI = async () => {
    setLocalAIStatus('checking');
    try {
      const connected = await window.electronAPI?.testLocalAI?.(config.localAIEndpoint);
      setLocalAIStatus(connected ? 'connected' : 'disconnected');

      if (connected) {
        const models = await window.electronAPI?.getLocalAIModels?.(config.localAIEndpoint);
        setAvailableModels(models || []);
      }
    } catch {
      setLocalAIStatus('disconnected');
    }
  };

  const toggleIncognito = async () => {
    const newValue = !config.incognitoMode;
    setConfig({ ...config, incognitoMode: newValue });
    await window.electronAPI?.setIncognitoMode?.(newValue);
  };

  const enableEncryption = async () => {
    if (!encryptionPassword) return;
    await window.electronAPI?.enableEncryption?.(encryptionPassword);
    setConfig({ ...config, e2eEncryptionEnabled: true });
    setEncryptionPassword('');
  };

  const togglePattern = async (id: string, enabled: boolean) => {
    await window.electronAPI?.toggleSensitivePattern?.(id, enabled);
    setPatterns(patterns.map(p => p.id === id ? { ...p, enabled } : p));
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="w-5 h-5 text-primary-500" />
        <h2 className="text-lg font-medium text-gray-800 dark:text-white">Privacy & Security</h2>
      </div>

      {/* Incognito Mode */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {config.incognitoMode ? (
              <EyeOff className="w-5 h-5 text-purple-500" />
            ) : (
              <Eye className="w-5 h-5 text-gray-400" />
            )}
            <div>
              <h3 className="font-medium text-gray-800 dark:text-white">Incognito Mode</h3>
              <p className="text-sm text-gray-500">Clipboard history won't be saved</p>
            </div>
          </div>
          <button
            onClick={toggleIncognito}
            className={`relative w-12 h-6 rounded-full transition-colors ${
              config.incognitoMode ? 'bg-purple-500' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <span
              className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                config.incognitoMode ? 'left-7' : 'left-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Local AI */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Server className="w-5 h-5 text-blue-500" />
            <div>
              <h3 className="font-medium text-gray-800 dark:text-white">Local AI (Ollama)</h3>
              <p className="text-sm text-gray-500">Process data locally for privacy</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {localAIStatus === 'checking' && (
              <RefreshCw className="w-4 h-4 text-gray-400 animate-spin" />
            )}
            {localAIStatus === 'connected' && (
              <CheckCircle className="w-4 h-4 text-green-500" />
            )}
            {localAIStatus === 'disconnected' && (
              <AlertTriangle className="w-4 h-4 text-yellow-500" />
            )}
            <button
              onClick={() => setConfig({ ...config, localAIEnabled: !config.localAIEnabled })}
              className={`relative w-12 h-6 rounded-full transition-colors ${
                config.localAIEnabled ? 'bg-blue-500' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span
                className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  config.localAIEnabled ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>
        </div>

        {config.localAIEnabled && (
          <div className="space-y-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            <div>
              <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">Endpoint</label>
              <input
                type="text"
                value={config.localAIEndpoint || ''}
                onChange={(e) => setConfig({ ...config, localAIEndpoint: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                placeholder="http://localhost:11434"
              />
            </div>

            <div>
              <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">Model</label>
              <select
                value={config.localAIModel || ''}
                onChange={(e) => setConfig({ ...config, localAIModel: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              >
                {availableModels.length > 0 ? (
                  availableModels.map(model => (
                    <option key={model} value={model}>{model}</option>
                  ))
                ) : (
                  <option value="llama3.2">llama3.2</option>
                )}
              </select>
            </div>

            <button
              onClick={checkLocalAI}
              className="text-sm text-primary-500 hover:text-primary-600"
            >
              Test Connection
            </button>
          </div>
        )}
      </div>

      {/* Encryption */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {config.e2eEncryptionEnabled ? (
              <Lock className="w-5 h-5 text-green-500" />
            ) : (
              <Unlock className="w-5 h-5 text-gray-400" />
            )}
            <div>
              <h3 className="font-medium text-gray-800 dark:text-white">End-to-End Encryption</h3>
              <p className="text-sm text-gray-500">Encrypt all synced data</p>
            </div>
          </div>
          {config.e2eEncryptionEnabled && (
            <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs rounded">
              Enabled
            </span>
          )}
        </div>

        {!config.e2eEncryptionEnabled && (
          <div className="flex gap-2 pt-3 border-t border-gray-200 dark:border-gray-700">
            <input
              type="password"
              value={encryptionPassword}
              onChange={(e) => setEncryptionPassword(e.target.value)}
              placeholder="Enter encryption password"
              className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
            />
            <button
              onClick={enableEncryption}
              className="px-4 py-2 bg-primary-500 text-white text-sm rounded hover:bg-primary-600"
            >
              Enable
            </button>
          </div>
        )}
      </div>

      {/* Sensitive Data Protection */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 space-y-4">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-500" />
          <div>
            <h3 className="font-medium text-gray-800 dark:text-white">Sensitive Data Protection</h3>
            <p className="text-sm text-gray-500">Auto-detect and protect sensitive content</p>
          </div>
        </div>

        <div className="space-y-2">
          {patterns.map(pattern => (
            <div key={pattern.id} className="flex items-center justify-between py-2">
              <div>
                <span className="text-sm text-gray-700 dark:text-gray-300">{pattern.name}</span>
                <span className="ml-2 text-xs text-gray-400 capitalize">({pattern.action})</span>
              </div>
              <button
                onClick={() => togglePattern(pattern.id, !pattern.enabled)}
                className={`relative w-10 h-5 rounded-full transition-colors ${
                  pattern.enabled ? 'bg-green-500' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
                    pattern.enabled ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={config.autoDeleteSensitive}
              onChange={(e) => setConfig({ ...config, autoDeleteSensitive: e.target.checked })}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Auto-delete sensitive content after{' '}
              <select
                value={config.sensitiveRetentionMs}
                onChange={(e) => setConfig({ ...config, sensitiveRetentionMs: parseInt(e.target.value) })}
                className="px-2 py-1 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white text-sm"
              >
                <option value={60000}>1 minute</option>
                <option value={300000}>5 minutes</option>
                <option value={900000}>15 minutes</option>
                <option value={3600000}>1 hour</option>
              </select>
            </span>
          </label>
        </div>
      </div>

      {/* Save Button */}
      <button
        onClick={saveConfig}
        className="w-full py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium"
      >
        Save Settings
      </button>
    </div>
  );
}
