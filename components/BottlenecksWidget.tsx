import React, { useMemo } from 'react';
import { Task, Column } from '../types.ts';
import { Icon } from './Icons.tsx';

interface BottlenecksWidgetProps {
  tasks: Task[];
  columns: { [key: string]: Column };
  onTaskClick: (task: Task) => void;
}

const timeSince = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    const interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d";
    const hours = seconds / 3600;
    if (hours > 1) return Math.floor(hours) + "h";
    const minutes = seconds / 60;
    if (minutes > 1) return Math.floor(minutes) + "m";

    return "Now";
}

export const BottlenecksWidget: React.FC<BottlenecksWidgetProps> = ({ tasks, columns, onTaskClick }) => {
    const bottleneckTasks = useMemo(() => {
        // Fix: Cast Object.values(columns) to Column[] to ensure correct type inference for `find`.
        const reviewColumn = (Object.values(columns) as Column[]).find((c) => c.title === 'In Review');
        const tasksMap = new Map(tasks.map(task => [task.id, task]));
        
        // Tasks in review for a long time (more than 2 days)
        const oldInReviewTasks = reviewColumn
            ? reviewColumn.taskIds
                .map(id => tasksMap.get(id))
                .filter((t): t is Task => !!t)
                .filter(t => new Date().getTime() - new Date(t.lastModified).getTime() > 2 * 24 * 60 * 60 * 1000) // Older than 2 days
                .sort((a, b) => new Date(a.lastModified).getTime() - new Date(b.lastModified).getTime())
                .map(t => ({ task: t, reason: `In Review for ${timeSince(t.lastModified)}` }))
            : [];
            
        // Tasks blocking many other tasks
        const topBlockers = tasks
            .filter(t => !t.archived && t.blocking && t.blocking.length > 0)
            .sort((a, b) => (b.blocking?.length || 0) - (a.blocking?.length || 0))
            .map(t => ({ task: t, reason: `Blocking ${t.blocking?.length} task(s)`}));

        // Combine, remove duplicates, and take the top 5
        const allBottlenecks = [...oldInReviewTasks, ...topBlockers];
        const uniqueBottlenecks = Array.from(new Map(allBottlenecks.map(item => [item.task.id, item])).values());
        
        // Sort again by reason severity
        uniqueBottlenecks.sort((a, b) => {
            const aVal = a.reason.includes("Blocking") ? (a.task.blocking?.length || 0) * 10 : 1;
            const bVal = b.reason.includes("Blocking") ? (b.task.blocking?.length || 0) * 10 : 1;
            return bVal - aVal;
        });

        return uniqueBottlenecks.slice(0, 5);
    }, [tasks, columns]);
  
    return (
        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 h-full flex flex-col min-h-[300px]">
            <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <Icon name="fire" className="w-5 h-5 text-red-500" />
                Potential Bottlenecks
            </h3>
            {bottleneckTasks.length > 0 ? (
                <ul className="space-y-2">
                    {bottleneckTasks.map(({ task, reason }) => (
                        <li 
                            key={task.id}
                            onClick={() => onTaskClick(task)}
                            className="flex items-center justify-between p-2 rounded-md hover:bg-gray-800 cursor-pointer transition-colors"
                        >
                            <span className="text-sm font-medium text-gray-300 flex-grow truncate" title={task.title}>{task.title}</span>
                            <span className="text-xs font-semibold text-red-400 bg-red-900/50 px-2 py-0.5 rounded-full whitespace-nowrap">
                                {reason}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="flex flex-col items-center justify-center flex-grow text-center text-gray-500">
                    <Icon name="check-badge" className="w-10 h-10 mb-2 text-green-500"/>
                    <p className="text-sm">No significant bottlenecks detected.</p>
                </div>
            )}
        </div>
    );
};