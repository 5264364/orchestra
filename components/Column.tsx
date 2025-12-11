import React, { useState, useRef, useEffect } from 'react';
import { Column as ColumnType, Task, Assignee } from '../types.ts';
import { TaskCard } from './TaskCard.tsx';
import { Icon } from './Icons.tsx';

interface ColumnProps {
  column: ColumnType;
  tasks: Task[];
  assignees: { [key: string]: Assignee };
  onDragStart: (e: React.DragEvent<HTMLDivElement>, taskId: string, columnId: string) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>, columnId: string) => void;
  onOpenAddTaskModal: (columnId: string) => void;
  onOpenTaskDetailModal: (task: Task) => void;
  onDelete: (columnId: string) => void;
  onDragLeave: () => void;
  isDraggedOver: boolean;
  onRename: (columnId: string) => void;
  onSetWipLimit: (columnId: string) => void;
  activelyBlockedTaskIds: Set<string>;
  onArchiveTask: (taskId: string) => void;
}

export const Column: React.FC<ColumnProps> = ({ 
    column, tasks, assignees, onDragStart, onDragOver, onDrop, 
    onOpenAddTaskModal, onOpenTaskDetailModal, onDelete, 
    onDragLeave, isDraggedOver, onRename, onSetWipLimit,
    activelyBlockedTaskIds, onArchiveTask
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  
  const isInboxColumn = column.title === 'Inbox';
  const isDoneColumn = column.title === 'Done';
  const wipLimit = column.wipLimit;
  const isOverWipLimit = wipLimit && wipLimit > 0 && tasks.length > wipLimit;


  return (
    <div className={`w-80 rounded-lg flex flex-col flex-shrink-0 h-full ${isInboxColumn ? 'bg-indigo-900/30' : 'bg-[#161B22]'}`}>
      <div className={`p-3 flex items-center justify-between border-b ${isOverWipLimit ? 'border-red-500/60' : 'border-gray-700/50'} transition-colors`}>
        <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-gray-200">{column.title}</h2>
            <span className={`text-xs rounded-full px-2 py-0.5 ${isOverWipLimit ? 'bg-red-900/50 text-red-300' : 'bg-gray-700 text-gray-400'}`}>
                {tasks.length}
                {wipLimit && wipLimit > 0 && ` / ${wipLimit}`}
            </span>
        </div>
        <div className="relative" ref={menuRef}>
            <button onClick={() => setIsMenuOpen(prev => !prev)} className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-gray-700/50">
                <Icon name="dots-horizontal" className="w-5 h-5" />
            </button>
            {isMenuOpen && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl z-20 py-1">
                    <button 
                        onClick={() => { onRename(column.id); setIsMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700/50 flex items-center gap-2"
                    >
                        Rename Column
                    </button>
                    <button 
                        onClick={() => { onSetWipLimit(column.id); setIsMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700/50 flex items-center gap-2"
                    >
                        Set WIP Limit
                    </button>
                    <div className="my-1 border-t border-gray-700/50"></div>
                    <button 
                        onClick={() => {
                            onDelete(column.id);
                            setIsMenuOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-900/50 flex items-center gap-2"
                    >
                        <Icon name="fire" className="w-4 h-4"/>
                        Delete Column
                    </button>
                </div>
            )}
        </div>
      </div>
      <div
        onDragOver={onDragOver}
        onDrop={(e) => onDrop(e, column.id)}
        onDragLeave={onDragLeave}
        className={`p-2 flex-grow overflow-y-auto transition-colors ${isDraggedOver ? 'bg-blue-900/20' : ''}`}
        style={{ minHeight: '100px' }}
      >
        {tasks.map(task => (
          <TaskCard
            key={task.id}
            task={task}
            assignees={assignees}
            columnId={column.id}
            onDragStart={onDragStart}
            onClick={() => onOpenTaskDetailModal(task)}
            isBlocked={activelyBlockedTaskIds.has(task.id)}
            onArchiveTask={onArchiveTask}
            isDoneColumn={isDoneColumn}
          />
        ))}
      </div>
      <div className="p-2 mt-auto">
        <button
          onClick={() => onOpenAddTaskModal(column.id)}
          className="w-full flex items-center justify-center gap-2 px-2 py-1.5 rounded-md hover:bg-gray-800 transition-colors duration-200 text-gray-400 hover:text-blue-400"
        >
          <Icon name="plus" className="w-4 h-4" />
          <span className="text-sm font-medium">New</span>
        </button>
      </div>
    </div>
  );
};