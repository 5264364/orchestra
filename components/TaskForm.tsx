import React, { useState, useEffect } from 'react';
import { Task, Assignee, Priority, Complexity } from '../types.ts';
import { Icon } from './Icons.tsx';

interface TaskFormProps {
  onSave: (taskData: Omit<Task, 'id' | 'comments' | 'creatorId' | 'checklist' | 'createdAt' | 'lastModified'>) => void;
  onCancel: () => void;
  task: Task | null;
  assignees: Assignee[];

  defaultDueDate?: string | null;
  defaultValues?: Partial<Task>;
}

const priorities: Priority[] = ['low', 'medium', 'high', 'urgent'];
const complexities: Complexity[] = ['low', 'medium', 'high'];

export const TaskForm: React.FC<TaskFormProps> = ({ onSave, onCancel, task, assignees, defaultDueDate, defaultValues }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState<string>('');
  const [isPrivate, setIsPrivate] = useState(false);


  // New state for workload fields
  const [storyPoints, setStoryPoints] = useState<string>('');
  const [complexity, setComplexity] = useState<Complexity>('medium');
  const [estimatedHours, setEstimatedHours] = useState<string>('');
  const [actualHours, setActualHours] = useState<string>('');

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setPriority(task.priority);
      setSelectedAssigneeIds(task.assigneeIds);
      setDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
      setIsPrivate(task.isPrivate || false);
      setStoryPoints(task.storyPoints?.toString() || '');
      setComplexity(task.complexity || 'medium');
      setEstimatedHours(task.estimatedHours?.toString() || '');
      setActualHours(task.actualHours?.toString() || '');
    } else {
      // Reset form for new task, applying default values if available
      setTitle(defaultValues?.title || '');
      setDescription(defaultValues?.description || '');
      setPriority(defaultValues?.priority || 'medium');
      setSelectedAssigneeIds(defaultValues?.assigneeIds || []);
      setDueDate(defaultValues?.dueDate ? defaultValues.dueDate.split('T')[0] : (defaultDueDate || ''));
      setIsPrivate(defaultValues?.isPrivate || false);
      setStoryPoints(defaultValues?.storyPoints?.toString() || '');
      setComplexity(defaultValues?.complexity || 'medium');
      setEstimatedHours(defaultValues?.estimatedHours?.toString() || '');
      setActualHours(defaultValues?.actualHours?.toString() || '');
    }
  }, [task, defaultDueDate, defaultValues]);



  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSave({
      title,
      description,
      priority,
      assigneeIds: selectedAssigneeIds,
      dueDate: dueDate || null,
      isPrivate,
      projectId: defaultValues?.projectId || task?.projectId,
      storyPoints: storyPoints ? parseInt(storyPoints, 10) : undefined,
      complexity: complexity,
      estimatedHours: estimatedHours ? parseFloat(estimatedHours) : undefined,
      actualHours: actualHours ? parseFloat(actualHours) : undefined,
    });
  };

  const toggleAssignee = (assigneeId: string) => {
    setSelectedAssigneeIds(prev =>
      prev.includes(assigneeId)
        ? prev.filter(id => id !== assigneeId)
        : [...prev, assigneeId]
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="title" className="block text-sm font-medium text-gray-300 mb-1">Title</label>
        <input
          type="text"
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          required
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-300">Description</label>
        <textarea
          id="description"
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Priority</label>
          <div className="flex space-x-2">
            {priorities.map(p => (
              <button
                type="button"
                key={p}
                onClick={() => setPriority(p)}
                className={`px-3 py-1 text-sm rounded-md capitalize border transition-colors ${priority === p ? 'bg-blue-600 border-blue-500 text-white' : 'bg-gray-800 border-gray-700 hover:bg-gray-700 text-gray-300'}`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="dueDate" className="block text-sm font-medium text-gray-300 mb-2">Due Date</label>
          <input
            type="date"
            id="dueDate"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="estimatedHours" className="block text-sm font-medium text-gray-300 mb-2">Estimated Hours</label>
            <input
              type="number"
              id="estimatedHours"
              step="0.5"
              value={estimatedHours}
              onChange={(e) => setEstimatedHours(e.target.value)}
              placeholder="e.g., 8"
              className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="actualHours" className="block text-sm font-medium text-gray-300 mb-2">Actual Hours</label>
            <input
              type="number"
              id="actualHours"
              step="0.5"
              value={actualHours}
              onChange={(e) => setActualHours(e.target.value)}
              placeholder="e.g., 6.5"
              className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="storyPoints" className="block text-sm font-medium text-gray-300 mb-2">Story Points</label>
            <input
              type="number"
              id="storyPoints"
              value={storyPoints}
              onChange={(e) => setStoryPoints(e.target.value)}
              placeholder="e.g., 5"
              className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="complexity" className="block text-sm font-medium text-gray-300 mb-2">Complexity</label>
            <select
              id="complexity"
              value={complexity}
              onChange={(e) => setComplexity(e.target.value as Complexity)}
              className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none capitalize"
            >
              {complexities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">Assignees</label>
        <div className="flex flex-wrap gap-2">
          {assignees.map(a => (
            <button
              type="button"
              key={a.id}
              onClick={() => toggleAssignee(a.id)}
              className={`flex items-center gap-2 p-1 rounded-full border-2 transition-colors ${selectedAssigneeIds.includes(a.id) ? 'border-blue-500 bg-blue-900/50' : 'border-transparent hover:bg-gray-700'}`}
            >
              <img src={a.avatar} alt={a.name} className="w-6 h-6 rounded-full" />
              <span className="text-sm pr-2">{a.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="pt-4">
        <label className="flex items-center gap-2 text-sm text-gray-400 cursor-pointer">
          <input
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500"
          />
          Make this task private (only visible to you and assignees)
        </label>
      </div>


      <div className="flex justify-end gap-3 pt-4">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-sm font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600">
          Cancel
        </button>
        <button type="submit" className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700">
          {task ? 'Save Changes' : 'Create Task'}
        </button>
      </div>
    </form>
  );
};