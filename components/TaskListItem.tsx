import React, { useState, useRef, useEffect } from 'react';
// Fix: Add file extensions to imports
import { Task, Assignee, TaskColumnKey, Project, Column, Priority } from '../types.ts';
import { Icon } from './Icons.tsx';

type ViewDensity = 'comfortable' | 'compact';

interface TaskListItemProps {
  task: Task;
  assignees: { [key: string]: Assignee };
  onClick: () => void;
  onRestore?: (taskId: string) => void;
  isArchived?: boolean;
  visibleColumns: Set<TaskColumnKey>;
  projectsMap: Map<string, Project>;
  taskToColumnMap: Map<string, Column>;
  isSelected: boolean;
  onSelect: () => void;
  density: ViewDensity;
  // Fix: Update onUpdateTask signature to allow 'status' property.
  onUpdateTask: (taskId: string, updates: Partial<Omit<Task, 'id'>> & { status?: string }) => void;
  allAssignees: Assignee[];
  columns: { [key: string]: Column };
  columnOrder: string[];
}

const priorities: Priority[] = ['low', 'medium', 'high', 'urgent'];

const priorityClasses = {
  low: 'bg-blue-900/50 text-blue-300 border-blue-700/50',
  medium: 'bg-yellow-900/50 text-yellow-300 border-yellow-700/50',
  high: 'bg-orange-900/50 text-orange-300 border-orange-700/50',
  urgent: 'bg-red-900/50 text-red-300 border-red-700/50',
};

const AssigneeEditor: React.FC<{
    selectedIds: string[];
    allAssignees: Assignee[];
    onSave: (newIds: string[]) => void;
    onClose: () => void;
}> = ({ selectedIds, allAssignees, onSave, onClose }) => {
    const [currentSelection, setCurrentSelection] = useState(new Set(selectedIds));
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                handleSave();
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [menuRef, onSave, currentSelection]);

    const toggleAssignee = (id: string) => {
        const newSelection = new Set(currentSelection);
        if (newSelection.has(id)) {
            newSelection.delete(id);
        } else {
            newSelection.add(id);
        }
        setCurrentSelection(newSelection);
    };

    const handleSave = () => {
        onSave(Array.from(currentSelection));
        onClose();
    };

    return (
        <div ref={menuRef} className="absolute z-20 top-0 left-0 mt-1 w-64 bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl p-2 max-h-60 overflow-y-auto">
            {allAssignees.map(a => (
                <label key={a.id} className="w-full flex items-center gap-3 p-2 rounded-md text-left text-sm transition-colors cursor-pointer hover:bg-gray-700/50">
                    <input
                        type="checkbox"
                        checked={currentSelection.has(a.id)}
                        onChange={() => toggleAssignee(a.id)}
                        className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500"
                    />
                    <img src={a.avatar} alt={a.name} className="w-6 h-6 rounded-full" />
                    <span>{a.name}</span>
                </label>
            ))}
        </div>
    );
};

export const TaskListItem: React.FC<TaskListItemProps> = ({ 
  task, assignees, onClick, onRestore, isArchived,
  visibleColumns, projectsMap, taskToColumnMap,
  isSelected, onSelect, density, onUpdateTask, allAssignees,
  columns, columnOrder
}) => {
  const [editingField, setEditingField] = useState<TaskColumnKey | null>(null);
  
  // Fix: Handle mapping of 'assignees' to 'assigneeIds' and use a type assertion for dynamic keys.
  const handleUpdate = (field: TaskColumnKey, value: any) => {
      if (field === 'assignees') {
        onUpdateTask(task.id, { assigneeIds: value });
      } else {
        onUpdateTask(task.id, { [field]: value } as any);
      }
      setEditingField(null);
  };
  
  const handleCellClick = (e: React.MouseEvent, field: TaskColumnKey) => {
    if (isArchived) return;
    e.stopPropagation();
    setEditingField(field);
  };

  const taskAssignees = task.assigneeIds.map(id => assignees[id]).filter(Boolean);
  const creator = assignees[task.creatorId];
  const project = task.projectId ? projectsMap.get(task.projectId) : null;
  const status = taskToColumnMap.get(task.id);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return <span className="text-gray-500">-</span>;
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };
  
  const handleEmailClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent the row's onClick from firing.

    const emails = taskAssignees
      .map(assignee => assignee.email)
      .filter((email): email is string => !!email); // Filter out any undefined/null emails

    if (emails.length === 0) {
      alert("No email addresses found for the assignees of this task.");
      return;
    }

    const subject = `Regarding Task: ${task.title} (${task.id})`;
    const mailtoLink = `mailto:${emails.join(',')}?subject=${encodeURIComponent(subject)}`;
    
    window.location.href = mailtoLink;
  };

  const cellPadding = density === 'compact' ? 'py-1 px-3' : 'py-2 px-3';
  const rowClasses = isSelected ? 'bg-blue-900/30' : 'hover:bg-gray-800/50';

  return (
    <tr className={`${rowClasses} transition-colors duration-150`}>
      <td className={cellPadding} onClick={e => e.stopPropagation()}>
         <input 
            type="checkbox"
            checked={isSelected}
            onChange={onSelect}
            className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500"
         />
      </td>
      {visibleColumns.has('id') && <td className={`${cellPadding} text-sm text-gray-400 font-mono`} onClick={onClick}>{task.id.substring(0, 6)}...</td>}
      
      {visibleColumns.has('title') && <td className={`${cellPadding} text-sm font-medium text-gray-200 truncate max-w-xs`} title={task.title} onClick={onClick}>{task.title}</td>}

      {visibleColumns.has('status') && (
        <td className={cellPadding} onClick={e => !editingField && handleCellClick(e, 'status')}>
          {editingField === 'status' ? (
              <select
                  value={status?.id || ''}
                  // Fix: Removed unnecessary 'as any' cast.
                  onChange={e => handleUpdate('status', e.target.value)}
                  onBlur={() => setEditingField(null)}
                  onClick={e => e.stopPropagation()}
                  autoFocus
                  className="bg-[#0D1117] border border-gray-600 rounded-md px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              >
                  {columnOrder.map(colId => columns[colId] && <option key={colId} value={colId}>{columns[colId].title}</option>)}
              </select>
          ) : (
            status?.title || <span className="text-gray-500">-</span>
          )}
        </td>
      )}
      
      {visibleColumns.has('priority') && (
        <td className={cellPadding} onClick={e => !editingField && handleCellClick(e, 'priority')}>
            {editingField === 'priority' ? (
                <select
                    value={task.priority}
                    onChange={e => handleUpdate('priority', e.target.value)}
                    onBlur={() => setEditingField(null)}
                    onClick={e => e.stopPropagation()}
                    autoFocus
                    className="bg-[#0D1117] border border-gray-600 rounded-md px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                    {priorities.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
                </select>
            ) : (
                <div className={`capitalize text-xs font-semibold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${priorityClasses[task.priority]}`}>
                    {task.priority}
                </div>
            )}
        </td>
      )}
      
      {visibleColumns.has('dueDate') && (
        <td className={`${cellPadding} text-sm text-gray-400`} onClick={e => !editingField && handleCellClick(e, 'dueDate')}>
            {editingField === 'dueDate' ? (
                <input
                    type="date"
                    defaultValue={task.dueDate ? task.dueDate.split('T')[0] : ''}
                    onBlur={e => handleUpdate('dueDate', e.target.value ? new Date(e.target.value).toISOString() : null)}
                    onClick={e => e.stopPropagation()}
                    autoFocus
                    className="bg-[#0D1117] border border-gray-600 rounded-md px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
            ) : (
                formatDate(task.dueDate)
            )}
        </td>
      )}
      
      {visibleColumns.has('assignees') && (
        <td className={`${cellPadding} relative`} onClick={e => !editingField && handleCellClick(e, 'assignees')}>
            {editingField === 'assignees' ? (
                <AssigneeEditor 
                    selectedIds={task.assigneeIds}
                    allAssignees={allAssignees}
                    // Fix: Pass 'assignees' (a TaskColumnKey) instead of 'assigneeIds'.
                    onSave={(newIds) => handleUpdate('assignees', newIds)}
                    onClose={() => setEditingField(null)}
                />
            ) : (
                taskAssignees.length > 0 ? (
                    <div className="relative group flex items-center">
                        <div className="flex -space-x-2">
                        {taskAssignees.map(assignee => (
                            <img
                            key={assignee.id}
                            src={assignee.avatar}
                            alt={assignee.name}
                            title={assignee.name}
                            className={`w-7 h-7 rounded-full border-2 ${density === 'compact' ? 'border-gray-900' : 'border-[#161B22]'}`}
                            />
                        ))}
                        </div>
                        <button
                            onClick={handleEmailClick}
                            title="Email assignees"
                            className="ml-2 p-1 rounded-full text-gray-500 bg-gray-800 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100 hover:text-white hover:bg-blue-600"
                        >
                            <Icon name="mail" className="w-4 h-4" />
                        </button>
                    </div>
                ) : <span className="text-gray-500">-</span>
            )}
        </td>
      )}

      {visibleColumns.has('projectId') && <td className={`${cellPadding} text-sm`} onClick={onClick}>{project?.name || <span className="text-gray-500">-</span>}</td>}

      {visibleColumns.has('creatorId') && <td className={`${cellPadding} text-sm`} onClick={onClick}>{creator?.name || <span className="text-gray-500">-</span>}</td>}
      
      {visibleColumns.has('lastModified') && <td className={`${cellPadding} text-sm text-gray-400`} onClick={onClick}>{formatDate(task.lastModified)}</td>}

      <td className={`${cellPadding} text-right`}>
        {isArchived && onRestore && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRestore(task.id);
            }}
            className="px-3 py-1 text-xs font-medium text-blue-300 bg-blue-900/50 border border-blue-700/50 rounded-md hover:bg-blue-800/50"
          >
            Restore
          </button>
        )}
      </td>
    </tr>
  );
};