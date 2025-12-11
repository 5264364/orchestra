import React, { useMemo } from 'react';
// Fix: Add file extensions to imports
import { Task, Assignee } from '../types.ts';
import { Icon } from './Icons.tsx';

interface TaskCardProps {
  task: Task;
  assignees: { [key: string]: Assignee };
  columnId: string;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, taskId: string, columnId: string) => void;
  onClick: () => void;
  isBlocked: boolean;
  onArchiveTask: (taskId: string) => void;
  isDoneColumn: boolean;
}

const priorityClasses = {
  low: 'bg-blue-900/50 text-blue-300 border-blue-700/50',
  medium: 'bg-yellow-900/50 text-yellow-300 border-yellow-700/50',
  high: 'bg-orange-900/50 text-orange-300 border-orange-700/50',
  urgent: 'bg-red-900/50 text-red-300 border-red-700/50',
};

export const TaskCard: React.FC<TaskCardProps> = ({ task, assignees, columnId, onDragStart, onClick, isBlocked, onArchiveTask, isDoneColumn }) => {
  const taskAssignees = task.assigneeIds.map(id => assignees[id]).filter(Boolean);

  const handleTaskDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    onDragStart(e, task.id, columnId);
    e.stopPropagation(); // Prevent event from bubbling up to the column draggable container
  };

  const handleArchiveClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onArchiveTask(task.id);
  };

  const checklistProgress = useMemo(() => {
    if (!task.checklist || task.checklist.length === 0) return null;
    const completed = task.checklist.filter(item => item.completed).length;
    return { completed, total: task.checklist.length };
  }, [task.checklist]);

  const isTaskOverdue = useMemo(() => {
    if (!task.dueDate || isDoneColumn) return false;
    const dueDate = new Date(task.dueDate);
    const today = new Date();
    // Set hours to 0 to compare dates only, not time. A task is overdue if its due date is before today.
    dueDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);
    return dueDate < today;
  }, [task.dueDate, isDoneColumn]);


  return (
    <div
      draggable
      onDragStart={handleTaskDragStart}
      onClick={onClick}
      className="bg-[#0D1117] border border-gray-700/50 rounded-lg p-3 mb-2 cursor-pointer hover:bg-gray-800/50 transition-colors duration-200 shadow-sm"
    >
      <div className="flex justify-between items-start">
        <p className="text-sm font-medium text-gray-200 pr-2">{task.title}</p>
        <div className={`capitalize text-xs font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 ${priorityClasses[task.priority]}`}>
          {task.priority}
        </div>
      </div>
      <div className="flex items-center justify-between mt-3">
        {/* Left Side: Assignees */}
        <div className="flex -space-x-2">
            {taskAssignees.map(assignee => (
                <img
                key={assignee.id}
                src={assignee.avatar}
                alt={assignee.name}
                title={assignee.name}
                className="w-6 h-6 rounded-full border-2 border-[#0D1117]"
                />
            ))}
        </div>

        {/* Right Side: Metadata & Actions */}
        <div className="flex items-center gap-3 text-xs text-gray-500">
            {isBlocked && (
                <div title={`Blocked by: ${task.blockedBy?.join(', ')}`}>
                <Icon name="lock-closed" className="w-4 h-4 text-red-400" />
                </div>
            )}
            
            {task.attachmentIds && task.attachmentIds.length > 0 && (
                <div className="flex items-center gap-1" title={`${task.attachmentIds.length} attachments`}>
                <Icon name="link" className="w-4 h-4" />
                <span>{task.attachmentIds.length}</span>
                </div>
            )}

            {checklistProgress && checklistProgress.total > 0 && (
                <div className="flex items-center gap-1" title={`Checklist: ${checklistProgress.completed}/${checklistProgress.total} completed`}>
                <Icon name="clipboard-list" className="w-4 h-4" />
                <span>{`${checklistProgress.completed}/${checklistProgress.total}`}</span>
                </div>
            )}

            {task.comments && task.comments.length > 0 && (
                <div className="flex items-center gap-1" title={`${task.comments.length} comments`}>
                <Icon name="chat" className="w-4 h-4" />
                <span>{task.comments.length}</span>
                </div>
            )}

            {task.dueDate && (
                <div className={`flex items-center gap-1 ${isTaskOverdue ? 'text-red-400 font-semibold' : ''}`}>
                <Icon name="clock" className="w-4 h-4" />
                <span>{new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                </div>
            )}

            {isDoneColumn && (
                <button
                onClick={handleArchiveClick}
                title="Archive Task"
                className="p-1 -mr-1 rounded-md text-gray-400 hover:bg-blue-600 hover:text-white transition-colors"
                >
                <Icon name="archive" className="w-4 h-4" />
                </button>
            )}
        </div>
      </div>
    </div>
  );
};