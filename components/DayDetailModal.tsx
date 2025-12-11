import React from 'react';
import { Task, Assignee } from '../types';
import { Icon } from './Icons';

interface DayDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  date: Date | null;
  tasks: Task[];
  assignees: { [key: string]: Assignee };
  onTaskClick: (task: Task) => void;
}

export const DayDetailModal: React.FC<DayDetailModalProps> = ({ isOpen, onClose, date, tasks, assignees, onTaskClick }) => {
  if (!isOpen || !date) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-50 w-full max-w-md">
        <div className="p-4 border-b border-gray-700/50 flex justify-between items-center">
          <h2 className="font-bold text-lg">
            Tasks for {date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-700">
            <Icon name="x" className="w-5 h-5" />
          </button>
        </div>
        <div className="p-4 max-h-96 overflow-y-auto">
          {tasks.length > 0 ? (
            <ul className="space-y-2">
              {tasks.map(task => (
                <li 
                  key={task.id} 
                  onClick={() => onTaskClick(task)}
                  className="p-3 bg-[#0D1117] rounded-md cursor-pointer hover:bg-gray-800"
                >
                  <p className="font-medium text-sm">{task.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {task.assigneeIds.map(id => assignees[id] && (
                      <img
                        key={id}
                        src={assignees[id].avatar}
                        alt={assignees[id].name}
                        title={assignees[id].name}
                        className="w-5 h-5 rounded-full"
                      />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-400 text-center py-8">No tasks due on this day.</p>
          )}
        </div>
      </div>
    </div>
  );
};
