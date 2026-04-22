import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit2, Save, X, Play, ToggleLeft, ToggleRight, ChevronDown, ChevronUp, Zap, AlertTriangle } from 'lucide-react';

interface RuleCondition {
  type: string;
  operator: string;
  value: any;
  caseSensitive?: boolean;
}

interface RuleAction {
  type: string;
  config: Record<string, any>;
  delay?: number;
}

interface AutomationRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  conditions: RuleCondition[];
  actions: RuleAction[];
  priority: number;
  createdAt: number;
  lastTriggered?: number;
  triggerCount: number;
}

const CONDITION_TYPES = [
  { id: 'content', name: 'Content', description: 'Match clipboard content' },
  { id: 'contentType', name: 'Content Type', description: 'text, code, json, link, etc.' },
  { id: 'contentLength', name: 'Content Length', description: 'Number of characters' },
  { id: 'sourceApp', name: 'Source App', description: 'Application name' },
  { id: 'language', name: 'Language', description: 'Detected language' },
  { id: 'containsSensitive', name: 'Contains Sensitive', description: 'Has passwords/keys' },
  { id: 'timeOfDay', name: 'Time of Day', description: 'Hour (0-23)' },
  { id: 'dayOfWeek', name: 'Day of Week', description: 'Day (0-6)' },
];

const OPERATORS = [
  { id: 'equals', name: '=' },
  { id: 'notEquals', name: '!=' },
  { id: 'contains', name: 'contains' },
  { id: 'notContains', name: 'not contains' },
  { id: 'startsWith', name: 'starts with' },
  { id: 'endsWith', name: 'ends with' },
  { id: 'matches', name: 'matches (regex)' },
  { id: 'greaterThan', name: '>' },
  { id: 'lessThan', name: '<' },
];

const ACTION_TYPES = [
  { id: 'translate', name: 'Translate', icon: '🌐', config: ['targetLang'] },
  { id: 'rewrite', name: 'Rewrite', icon: '✏️', config: ['style'] },
  { id: 'format', name: 'Format', icon: '📄', config: ['format'] },
  { id: 'addTag', name: 'Add Tag', icon: '🏷️', config: ['tag'] },
  { id: 'addToFavorites', name: 'Add to Favorites', icon: '⭐', config: [] },
  { id: 'notify', name: 'Send Notification', icon: '🔔', config: ['message', 'type'] },
  { id: 'mask', name: 'Mask Content', icon: '🔒', config: ['patterns'] },
  { id: 'delete', name: 'Delete', icon: '🗑️', config: [] },
  { id: 'runPipeline', name: 'Run Pipeline', icon: '⚡', config: ['pipelineId'] },
  { id: 'sendWebhook', name: 'Send Webhook', icon: '🔗', config: ['url'] },
];

export function AutomationRulesPanel() {
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [editing, setEditing] = useState<AutomationRule | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [testInput, setTestInput] = useState('');
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    loadRules();
  }, []);

  const loadRules = async () => {
    const data = await window.electronAPI?.getAutomationRules?.() || [];
    setRules(data);
  };

  const createNewRule = () => {
    const newRule: AutomationRule = {
      id: `rule-${Date.now()}`,
      name: 'New Rule',
      description: '',
      enabled: true,
      conditions: [],
      actions: [],
      priority: 50,
      createdAt: Date.now(),
      triggerCount: 0,
    };
    setEditing(newRule);
  };

  const saveRule = async () => {
    if (!editing) return;
    await window.electronAPI?.saveAutomationRule?.(editing);
    await loadRules();
    setEditing(null);
  };

  const deleteRule = async (id: string) => {
    await window.electronAPI?.deleteAutomationRule?.(id);
    await loadRules();
  };

  const toggleRule = async (id: string, enabled: boolean) => {
    await window.electronAPI?.toggleAutomationRule?.(id, enabled);
    await loadRules();
  };

  const testRule = async (id: string) => {
    if (!testInput) return;
    setTesting(true);
    try {
      const result = await window.electronAPI?.testAutomationRule?.(id, testInput);
      setTestResult(result);
    } catch (e) {
      setTestResult({ error: String(e) });
    }
    setTesting(false);
  };

  const addCondition = () => {
    if (!editing) return;
    const newCondition: RuleCondition = {
      type: 'content',
      operator: 'contains',
      value: '',
    };
    setEditing({
      ...editing,
      conditions: [...editing.conditions, newCondition],
    });
  };

  const updateCondition = (index: number, updates: Partial<RuleCondition>) => {
    if (!editing) return;
    const newConditions = [...editing.conditions];
    newConditions[index] = { ...newConditions[index], ...updates };
    setEditing({ ...editing, conditions: newConditions });
  };

  const removeCondition = (index: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      conditions: editing.conditions.filter((_, i) => i !== index),
    });
  };

  const addAction = (type: string) => {
    if (!editing) return;
    const newAction: RuleAction = {
      type,
      config: {},
    };
    setEditing({
      ...editing,
      actions: [...editing.actions, newAction],
    });
  };

  const updateAction = (index: number, updates: Partial<RuleAction>) => {
    if (!editing) return;
    const newActions = [...editing.actions];
    newActions[index] = { ...newActions[index], ...updates };
    setEditing({ ...editing, actions: newActions });
  };

  const removeAction = (index: number) => {
    if (!editing) return;
    setEditing({
      ...editing,
      actions: editing.actions.filter((_, i) => i !== index),
    });
  };

  // Editor View
  if (editing) {
    return (
      <div className="flex-1 flex flex-col p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-800 dark:text-white">
            {editing.triggerCount === 0 && !rules.find(r => r.id === editing.id) ? 'New Rule' : 'Edit Rule'}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(null)}
              className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              Cancel
            </button>
            <button
              onClick={saveRule}
              className="px-3 py-1.5 text-sm bg-primary-500 text-white rounded hover:bg-primary-600 flex items-center gap-1"
            >
              <Save className="w-4 h-4" />
              Save
            </button>
          </div>
        </div>

        <div className="space-y-4 overflow-y-auto flex-1">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
              <input
                type="text"
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Priority (1-100)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={editing.priority}
                onChange={(e) => setEditing({ ...editing, priority: parseInt(e.target.value) || 50 })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <input
              type="text"
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>

          {/* Conditions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Conditions (ALL must match)
              </label>
              <button
                onClick={addCondition}
                className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
              >
                + Add Condition
              </button>
            </div>
            <div className="space-y-2">
              {editing.conditions.map((condition, index) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <select
                    value={condition.type}
                    onChange={(e) => updateCondition(index, { type: e.target.value })}
                    className="px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  >
                    {CONDITION_TYPES.map(ct => (
                      <option key={ct.id} value={ct.id}>{ct.name}</option>
                    ))}
                  </select>
                  <select
                    value={condition.operator}
                    onChange={(e) => updateCondition(index, { operator: e.target.value })}
                    className="px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  >
                    {OPERATORS.map(op => (
                      <option key={op.id} value={op.id}>{op.name}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={String(condition.value)}
                    onChange={(e) => updateCondition(index, { value: e.target.value })}
                    placeholder="Value"
                    className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                  />
                  <button
                    onClick={() => removeCondition(index)}
                    className="p-1 text-gray-400 hover:text-red-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {editing.conditions.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-2">
                  No conditions - rule will match all content
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Actions (executed in order)
            </label>
            <div className="space-y-2 mb-3">
              {editing.actions.map((action, index) => {
                const actionType = ACTION_TYPES.find(at => at.id === action.type);
                return (
                  <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded-lg">
                    <span className="text-lg">{actionType?.icon}</span>
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{actionType?.name}</span>
                    {actionType?.config.map(configKey => (
                      <input
                        key={configKey}
                        type="text"
                        value={action.config[configKey] || ''}
                        onChange={(e) => updateAction(index, { config: { ...action.config, [configKey]: e.target.value } })}
                        placeholder={configKey}
                        className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                      />
                    ))}
                    <button
                      onClick={() => removeAction(index)}
                      className="p-1 text-gray-400 hover:text-red-500"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-2">
              {ACTION_TYPES.map(action => (
                <button
                  key={action.id}
                  onClick={() => addAction(action.id)}
                  className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center gap-1"
                >
                  <span>{action.icon}</span>
                  <span>{action.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // List View
  return (
    <div className="flex-1 flex flex-col p-4 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-medium text-gray-800 dark:text-white flex items-center gap-2">
          <Zap className="w-5 h-5" />
          Automation Rules
        </h2>
        <button
          onClick={createNewRule}
          className="flex items-center gap-1 px-3 py-1.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm"
        >
          <Plus className="w-4 h-4" />
          New Rule
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2">
        {rules.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <Zap className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No automation rules yet.</p>
            <p className="text-sm mt-1">Create rules to automate clipboard actions.</p>
          </div>
        ) : (
          rules.map(rule => (
            <div
              key={rule.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
            >
              <div
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-750"
                onClick={() => setExpandedId(expandedId === rule.id ? null : rule.id)}
              >
                <div className="flex items-center gap-3">
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleRule(rule.id, !rule.enabled); }}
                    className="text-gray-400"
                  >
                    {rule.enabled ? (
                      <ToggleRight className="w-6 h-6 text-green-500" />
                    ) : (
                      <ToggleLeft className="w-6 h-6" />
                    )}
                  </button>
                  <div>
                    <h3 className={`font-medium ${rule.enabled ? 'text-gray-800 dark:text-white' : 'text-gray-400'}`}>
                      {rule.name}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {rule.conditions.length} conditions, {rule.actions.length} actions
                      {rule.triggerCount > 0 && ` • Triggered ${rule.triggerCount}x`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">Priority: {rule.priority}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditing(rule); }}
                    className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); testRule(rule.id); }}
                    disabled={!testInput || testing}
                    className="p-1.5 text-gray-400 hover:text-primary-500 disabled:opacity-50"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteRule(rule.id); }}
                    className="p-1.5 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {expandedId === rule.id ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </div>

              {expandedId === rule.id && (
                <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-850 space-y-3">
                  {rule.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">{rule.description}</p>
                  )}

                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-1">Conditions:</p>
                    <div className="flex flex-wrap gap-1">
                      {rule.conditions.map((c, i) => (
                        <span key={i} className="px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded text-xs">
                          {c.type} {c.operator} "{String(c.value)}"
                        </span>
                      ))}
                      {rule.conditions.length === 0 && (
                        <span className="text-xs text-gray-400">Matches all</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-1">Actions:</p>
                    <div className="flex flex-wrap gap-1">
                      {rule.actions.map((a, i) => {
                        const actionType = ACTION_TYPES.find(at => at.id === a.type);
                        return (
                          <span key={i} className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 rounded text-xs">
                            {actionType?.icon} {actionType?.name}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {rule.lastTriggered && (
                    <p className="text-xs text-gray-400">
                      Last triggered: {new Date(rule.lastTriggered).toLocaleString()}
                    </p>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Test Area */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Test Rules</h3>
        <textarea
          value={testInput}
          onChange={(e) => setTestInput(e.target.value)}
          placeholder="Enter test content, then click Play on a rule..."
          className="w-full h-16 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-none"
        />
        {testResult && (
          <div className={`mt-2 p-3 rounded-lg ${testResult.success ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
            {testResult.success ? (
              <p className="text-sm text-green-800 dark:text-green-300">
                Rule matched! Actions: {testResult.actionsExecuted?.join(', ') || 'none'}
              </p>
            ) : (
              <p className="text-sm text-red-800 dark:text-red-300 flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" />
                {testResult.error || 'Rule did not match'}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
