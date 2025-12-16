import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Copy, X, Save } from 'lucide-react';
import { useStore, Template } from '../store';

export function TemplatePanel() {
  const { templates, loadTemplates, saveTemplate, deleteTemplate, copyToClipboard, addToast } = useStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Partial<Template> | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);

  useEffect(() => {
    loadTemplates();
  }, []);

  const handleNewTemplate = () => {
    setEditingTemplate({
      id: Date.now().toString(),
      name: '',
      content: '',
      variables: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    setIsEditing(true);
  };

  const handleEditTemplate = (template: Template) => {
    setEditingTemplate({ ...template });
    setIsEditing(true);
  };

  const handleSaveTemplate = async () => {
    if (!editingTemplate?.name || !editingTemplate?.content) {
      addToast('Please fill in all fields', 'error');
      return;
    }

    // Extract variables from content (format: {{variableName}})
    const variableMatches = editingTemplate.content.match(/\{\{(\w+)\}\}/g) || [];
    const variables = [...new Set(variableMatches.map(v => v.replace(/[{}]/g, '')))];

    const template: Template = {
      id: editingTemplate.id || Date.now().toString(),
      name: editingTemplate.name,
      content: editingTemplate.content,
      variables,
      category: editingTemplate.category,
      createdAt: editingTemplate.createdAt || Date.now(),
      updatedAt: Date.now(),
    };

    await saveTemplate(template);
    setIsEditing(false);
    setEditingTemplate(null);
  };

  const handleUseTemplate = async (template: Template) => {
    if (template.variables.length > 0) {
      setSelectedTemplate(template);
      setVariableValues({});
    } else {
      // Apply built-in variables
      let content = template.content;
      content = content.replace(/\{\{date\}\}/g, new Date().toLocaleDateString());
      content = content.replace(/\{\{time\}\}/g, new Date().toLocaleTimeString());
      content = content.replace(/\{\{datetime\}\}/g, new Date().toLocaleString());
      await copyToClipboard(content);
    }
  };

  const handleApplyVariables = async () => {
    if (!selectedTemplate) return;

    let content = selectedTemplate.content;

    // Replace custom variables
    Object.entries(variableValues).forEach(([key, value]) => {
      content = content.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
    });

    // Apply built-in variables
    content = content.replace(/\{\{date\}\}/g, new Date().toLocaleDateString());
    content = content.replace(/\{\{time\}\}/g, new Date().toLocaleTimeString());
    content = content.replace(/\{\{datetime\}\}/g, new Date().toLocaleString());

    await copyToClipboard(content);
    setSelectedTemplate(null);
    setVariableValues({});
  };

  // Template Editor Modal
  if (isEditing && editingTemplate) {
    return (
      <div className="flex-1 p-4 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-800 dark:text-white">
            {editingTemplate.createdAt ? 'Edit Template' : 'New Template'}
          </h2>
          <button
            onClick={() => {
              setIsEditing(false);
              setEditingTemplate(null);
            }}
            className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="space-y-4 flex-1">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Template Name
            </label>
            <input
              type="text"
              value={editingTemplate.name || ''}
              onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
              placeholder="e.g., Email Response"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Category (optional)
            </label>
            <input
              type="text"
              value={editingTemplate.category || ''}
              onChange={(e) => setEditingTemplate({ ...editingTemplate, category: e.target.value })}
              placeholder="e.g., Work, Personal"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
            />
          </div>

          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Content
              <span className="text-xs text-gray-500 ml-2">Use {'{{variableName}}'} for variables</span>
            </label>
            <textarea
              value={editingTemplate.content || ''}
              onChange={(e) => setEditingTemplate({ ...editingTemplate, content: e.target.value })}
              placeholder={'Hi {{name}},\n\nThank you for your email regarding {{topic}}.\n\nBest regards,\n{{signature}}'}
              className="w-full h-48 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white resize-none font-mono text-sm"
            />
          </div>

          <div className="text-xs text-gray-500 dark:text-gray-400">
            <p>Built-in variables: {'{{date}}'}, {'{{time}}'}, {'{{datetime}}'}</p>
          </div>
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={() => {
              setIsEditing(false);
              setEditingTemplate(null);
            }}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveTemplate}
            className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Template
          </button>
        </div>
      </div>
    );
  }

  // Variable Input Modal
  if (selectedTemplate) {
    return (
      <div className="flex-1 p-4 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-800 dark:text-white">
            Fill Variables: {selectedTemplate.name}
          </h2>
          <button
            onClick={() => {
              setSelectedTemplate(null);
              setVariableValues({});
            }}
            className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="space-y-3 flex-1">
          {selectedTemplate.variables
            .filter(v => !['date', 'time', 'datetime'].includes(v))
            .map(variable => (
              <div key={variable}>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 capitalize">
                  {variable}
                </label>
                <input
                  type="text"
                  value={variableValues[variable] || ''}
                  onChange={(e) => setVariableValues({ ...variableValues, [variable]: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                />
              </div>
            ))}
        </div>

        <div className="flex gap-2 mt-4">
          <button
            onClick={() => {
              setSelectedTemplate(null);
              setVariableValues({});
            }}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleApplyVariables}
            className="flex-1 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 flex items-center justify-center gap-2"
          >
            <Copy className="w-4 h-4" />
            Copy to Clipboard
          </button>
        </div>
      </div>
    );
  }

  // Template List View
  return (
    <div className="flex-1 flex flex-col p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-medium text-gray-800 dark:text-white">Templates</h2>
        <button
          onClick={handleNewTemplate}
          className="flex items-center gap-1 px-3 py-1.5 bg-primary-500 text-white rounded-lg hover:bg-primary-600 text-sm"
        >
          <Plus className="w-4 h-4" />
          New Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-gray-400">
          <div className="text-center">
            <p className="mb-2">No templates yet</p>
            <button
              onClick={handleNewTemplate}
              className="text-primary-500 hover:text-primary-600"
            >
              Create your first template
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-2">
          {templates.map(template => (
            <div
              key={template.id}
              className="p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg group"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-gray-800 dark:text-white">{template.name}</h3>
                  {template.category && (
                    <span className="text-xs px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 rounded">
                      {template.category}
                    </span>
                  )}
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                    {template.content}
                  </p>
                  {template.variables.length > 0 && (
                    <div className="flex gap-1 mt-2">
                      {template.variables.map(v => (
                        <span key={v} className="text-xs px-1.5 py-0.5 bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 rounded">
                          {v}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleUseTemplate(template)}
                    className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                    title="Use template"
                  >
                    <Copy className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  </button>
                  <button
                    onClick={() => handleEditTemplate(template)}
                    className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  </button>
                  <button
                    onClick={() => deleteTemplate(template.id)}
                    className="p-1.5 rounded hover:bg-red-100 dark:hover:bg-red-900/30"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 text-gray-500 dark:text-gray-400 hover:text-red-500" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
