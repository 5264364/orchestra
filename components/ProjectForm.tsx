import React, { useState } from 'react';
import { Project } from '../types.ts';

interface ProjectFormProps {
  onSave: (projectData: Omit<Project, 'id'>, templateId?: string) => void;
  onCancel: () => void;
  templates: Project[];
}

export const ProjectForm: React.FC<ProjectFormProps> = ({ onSave, onCancel, templates }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [tags, setTags] = useState('');

  React.useEffect(() => {
    if (selectedTemplateId) {
        const template = templates.find(t => t.id === selectedTemplateId);
        if (template) {
            setName(`${template.name.replace(' Template', '')}`);
            setDescription(template.description);
            setTags(template.tags?.join(', ') || '');
        }
    } else {
        setName('');
        setDescription('');
        setTags('');
    }
  }, [selectedTemplateId, templates]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const baseProjectData = { 
      name, 
      description,
      // Provide defaults, some will be overridden if a template is used.
      status: 'on-track' as const,
      overview: `Project overview for ${name}`,
      keyResources: [],
      statusUpdates: [],
      memberIds: [],
      taskIds: [],
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
    };
    
    onSave(baseProjectData, selectedTemplateId || undefined);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="projectTemplate" className="block text-sm font-medium text-gray-300 mb-1">Create from Template (Optional)</label>
        <select
          id="projectTemplate"
          value={selectedTemplateId}
          onChange={(e) => setSelectedTemplateId(e.target.value)}
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
        >
          <option value="">Start from scratch</option>
          {templates.map(template => (
            <option key={template.id} value={template.id}>{template.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="projectName" className="block text-sm font-medium text-gray-300 mb-1">Project Name</label>
        <input
          type="text"
          id="projectName"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g., Q3 Marketing Campaign"
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          required
        />
      </div>
      
      <div className="grid grid-cols-2 gap-4">
        <div>
            <label htmlFor="startDate" className="block text-sm font-medium text-gray-300 mb-1">Start Date</label>
            <input
            type="date"
            id="startDate"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
        </div>
        <div>
            <label htmlFor="endDate" className="block text-sm font-medium text-gray-300 mb-1">End Date</label>
            <input
            type="date"
            id="endDate"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
        </div>
      </div>

      <div>
        <label htmlFor="tags" className="block text-sm font-medium text-gray-300 mb-1">Tags (comma separated)</label>
        <input
          type="text"
          id="tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="Marketing, Urgent, Internal"
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="projectDescription" className="block text-sm font-medium text-gray-300 mb-1">Description</label>
        <textarea
          id="projectDescription"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add a short description about the project..."
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
      </div>
      <div className="flex justify-end gap-3 pt-4">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600">
          Cancel
        </button>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
          Create Project
        </button>
      </div>
    </form>
  );
};