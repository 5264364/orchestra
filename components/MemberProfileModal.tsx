import React, { useMemo, useState } from 'react';
import { Assignee, Task, Column } from '../types.ts';
import { Icon } from './Icons.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';

interface MemberProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  member: Assignee;
  tasks: Task[];
  allAssigneesMap: { [key: string]: Assignee };
  onTaskClick: (task: Task) => void;
  doneColumnId?: string;
  taskToColumnMap: Map<string, Column>;
  onUpdateMember: (memberId: string, updates: Partial<Assignee>) => void;
}

export const MemberProfileModal: React.FC<MemberProfileModalProps> = ({
  isOpen, onClose, member, tasks, allAssigneesMap, onTaskClick, doneColumnId, taskToColumnMap, onUpdateMember
}) => {
  const { currentUser } = useAuth();
  const [newSkill, setNewSkill] = useState('');
  const [isAddingSkill, setIsAddingSkill] = useState(false);

  const activeTasks = useMemo(() => {
    return tasks.filter(task => 
      task.assigneeIds.includes(member.id) && taskToColumnMap.get(task.id)?.id !== doneColumnId
    ).slice(0, 10); // Show up to 10 active tasks in the modal
  }, [tasks, member.id, doneColumnId, taskToColumnMap]);

  const manager = member.reportsTo ? allAssigneesMap[member.reportsTo] : null;

  // Edit permission: Manager OR Self
  const canEdit = currentUser && (currentUser.role === 'manager' || currentUser.id === member.id);

  const handleAddSkill = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newSkill.trim()) return;
      const updatedSkills = [...(member.skills || []), newSkill.trim()];
      onUpdateMember(member.id, { skills: updatedSkills });
      setNewSkill('');
      setIsAddingSkill(false);
  };

  const handleRemoveSkill = (skillToRemove: string) => {
      if (window.confirm(`Remove skill "${skillToRemove}"?`)) {
          const updatedSkills = (member.skills || []).filter(s => s !== skillToRemove);
          onUpdateMember(member.id, { skills: updatedSkills });
      }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-30 flex items-center justify-center p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-40 w-full max-w-lg flex flex-col max-h-[90vh]">
        <div className="p-5 border-b border-gray-700/50 flex-shrink-0 flex justify-between items-start">
            <div className="flex items-center gap-4">
                <img src={member.avatar} alt={member.name} className="w-16 h-16 rounded-full" />
                <div>
                    <h2 className="text-xl font-bold">{member.name}</h2>
                    <p className="text-sm text-gray-400 capitalize">{member.role.replace('-', ' ')}</p>
                </div>
            </div>
            <button onClick={onClose}><Icon name="x" className="w-5 h-5" /></button>
        </div>

        <div className="flex-grow overflow-y-auto p-5 space-y-6">
            <div>
                <h3 className="text-sm font-semibold text-gray-400 mb-2">Reporting Structure</h3>
                {manager ? (
                     <p className="text-sm">Reports to: <span className="font-medium text-white">{manager.name}</span></p>
                ) : (
                     <p className="text-sm text-gray-500">Top-level manager.</p>
                )}
            </div>
            <div>
                <div className="flex justify-between items-center mb-3">
                    <h3 className="text-sm font-semibold text-gray-400">Skills</h3>
                    {canEdit && !isAddingSkill && (
                        <button onClick={() => setIsAddingSkill(true)} className="text-xs text-blue-400 hover:text-blue-300">
                            + Add Skill
                        </button>
                    )}
                </div>
                
                {isAddingSkill && (
                    <form onSubmit={handleAddSkill} className="flex gap-2 mb-3">
                        <input 
                            type="text" 
                            value={newSkill}
                            onChange={(e) => setNewSkill(e.target.value)}
                            placeholder="e.g. React"
                            className="bg-[#0D1117] border border-gray-600 rounded px-2 py-1 text-sm focus:outline-none focus:border-blue-500 w-full"
                            autoFocus
                        />
                        <button type="submit" className="text-xs bg-blue-600 px-2 py-1 rounded text-white">Add</button>
                        <button type="button" onClick={() => setIsAddingSkill(false)} className="text-xs text-gray-400">Cancel</button>
                    </form>
                )}

                <div className="flex flex-wrap gap-2">
                    {member.skills.map(skill => (
                        <span key={skill} className="px-2 py-1 text-xs font-medium bg-blue-900/50 text-blue-300 rounded-md flex items-center gap-2 group">
                            {skill}
                            {canEdit && (
                                <button onClick={() => handleRemoveSkill(skill)} className="opacity-0 group-hover:opacity-100 hover:text-red-400 transition-opacity">
                                    <Icon name="x" className="w-3 h-3" />
                                </button>
                            )}
                        </span>
                    ))}
                    {member.skills.length === 0 && <span className="text-xs text-gray-500 italic">No skills listed.</span>}
                </div>
            </div>
            <div>
                 <h3 className="text-sm font-semibold text-gray-400 mb-3">Active Tasks ({activeTasks.length})</h3>
                 <div className="space-y-2">
                    {activeTasks.length > 0 ? activeTasks.map(task => (
                        <div key={task.id} onClick={() => onTaskClick(task)} className="p-2 bg-[#0D1117] rounded-md cursor-pointer hover:bg-gray-800/50">
                           <p className="text-sm font-medium truncate">{task.title}</p>
                        </div>
                    )) : (
                        <p className="text-sm text-gray-500">No active tasks assigned.</p>
                    )}
                 </div>
            </div>
        </div>
      </div>
    </div>
  );
};