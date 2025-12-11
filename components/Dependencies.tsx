import React, { useState, useMemo } from 'react';
import { Task } from '../types.ts';
import { Icon } from './Icons.tsx';

interface DependenciesProps {
  task: Task;
  allTasks: Task[];
  onAddDependency: (taskId: string, dependencyId: string, type: 'blocks' | 'isBlockedBy') => void;
  onRemoveDependency: (taskId: string, dependencyId: string, type: 'blocks' | 'isBlockedBy') => void;
}

const DependencyItem: React.FC<{
    depTask: Task;
    onRemove: () => void;
}> = ({ depTask, onRemove }) => (
    <div className="flex items-center justify-between p-2 bg-gray-800/50 rounded-md">
        <div className="truncate">
            <p className="text-sm text-gray-300 truncate" title={depTask.title}>{depTask.title}</p>
            <p className="text-xs text-gray-500">{depTask.id}</p>
        </div>
        <button onClick={onRemove} className="p-1 rounded-full hover:bg-red-900/50 text-gray-500 hover:text-red-400">
            <Icon name="x" className="w-4 h-4" />
        </button>
    </div>
);


export const Dependencies: React.FC<DependenciesProps> = ({ task, allTasks, onAddDependency, onRemoveDependency }) => {
    const [isAdding, setIsAdding] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedTaskId, setSelectedTaskId] = useState('');
    const [relationship, setRelationship] = useState<'isBlockedBy' | 'blocks'>('isBlockedBy');

    const tasksMap = useMemo(() => new Map(allTasks.map(t => [t.id, t])), [allTasks]);

    const availableTasks = useMemo(() => {
        const existingDeps = new Set([...(task.blockedBy || []), ...(task.blocking || [])]);
        return allTasks.filter(t => {
            if (t.id === task.id || existingDeps.has(t.id)) return false;
            if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.id.toLowerCase().includes(search.toLowerCase())) {
                return false;
            }
            return true;
        });
    }, [allTasks, task, search]);
    
    const handleAddClick = () => {
        if (!selectedTaskId) return;
        onAddDependency(task.id, selectedTaskId, relationship);
        setSelectedTaskId('');
        setSearch('');
        setIsAdding(false);
    }
    
    const blockingTasks = (task.blocking || []).map(id => tasksMap.get(id)).filter((t): t is Task => !!t);
    const blockedByTasks = (task.blockedBy || []).map(id => tasksMap.get(id)).filter((t): t is Task => !!t);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-200 flex items-center gap-2">
                    <Icon name="link" className="w-5 h-5"/>
                    Dependencies
                </h3>
                {!isAdding && (
                    <button onClick={() => setIsAdding(true)} className="text-sm text-blue-400 hover:underline">Add</button>
                )}
            </div>

            {isAdding && (
                <div className="p-3 bg-[#0D1117] border border-gray-700 rounded-lg space-y-3">
                     <select 
                        value={relationship}
                        onChange={(e) => setRelationship(e.target.value as 'isBlockedBy' | 'blocks')}
                        className="w-full bg-gray-800 border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    >
                        <option value="isBlockedBy">This task is BLOCKED BY...</option>
                        <option value="blocks">This task BLOCKS...</option>
                    </select>
                    
                    <input 
                        type="text"
                        placeholder="Search for a task by title or ID..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full bg-gray-800 border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />

                    <div className="max-h-32 overflow-y-auto border border-gray-700 rounded-md">
                        {availableTasks.map(t => (
                            <div 
                                key={t.id}
                                onClick={() => setSelectedTaskId(t.id)}
                                className={`p-2 cursor-pointer text-sm ${selectedTaskId === t.id ? 'bg-blue-600 text-white' : 'hover:bg-gray-700/50'}`}
                            >
                               {t.title} <span className="text-gray-500">({t.id})</span>
                            </div>
                        ))}
                    </div>

                    <div className="flex justify-end gap-2">
                        <button onClick={() => setIsAdding(false)} className="px-3 py-1 text-sm bg-gray-700 rounded-md hover:bg-gray-600">Cancel</button>
                        <button onClick={handleAddClick} disabled={!selectedTaskId} className="px-3 py-1 text-sm bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">Add Dependency</button>
                    </div>
                </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Blocked By ({blockedByTasks.length})</h4>
                     <div className="space-y-2">
                        {blockedByTasks.map(t => (
                            <DependencyItem 
                                key={t.id}
                                depTask={t}
                                onRemove={() => onRemoveDependency(task.id, t.id, 'isBlockedBy')}
                            />
                        ))}
                         {blockedByTasks.length === 0 && <p className="text-xs text-gray-500">No tasks are blocking this one.</p>}
                    </div>
                </div>
                 <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">Blocking ({blockingTasks.length})</h4>
                    <div className="space-y-2">
                        {blockingTasks.map(t => (
                            <DependencyItem 
                                key={t.id}
                                depTask={t}
                                onRemove={() => onRemoveDependency(task.id, t.id, 'blocks')}
                            />
                        ))}
                        {blockingTasks.length === 0 && <p className="text-xs text-gray-500">This task is not blocking any others.</p>}
                    </div>
                </div>
            </div>
        </div>
    );
};
