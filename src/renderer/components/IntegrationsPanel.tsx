import React, { useState, useEffect } from 'react';
import { Save, Plus, Trash2, Play, Link, Database, FileText, Terminal, ToggleLeft, ToggleRight, X, ChevronDown, ChevronUp, Check, AlertTriangle } from 'lucide-react';

interface IntegrationConfig {
  notion?: {
    apiKey: string;
    databaseId: string;
    enabled: boolean;
  };
  obsidian?: {
    vaultPath: string;
    folder: string;
    enabled: boolean;
  };
  raycast?: {
    enabled: boolean;
  };
  alfred?: {
    enabled: boolean;
  };
}

interface WebhookConfig {
  id: string;
  name: string;
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH';
  headers?: Record<string, string>;
  bodyTemplate?: string;
  events: string[];
  enabled: boolean;
}

const WEBHOOK_EVENTS = [
  { id: 'copy', name: 'Copy', description: 'When content is copied' },
  { id: 'paste', name: 'Paste', description: 'When content is pasted' },
  { id: 'favorite', name: 'Favorite', description: 'When item is favorited' },
  { id: 'delete', name: 'Delete', description: 'When item is deleted' },
  { id: 'ai_process', name: 'AI Process', description: 'When AI processes content' },
  { id: 'rule_trigger', name: 'Rule Trigger', description: 'When automation rule triggers' },
];

export function IntegrationsPanel() {
  const [integrations, setIntegrations] = useState<IntegrationConfig>({});
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>([]);
  const [editingWebhook, setEditingWebhook] = useState<WebhookConfig | null>(null);
  const [activeTab, setActiveTab] = useState<'integrations' | 'webhooks'>('integrations');
  const [testResult, setTestResult] = useState<{ type: string; success: boolean; error?: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const integrationsData = await window.electronAPI?.getIntegrations?.() || {};
    const webhooksData = await window.electronAPI?.getWebhooks?.() || [];
    setIntegrations(integrationsData);
    setWebhooks(webhooksData);
  };

  const saveIntegrations = async () => {
    setSaving(true);
    await window.electronAPI?.saveIntegrations?.(integrations);
    setSaving(false);
    setTestResult({ type: 'save', success: true });
    setTimeout(() => setTestResult(null), 2000);
  };

  const testIntegration = async (type: string) => {
    setTestResult({ type, success: false });
    const result = await window.electronAPI?.testIntegration?.(type);
    setTestResult({ type, ...result });
    setTimeout(() => setTestResult(null), 3000);
  };

  const saveWebhook = async () => {
    if (!editingWebhook) return;
    await window.electronAPI?.saveWebhook?.(editingWebhook);
    await loadData();
    setEditingWebhook(null);
  };

  const deleteWebhook = async (id: string) => {
    await window.electronAPI?.deleteWebhook?.(id);
    await loadData();
  };

  const testWebhook = async (id: string) => {
    const result = await window.electronAPI?.testWebhook?.(id);
    setTestResult({ type: `webhook-${id}`, ...result });
    setTimeout(() => setTestResult(null), 3000);
  };

  const createNewWebhook = () => {
    setEditingWebhook({
      id: `webhook-${Date.now()}`,
      name: 'New Webhook',
      url: '',
      method: 'POST',
      events: ['copy'],
      enabled: true,
    });
  };

  // Webhook Editor
  if (editingWebhook) {
    return (
      <div className="flex-1 flex flex-col p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-800 dark:text-white">
            {webhooks.find(w => w.id === editingWebhook.id) ? 'Edit Webhook' : 'New Webhook'}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setEditingWebhook(null)}
              className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              Cancel
            </button>
            <button
              onClick={saveWebhook}
              className="px-3 py-1.5 text-sm bg-primary-500 text-white rounded hover:bg-primary-600 flex items-center gap-1"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
              <input
                type="text"
                value={editingWebhook.name}
                onChange={(e) => setEditingWebhook({ ...editingWebhook, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Method</label>
              <select
                value={editingWebhook.method}
                onChange={(e) => setEditingWebhook({ ...editingWebhook, method: e.target.value as any })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">URL</label>
            <input
              type="url"
              value={editingWebhook.url}
              onChange={(e) => setEditingWebhook({ ...editingWebhook, url: e.target.value })}
              placeholder="https://example.com/webhook"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Events</label>
            <div className="flex flex-wrap gap-2">
              {WEBHOOK_EVENTS.map(event => (
                <label key={event.id} className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600">
                  <input
                    type="checkbox"
                    checked={editingWebhook.events.includes(event.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setEditingWebhook({ ...editingWebhook, events: [...editingWebhook.events, event.id] });
                      } else {
                        setEditingWebhook({ ...editingWebhook, events: editingWebhook.events.filter(ev => ev !== event.id) });
                      }
                    }}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{event.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Body Template (JSON)
              <span className="text-xs text-gray-500 ml-2">Use {'{{content}}'}, {'{{timestamp}}'}, {'{{type}}'}</span>
            </label>
            <textarea
              value={editingWebhook.bodyTemplate || ''}
              onChange={(e) => setEditingWebhook({ ...editingWebhook, bodyTemplate: e.target.value })}
              placeholder='{"content": "{{content}}", "time": "{{timestamp}}"}'
              className="w-full h-24 px-3 py-2 text-sm font-mono border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-none"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col p-4 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-medium text-gray-800 dark:text-white flex items-center gap-2">
          <Link className="w-5 h-5" />
          Integrations
        </h2>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 border-b border-gray-200 dark:border-gray-700">
        <button
          onClick={() => setActiveTab('integrations')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
            activeTab === 'integrations'
              ? 'border-primary-500 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          Services
        </button>
        <button
          onClick={() => setActiveTab('webhooks')}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
            activeTab === 'webhooks'
              ? 'border-primary-500 text-primary-600 dark:text-primary-400'
              : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
          }`}
        >
          Webhooks ({webhooks.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'integrations' ? (
          <div className="space-y-4">
            {/* Notion */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                  <h3 className="font-medium text-gray-800 dark:text-white">Notion</h3>
                </div>
                <button
                  onClick={() => setIntegrations({
                    ...integrations,
                    notion: { ...integrations.notion, enabled: !integrations.notion?.enabled } as any
                  })}
                >
                  {integrations.notion?.enabled ? (
                    <ToggleRight className="w-6 h-6 text-green-500" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-400" />
                  )}
                </button>
              </div>
              <div className="space-y-3">
                <input
                  type="password"
                  placeholder="API Key (secret_...)"
                  value={integrations.notion?.apiKey || ''}
                  onChange={(e) => setIntegrations({
                    ...integrations,
                    notion: { ...integrations.notion, apiKey: e.target.value, enabled: integrations.notion?.enabled || false, databaseId: integrations.notion?.databaseId || '' }
                  })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Database ID"
                  value={integrations.notion?.databaseId || ''}
                  onChange={(e) => setIntegrations({
                    ...integrations,
                    notion: { ...integrations.notion, databaseId: e.target.value, enabled: integrations.notion?.enabled || false, apiKey: integrations.notion?.apiKey || '' }
                  })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
                <button
                  onClick={() => testIntegration('notion')}
                  disabled={!integrations.notion?.enabled}
                  className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50"
                >
                  Test Connection
                </button>
              </div>
            </div>

            {/* Obsidian */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  <h3 className="font-medium text-gray-800 dark:text-white">Obsidian</h3>
                </div>
                <button
                  onClick={() => setIntegrations({
                    ...integrations,
                    obsidian: { ...integrations.obsidian, enabled: !integrations.obsidian?.enabled } as any
                  })}
                >
                  {integrations.obsidian?.enabled ? (
                    <ToggleRight className="w-6 h-6 text-green-500" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-gray-400" />
                  )}
                </button>
              </div>
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Vault Path (e.g., /Users/you/Documents/Obsidian)"
                  value={integrations.obsidian?.vaultPath || ''}
                  onChange={(e) => setIntegrations({
                    ...integrations,
                    obsidian: { ...integrations.obsidian, vaultPath: e.target.value, enabled: integrations.obsidian?.enabled || false, folder: integrations.obsidian?.folder || '' }
                  })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Folder (e.g., Clips)"
                  value={integrations.obsidian?.folder || ''}
                  onChange={(e) => setIntegrations({
                    ...integrations,
                    obsidian: { ...integrations.obsidian, folder: e.target.value, enabled: integrations.obsidian?.enabled || false, vaultPath: integrations.obsidian?.vaultPath || '' }
                  })}
                  className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
                <button
                  onClick={() => testIntegration('obsidian')}
                  disabled={!integrations.obsidian?.enabled}
                  className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50"
                >
                  Test Connection
                </button>
              </div>
            </div>

            {/* Raycast / Alfred */}
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  <h3 className="font-medium text-gray-800 dark:text-white">Launcher Integration</h3>
                </div>
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={integrations.raycast?.enabled || false}
                    onChange={(e) => setIntegrations({
                      ...integrations,
                      raycast: { enabled: e.target.checked }
                    })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Raycast</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={integrations.alfred?.enabled || false}
                    onChange={(e) => setIntegrations({
                      ...integrations,
                      alfred: { enabled: e.target.checked }
                    })}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300">Alfred</span>
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-2">Deep link: aipaste://action</p>
            </div>

            <button
              onClick={saveIntegrations}
              disabled={saving}
              className="w-full py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Integrations'}
            </button>

            {testResult && (
              <div className={`p-3 rounded-lg ${testResult.success ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
                <p className={`text-sm flex items-center gap-1 ${testResult.success ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'}`}>
                  {testResult.success ? <Check className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  {testResult.success ? 'Success!' : testResult.error || 'Failed'}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <button
              onClick={createNewWebhook}
              className="w-full py-2 border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 rounded-lg hover:border-primary-500 hover:text-primary-500 flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Webhook
            </button>

            {webhooks.map(webhook => (
              <div
                key={webhook.id}
                className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${webhook.enabled ? 'bg-green-500' : 'bg-gray-400'}`} />
                    <div>
                      <h3 className="font-medium text-gray-800 dark:text-white">{webhook.name}</h3>
                      <p className="text-xs text-gray-500 truncate max-w-xs">{webhook.url}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded">{webhook.method}</span>
                    <button
                      onClick={() => setEditingWebhook(webhook)}
                      className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => testWebhook(webhook.id)}
                      className="p-1.5 text-gray-400 hover:text-primary-500"
                    >
                      <Play className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteWebhook(webhook.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <div className="flex gap-1 mt-2">
                  {webhook.events.map(event => (
                    <span key={event} className="text-xs px-1.5 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
                      {event}
                    </span>
                  ))}
                </div>
              </div>
            ))}

            {webhooks.length === 0 && (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Link className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No webhooks configured.</p>
                <p className="text-sm mt-1">Add webhooks to send events to external services.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
