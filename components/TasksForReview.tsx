import React, { useMemo } from 'react';
import { Task, Assignee, Column } from '../types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Icon } from './Icons.tsx';

interface TasksForReviewProps {
  tasks: Task[];
  columns: { [key: string]: Column };
  assignees: { [key: string]: Assignee };
  onTaskClick: (task: Task) => void;
}

export const TasksForReview: React.FC<TasksForReviewProps> = ({ tasks, columns, assignees, onTaskClick }) => {
  const { currentUser } = useAuth();
  
  const tasksInReview = useMemo(() => {
    if (!currentUser) return [];

    // Fix: Explicitly type `c` as `Column` to resolve type inference issue.
    // Cast the result of find to the correct type to prevent `reviewColumn` from being `unknown`.
    const reviewColumn = Object.values(columns).find((c: Column) => c.title === 'In Review') as Column | undefined;
    if (!reviewColumn) return [];

    // Fix: Use a Map for efficient O(1) task lookup instead of repeated `find()` calls.
    const tasksMap = new Map(tasks.map(task => [task.id, task]));

    return reviewColumn.taskIds
      .map(taskId => tasksMap.get(taskId))
      .filter((task): task is Task => !!task)
      .slice(0, 5); // Limit for widget

  }, [tasks, columns, currentUser]);

  return (
    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 h-full flex flex-col">
      <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
        <Icon name="search" className="w-5 h-5 text-purple-400" />
        Tasks for Review
      </h3>
      {tasksInReview.length > 0 ? (
        <ul className="space-y-2">
          {tasksInReview.map(task => {
              const taskAssignees = task.assigneeIds.map(id => assignees[id]).filter(Boolean);
              return (
                  <li key={task.id} onClick={() => onTaskClick(task)} className="p-2 rounded-md hover:bg-gray-800 cursor-pointer transition-colors">
                      <p className="text-sm font-medium text-gray-300 truncate" title={task.title}>{task.title}</p>
                      <div className="flex items-center justify-between mt-1">
                          <div className="flex -space-x-2">
                              {taskAssignees.map(a => (
                                  <img key={a.id} src={a.avatar} alt={a.name} title={a.name} className="w-5 h-5 rounded-full border border-[#161B22]" />
                              ))}
                          </div>
                          {task.dueDate && <span className="text-xs text-gray-500">{new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
                      </div>
                  </li>
              )
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-center justify-center flex-grow text-center text-gray-500">
          <p className="text-sm">No tasks are currently in review.</p>
        </div>
      )}
    </div>
  );
};