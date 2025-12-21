import React, { useState, useEffect } from 'react';
import { Plus, Play, Trash2, Edit2, ChevronDown, ChevronUp, GripVertical, Save } from 'lucide-react';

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
}

const STEP_TYPES = [
  { id: 'translate', name: 'Translate', icon: '🌐' },
  { id: 'rewrite', name: 'Rewrite', icon: '✏️' },
  { id: 'summarize', name: 'Summarize', icon: '📝' },
  { id: 'format', name: 'Format', icon: '📄' },
  { id: 'trim', name: 'Trim', icon: '✂️' },
  { id: 'case', name: 'Change Case', icon: 'Aa' },
  { id: 'replace', name: 'Replace', icon: '🔄' },
  { id: 'prefix', name: 'Add Prefix', icon: '➡️' },
  { id: 'suffix', name: 'Add Suffix', icon: '⬅️' },
  { id: 'extract', name: 'Extract', icon: '🎯' },
];

export function PipelinePanel() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [editing, setEditing] = useState<Pipeline | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [testInput, setTestInput] = useState('');
  const [testOutput, setTestOutput] = useState('');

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
    };
    setEditing(newPipeline);
  };

  const addStep = (type: string) => {
    if (!editing) return;

    const newStep: PipelineStep = {
      id: `step-${Date.now()}`,
      type,
      config: {},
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

  const savePipeline = async () => {
    if (!editing) return;

    await window.electronAPI?.savePipeline?.(editing);
    await loadPipelines();
    setEditing(null);
  };

  const deletePipeline = async (id: string) => {
    await window.electronAPI?.deletePipeline?.(id);
    await loadPipelines();
  };

  const runPipeline = async (id: string) => {
    if (!testInput) return;

    const result = await window.electronAPI?.runPipeline?.(id, testInput);
    setTestOutput(result?.output || '');
  };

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

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Steps</label>
            <div className="space-y-2">
              {editing.steps.map((step, index) => (
                <div
                  key={step.id}
                  className="flex items-center gap-2 p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  <GripVertical className="w-4 h-4 text-gray-400 cursor-move" />
                  <span className="text-lg">{STEP_TYPES.find(t => t.id === step.type)?.icon}</span>
                  <span className="flex-1 text-sm text-gray-700 dark:text-gray-300">
                    {STEP_TYPES.find(t => t.id === step.type)?.name}
                  </span>
                  <button
                    onClick={() => removeStep(step.id)}
                    className="p-1 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {STEP_TYPES.map(type => (
                <button
                  key={type.id}
                  onClick={() => addStep(type.id)}
                  className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  {type.icon} {type.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        {pipelines.map(pipeline => (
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
                >
                  <Edit2 className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); runPipeline(pipeline.id); }}
                  className="p-1.5 text-gray-400 hover:text-primary-500"
                >
                  <Play className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); deletePipeline(pipeline.id); }}
                  className="p-1.5 text-gray-400 hover:text-red-500"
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
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">{pipeline.description}</p>
                <div className="flex items-center gap-2 flex-wrap">
                  {pipeline.steps.map((step, i) => (
                    <React.Fragment key={step.id}>
                      <span className="px-2 py-1 bg-white dark:bg-gray-700 rounded text-sm">
                        {STEP_TYPES.find(t => t.id === step.type)?.icon} {STEP_TYPES.find(t => t.id === step.type)?.name}
                      </span>
                      {i < pipeline.steps.length - 1 && <span className="text-gray-400">→</span>}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Test Area */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Test Pipeline</h3>
        <textarea
          value={testInput}
          onChange={(e) => setTestInput(e.target.value)}
          placeholder="Enter test input..."
          className="w-full h-20 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-none"
        />
        {testOutput && (
          <div className="mt-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <p className="text-sm text-green-800 dark:text-green-300">{testOutput}</p>
          </div>
        )}
      </div>
    </div>
  );
}
