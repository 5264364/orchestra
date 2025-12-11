import React, { useMemo } from 'react';
import { Task } from '../types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Icon } from './Icons.tsx';

interface DailyFocusProps {
  tasks: Task[];
  onTaskClick: (task: Task) => void;
}

const isToday = (someDate: Date) => {
    const today = new Date();
    return someDate.getDate() === today.getDate() &&
           someDate.getMonth() === today.getMonth() &&
           someDate.getFullYear() === today.getFullYear();
};

export const DailyFocus: React.FC<DailyFocusProps> = ({ tasks, onTaskClick }) => {
    const { currentUser } = useAuth();
    
    const todaysTasks = useMemo(() => {
        if (!currentUser) return [];
        return tasks.filter(task => 
            task.assigneeIds.includes(currentUser.id) &&
            task.dueDate &&
            isToday(new Date(task.dueDate))
        ).slice(0, 5); // Limit to 5 for the widget
    }, [tasks, currentUser]);

    return (
        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 h-full flex flex-col">
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <Icon name="fire" className="w-5 h-5 text-yellow-400" />
                Today's Focus
            </h3>
            {todaysTasks.length > 0 ? (
                <ul className="space-y-3">
                    {todaysTasks.map(task => (
                        <li 
                            key={task.id}
                            onClick={() => onTaskClick(task)}
                            className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-800 cursor-pointer transition-colors"
                        >
                            <Icon name="check-badge" className="w-5 h-5 text-gray-500" />
                            <span className="text-sm font-medium text-gray-300 flex-grow truncate" title={task.title}>{task.title}</span>
                            <span className={`capitalize text-xs font-semibold px-2 py-0.5 rounded-full border ${
                                task.priority === 'high' ? 'border-orange-700 text-orange-300' :
                                task.priority === 'urgent' ? 'border-red-700 text-red-300' :
                                'border-gray-600 text-gray-400'
                            }`}>{task.priority}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="flex flex-col items-center justify-center flex-grow text-center text-gray-500">
                    <Icon name="calendar" className="w-10 h-10 mb-2" />
                    <p className="text-sm">No tasks due today for you.</p>
                    <p className="text-xs">Enjoy your day!</p>
                </div>
            )}
        </div>
    );
};
