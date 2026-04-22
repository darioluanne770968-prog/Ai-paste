import React, { useState, useEffect } from 'react';
import { Plus, Play, Trash2, Edit2, ChevronDown, ChevronUp, GripVertical, Save, Settings, X, Copy, Check } from 'lucide-react';

interface PipelineStep {
  id: string;
  type: string;
  config: Record<string, any>;
  enabled: boolean;
}

interface Pipeline {
  id: string;
  name: string;
  description?: string;
  steps: PipelineStep[];
  isActive: boolean;
  createdAt?: number;
  updatedAt?: number;
}

const STEP_TYPES = [
  { id: 'translate', name: 'Translate', icon: '🌐', configFields: [
    { key: 'targetLang', label: 'Target Language', type: 'select', options: ['en', 'zh', 'ja', 'ko', 'es', 'fr', 'de', 'ru', 'ar', 'pt'] }
  ]},
  { id: 'rewrite', name: 'Rewrite', icon: '✏️', configFields: [
    { key: 'style', label: 'Style', type: 'select', options: ['formal', 'casual', 'concise', 'elaborate', 'persuasive', 'academic', 'creative'] }
  ]},
  { id: 'summarize', name: 'Summarize', icon: '📝', configFields: [
    { key: 'format', label: 'Format', type: 'select', options: ['paragraph', 'bullets', 'numbered'] }
  ]},
  { id: 'format', name: 'Format', icon: '📄', configFields: [
    { key: 'type', label: 'Type', type: 'select', options: ['markdown', 'json', 'code', 'plain'] },
    { key: 'language', label: 'Language (for code)', type: 'text' }
  ]},
  { id: 'trim', name: 'Trim', icon: '✂️', configFields: [] },
  { id: 'case', name: 'Change Case', icon: 'Aa', configFields: [
    { key: 'caseType', label: 'Case Type', type: 'select', options: ['upper', 'lower', 'title', 'sentence', 'camel', 'snake', 'kebab'] }
  ]},
  { id: 'replace', name: 'Replace', icon: '🔄', configFields: [
    { key: 'find', label: 'Find', type: 'text' },
    { key: 'replace', label: 'Replace with', type: 'text' },
    { key: 'regex', label: 'Use Regex', type: 'checkbox' }
  ]},
  { id: 'prefix', name: 'Add Prefix', icon: '➡️', configFields: [
    { key: 'text', label: 'Prefix Text', type: 'text' }
  ]},
  { id: 'suffix', name: 'Add Suffix', icon: '⬅️', configFields: [
    { key: 'text', label: 'Suffix Text', type: 'text' }
  ]},
  { id: 'extract', name: 'Extract', icon: '🎯', configFields: [
    { key: 'pattern', label: 'Regex Pattern', type: 'text' }
  ]},
  { id: 'filter', name: 'Filter Lines', icon: '🔍', configFields: [
    { key: 'include', label: 'Include Pattern', type: 'text' },
    { key: 'exclude', label: 'Exclude Pattern', type: 'text' }
  ]},
  { id: 'custom', name: 'Custom JS', icon: '⚡', configFields: [
    { key: 'transform', label: 'Transform Code', type: 'textarea', placeholder: 'return input.toUpperCase();' }
  ]},
];

interface StepConfigModalProps {
  step: PipelineStep;
  onSave: (step: PipelineStep) => void;
  onClose: () => void;
  testInput: string;
}

function StepConfigModal({ step, onSave, onClose, testInput }: StepConfigModalProps) {
  const [config, setConfig] = useState<Record<string, any>>(step.config);
  const [testOutput, setTestOutput] = useState('');
  const [testing, setTesting] = useState(false);

  const stepType = STEP_TYPES.find(t => t.id === step.type);

  const handleTest = async () => {
    if (!testInput) return;
    setTesting(true);
    try {
      const result = await window.electronAPI?.testPipelineStep?.({ ...step, config }, testInput);
      setTestOutput(result?.output || '');
    } catch (e) {
      setTestOutput('Error: ' + String(e));
    }
    setTesting(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-800 dark:text-white flex items-center gap-2">
            <span>{stepType?.icon}</span>
            Configure {stepType?.name}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1">
          {stepType?.configFields.map(field => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {field.label}
              </label>
              {field.type === 'select' ? (
                <select
                  value={config[field.key] || ''}
                  onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                >
                  <option value="">Select...</option>
                  {field.options?.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : field.type === 'checkbox' ? (
                <input
                  type="checkbox"
                  checked={config[field.key] || false}
                  onChange={(e) => setConfig({ ...config, [field.key]: e.target.checked })}
                  className="w-4 h-4"
                />
              ) : field.type === 'textarea' ? (
                <textarea
                  value={config[field.key] || ''}
                  onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white font-mono text-sm h-24"
                />
              ) : (
                <input
                  type="text"
                  value={config[field.key] || ''}
                  onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
                  placeholder={field.placeholder}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              )}
            </div>
          ))}

          {stepType?.configFields.length === 0 && (
            <p className="text-sm text-gray-500 dark:text-gray-400">This step has no configuration options.</p>
          )}

          {/* Test Section */}
          {testInput && (
            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Test Result</span>
                <button
                  onClick={handleTest}
                  disabled={testing}
                  className="px-3 py-1 text-sm bg-primary-500 text-white rounded hover:bg-primary-600 disabled:opacity-50"
                >
                  {testing ? 'Testing...' : 'Test Step'}
                </button>
              </div>
              {testOutput && (
                <div className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg text-sm text-gray-700 dark:text-gray-300 max-h-32 overflow-y-auto">
                  {testOutput}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave({ ...step, config })}
            className="px-4 py-2 text-sm bg-primary-500 text-white rounded-lg hover:bg-primary-600"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

export function PipelinePanel() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [editing, setEditing] = useState<Pipeline | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [testInput, setTestInput] = useState('');
  const [testOutput, setTestOutput] = useState('');
  const [testingPipeline, setTestingPipeline] = useState<string | null>(null);
  const [configStep, setConfigStep] = useState<PipelineStep | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadPipelines();
  }, []);

  const loadPipelines = async () => {
    const data = await window.electronAPI?.getPipelines?.() || [];
    setPipelines(data);
  };

  const createNewPipeline = () => {
    const newPipeline: Pipeline = {
      id: `pipeline-${Date.now()}`,
      name: 'New Pipeline',
      description: '',
      steps: [],
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setEditing(newPipeline);
  };

  const addStep = (type: string) => {
    if (!editing) return;

    const stepType = STEP_TYPES.find(t => t.id === type);
    const defaultConfig: Record<string, any> = {};

    // Set default values
    stepType?.configFields.forEach(field => {
      if (field.options && field.options.length > 0) {
        defaultConfig[field.key] = field.options[0];
      }
    });

    const newStep: PipelineStep = {
      id: `step-${Date.now()}`,
      type,
      config: defaultConfig,
      enabled: true,
    };

    setEditing({
      ...editing,
      steps: [...editing.steps, newStep],
    });
  };

  const removeStep = (stepId: string) => {
    if (!editing) return;

    setEditing({
      ...editing,
      steps: editing.steps.filter(s => s.id !== stepId),
    });
  };

  const toggleStepEnabled = (stepId: string) => {
    if (!editing) return;

    setEditing({
      ...editing,
      steps: editing.steps.map(s =>
        s.id === stepId ? { ...s, enabled: !s.enabled } : s
      ),
    });
  };

  const updateStep = (updatedStep: PipelineStep) => {
    if (!editing) return;

    setEditing({
      ...editing,
      steps: editing.steps.map(s =>
        s.id === updatedStep.id ? updatedStep : s
      ),
    });
    setConfigStep(null);
  };

  const moveStep = (stepId: string, direction: 'up' | 'down') => {
    if (!editing) return;

    const index = editing.steps.findIndex(s => s.id === stepId);
    if (index === -1) return;

    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= editing.steps.length) return;

    const newSteps = [...editing.steps];
    [newSteps[index], newSteps[newIndex]] = [newSteps[newIndex], newSteps[index]];

    setEditing({
      ...editing,
      steps: newSteps,
    });
  };

  const savePipeline = async () => {
    if (!editing) return;

    const pipelineToSave = {
      ...editing,
      updatedAt: Date.now(),
    };

    await window.electronAPI?.savePipeline?.(pipelineToSave);
    await loadPipelines();
    setEditing(null);
  };

  const deletePipeline = async (id: string) => {
    await window.electronAPI?.deletePipeline?.(id);
    await loadPipelines();
  };

  const runPipeline = async (id: string) => {
    if (!testInput) return;

    setTestingPipeline(id);
    try {
      const result = await window.electronAPI?.runPipeline?.(id, testInput);
      setTestOutput(result?.output || '');
    } catch (e) {
      setTestOutput('Error: ' + String(e));
    }
    setTestingPipeline(null);
  };

  const copyOutput = () => {
    if (testOutput) {
      window.electronAPI?.copyToClipboard?.(testOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Editor View
  if (editing) {
    return (
      <div className="flex-1 flex flex-col p-4 overflow-hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-800 dark:text-white">
            {editing.id.startsWith('pipeline-') && !pipelines.find(p => p.id === editing.id) ? 'New Pipeline' : 'Edit Pipeline'}
          </h2>
          <div className="flex gap-2">
            <button
              onClick={() => setEditing(null)}
              className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              Cancel
            </button>
            <button
              onClick={savePipeline}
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
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
              />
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
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Steps ({editing.steps.length})
            </label>
            <div className="space-y-2">
              {editing.steps.map((step, index) => {
                const stepType = STEP_TYPES.find(t => t.id === step.type);
                return (
                  <div
                    key={step.id}
                    className={`flex items-center gap-2 p-3 bg-white dark:bg-gray-800 border rounded-lg transition-opacity ${
                      step.enabled
                        ? 'border-gray-200 dark:border-gray-700'
                        : 'border-gray-200 dark:border-gray-700 opacity-50'
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <button
                        onClick={() => moveStep(step.id, 'up')}
                        disabled={index === 0}
                        className="p-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => moveStep(step.id, 'down')}
                        disabled={index === editing.steps.length - 1}
                        className="p-0.5 text-gray-400 hover:text-gray-600 disabled:opacity-30"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-lg">{stepType?.icon}</span>
                    <div className="flex-1">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {stepType?.name}
                      </span>
                      {Object.keys(step.config).length > 0 && (
                        <span className="ml-2 text-xs text-gray-500">
                          ({Object.entries(step.config).map(([k, v]) => `${k}: ${v}`).join(', ')})
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => toggleStepEnabled(step.id)}
                      className={`p-1.5 rounded ${step.enabled ? 'text-green-500' : 'text-gray-400'}`}
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setConfigStep(step)}
                      className="p-1.5 text-gray-400 hover:text-primary-500"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => removeStep(step.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-3">
              <p className="text-xs text-gray-500 mb-2">Add Step:</p>
              <div className="flex flex-wrap gap-2">
                {STEP_TYPES.map(type => (
                  <button
                    key={type.id}
                    onClick={() => addStep(type.id)}
                    className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center gap-1"
                  >
                    <span>{type.icon}</span>
                    <span>{type.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Test in Editor */}
          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Test Pipeline</h3>
            <textarea
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
              placeholder="Enter test input..."
              className="w-full h-20 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-none"
            />
          </div>
        </div>

        {/* Step Config Modal */}
        {configStep && (
          <StepConfigModal
            step={configStep}
            onSave={updateStep}
            onClose={() => setConfigStep(null)}
            testInput={testInput}
          />
        )}
      </div>
    );
  }

  // List View
  return (
    <div className="flex-1 flex flex-col p-4 overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-medium text-gray-800 dark:text-white">Pipelines</h2>
        <button
          onClick={createNewPipeline}
          className="flex items-center gap-1 px-3 py-1.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm"
        >
          <Plus className="w-4 h-4" />
          New Pipeline
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2">
        {pipelines.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <p>No pipelines yet.</p>
            <p className="text-sm mt-1">Create one to chain multiple transformations.</p>
          </div>
        ) : (
          pipelines.map(pipeline => (
            <div
              key={pipeline.id}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
            >
              <div
                className="flex items-center justify-between p-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-750"
                onClick={() => setExpandedId(expandedId === pipeline.id ? null : pipeline.id)}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${pipeline.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                  <div>
                    <h3 className="font-medium text-gray-800 dark:text-white">{pipeline.name}</h3>
                    <p className="text-xs text-gray-500">{pipeline.steps.length} steps</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditing(pipeline); }}
                    className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); runPipeline(pipeline.id); }}
                    disabled={!testInput || testingPipeline === pipeline.id}
                    className="p-1.5 text-gray-400 hover:text-primary-500 disabled:opacity-50"
                    title="Run"
                  >
                    <Play className={`w-4 h-4 ${testingPipeline === pipeline.id ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deletePipeline(pipeline.id); }}
                    className="p-1.5 text-gray-400 hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  {expandedId === pipeline.id ? (
                    <ChevronUp className="w-4 h-4 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  )}
                </div>
              </div>

              {expandedId === pipeline.id && (
                <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-850">
                  {pipeline.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{pipeline.description}</p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    {pipeline.steps.map((step, i) => {
                      const stepType = STEP_TYPES.find(t => t.id === step.type);
                      return (
                        <React.Fragment key={step.id}>
                          <span className={`px-2 py-1 bg-white dark:bg-gray-700 rounded text-sm ${!step.enabled ? 'opacity-50' : ''}`}>
                            {stepType?.icon} {stepType?.name}
                          </span>
                          {i < pipeline.steps.length - 1 && <span className="text-gray-400">→</span>}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Test Area */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Test Input</h3>
        <textarea
          value={testInput}
          onChange={(e) => setTestInput(e.target.value)}
          placeholder="Enter test input, then click Run on a pipeline..."
          className="w-full h-20 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-none"
        />
        {testOutput && (
          <div className="mt-2 relative">
            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <p className="text-sm text-green-800 dark:text-green-300 pr-8 whitespace-pre-wrap">{testOutput}</p>
            </div>
            <button
              onClick={copyOutput}
              className="absolute top-2 right-2 p-1.5 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-800/30 rounded"
              title="Copy output"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
