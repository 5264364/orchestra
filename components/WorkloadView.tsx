import React, { useState, useMemo } from 'react';
import { Assignee } from '../types.ts';

export interface WorkloadData {
    member: Assignee;
    active: number;
    inProgress: number;
    completed: number;
    workloadScore: number;
}

interface WorkloadViewProps {
    data: WorkloadData[];
    onMemberClick: (member: Assignee) => void;
}

type SortKey = keyof Omit<WorkloadData, 'member'> | 'name';

const getWorkloadBar = (score: number): { width: string; color: string; label: string } => {
    const maxScore = 20; // Arbitrary max score representing a full workload
    const percentage = Math.min((score / maxScore) * 100, 100);
    
    let color = 'bg-green-500';
    let label = 'Low';
    if (percentage > 75) {
        color = 'bg-red-500';
        label = 'High';
    } else if (percentage > 40) {
        color = 'bg-yellow-500';
        label = 'Medium';
    }
    
    return { width: `${percentage}%`, color, label };
};

const SortableHeader: React.FC<{
    sortKey: SortKey;
    currentSort: { key: SortKey; dir: 'asc' | 'desc' };
    onSort: (key: SortKey) => void;
    children: React.ReactNode;
    className?: string;
}> = ({ sortKey, currentSort, onSort, children, className }) => {
    const isSorting = currentSort.key === sortKey;
    return (
        <th onClick={() => onSort(sortKey)} className={`p-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-800/50 ${className}`}>
            <div className="flex items-center gap-1">
                {children}
                {isSorting && (currentSort.dir === 'asc' ? '▲' : '▼')}
            </div>
        </th>
    );
};

export const WorkloadView: React.FC<WorkloadViewProps> = ({ data, onMemberClick }) => {
    const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'workloadScore', dir: 'desc' });

    const handleSort = (key: SortKey) => {
        setSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));
    };

    const sortedData = useMemo(() => {
        return [...data].sort((a, b) => {
            let valA, valB;
            if (sort.key === 'name') {
                valA = a.member.name;
                valB = b.member.name;
            } else {
                valA = a[sort.key as keyof Omit<WorkloadData, 'member'>];
                valB = b[sort.key as keyof Omit<WorkloadData, 'member'>];
            }

            let comparison = 0;
            if (valA > valB) comparison = 1;
            else if (valA < valB) comparison = -1;
            
            return sort.dir === 'desc' ? comparison * -1 : comparison;
        });
    }, [data, sort]);

    return (
        <div className="bg-[#161B22] border border-gray-800 rounded-lg overflow-hidden">
            <table className="w-full">
                <thead className="bg-[#0D1117]">
                    <tr>
                        <SortableHeader sortKey="name" currentSort={sort} onSort={handleSort} className="w-1/3">Member</SortableHeader>
                        <SortableHeader sortKey="active" currentSort={sort} onSort={handleSort}>Active Tasks</SortableHeader>
                        <SortableHeader sortKey="inProgress" currentSort={sort} onSort={handleSort}>In Progress</SortableHeader>
                        <SortableHeader sortKey="completed" currentSort={sort} onSort={handleSort}>Completed (7d)</SortableHeader>
                        <SortableHeader sortKey="workloadScore" currentSort={sort} onSort={handleSort} className="w-1/4">Workload</SortableHeader>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-800">
                    {sortedData.map(item => {
                        const { width, color, label } = getWorkloadBar(item.workloadScore);
                        return (
                            <tr key={item.member.id} onClick={() => onMemberClick(item.member)} className="hover:bg-gray-800/50 cursor-pointer transition-colors">
                                <td className="p-3">
                                    <div className="flex items-center gap-3">
                                        <img src={item.member.avatar} alt={item.member.name} className="w-8 h-8 rounded-full" />
                                        <div>
                                            <p className="font-medium text-sm text-white">{item.member.name}</p>
                                            <p className="text-xs text-gray-400 capitalize">{item.member.role.replace('-', ' ')}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="p-3 text-sm text-center">{item.active}</td>
                                <td className="p-3 text-sm text-center">{item.inProgress}</td>
                                <td className="p-3 text-sm text-center">{item.completed}</td>
                                <td className="p-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-full bg-gray-700 rounded-full h-2 flex-grow">
                                            <div className={`h-2 rounded-full ${color}`} style={{ width }}></div>
                                        </div>
                                        <span className="text-xs text-gray-400 w-12 text-right">{label}</span>
                                    </div>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
