import React from 'react';
import { Task, Assignee } from '../types.ts';
import { Icon } from './Icons.tsx';

interface TaskPreviewCardProps {
  task: Task;
  status: string;
  taskAssignees: Assignee[];
  onClick: () => void;
}

export const TaskPreviewCard: React.FC<TaskPreviewCardProps> = ({ task, status, taskAssignees, onClick }) => {
  return (
    <div onClick={onClick} className="my-1 p-2 border border-gray-700 bg-[#0D1117] rounded-md cursor-pointer hover:bg-gray-800/50">
      <div className="flex justify-between items-center">
        <p className="text-sm font-medium text-gray-300 truncate">{task.title}</p>
        <span className="text-xs text-gray-400 bg-gray-700 px-2 py-0.5 rounded-full whitespace-nowrap">{status}</span>
      </div>
      <div className="flex items-center justify-between mt-2">
        <span className="text-xs text-gray-500 font-mono">{task.id}</span>
        <div className="flex -space-x-2">
          {taskAssignees.map(a => (
            <img key={a.id} src={a.avatar} alt={a.name} title={a.name} className="w-5 h-5 rounded-full border-2 border-[#0D1117]" />
          ))}
        </div>
      </div>
    </div>
  );
};