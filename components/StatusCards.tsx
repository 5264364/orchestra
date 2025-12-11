import React from 'react';
import { Task, Column, BoardFilters } from '../types.ts';
import { Icon } from './Icons.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface StatusCardsProps {
  tasks: Task[];
  columns: { [key: string]: Column };
  onNavigateWithFilter: (filters: BoardFilters) => void;
}

const cardStyles = {
    todo: 'border-t-blue-500',
    progress: 'border-t-yellow-500',
    review: 'border-t-purple-500',
    done: 'border-t-green-500',
};

const StatusCard: React.FC<{ title: string; count: number; icon: React.ReactNode; onClick: () => void; colorClass: string; }> = ({ title, count, icon, onClick, colorClass }) => (
    <div 
        onClick={onClick}
        className={`bg-[#161B22] border border-gray-800 rounded-lg p-5 flex items-center gap-4 hover:border-blue-500/50 transition-colors cursor-pointer border-t-4 ${colorClass}`}
    >
        <div className="bg-gray-800/50 p-3 rounded-lg">
            {icon}
        </div>
        <div>
            <p className="text-sm text-gray-400">{title}</p>
            <p className="text-2xl font-bold text-white">{count}</p>
        </div>
    </div>
);

export const StatusCards: React.FC<StatusCardsProps> = ({ tasks, columns, onNavigateWithFilter }) => {
    const { t } = useLanguage();
    const todoCount = columns['col-1']?.taskIds.length || 0;
    const inProgressCount = columns['col-2']?.taskIds.length || 0;
    const inReviewCount = columns['col-3']?.taskIds.length || 0;
    const doneCount = columns['col-4']?.taskIds.length || 0;

    const handleCardClick = (columnIds: string[]) => {
        onNavigateWithFilter({ columnIds });
    };

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatusCard 
                title={t('dashboard.todo')}
                count={todoCount}
                icon={<Icon name="kanban" className="w-6 h-6 text-blue-400" />} 
                onClick={() => handleCardClick(['col-1'])}
                colorClass={cardStyles.todo}
            />
            <StatusCard 
                title={t('dashboard.in_progress')}
                count={inProgressCount}
                icon={<Icon name="cog" className="w-6 h-6 text-yellow-400" />} 
                onClick={() => handleCardClick(['col-2'])}
                colorClass={cardStyles.progress}
            />
            <StatusCard 
                title={t('dashboard.in_review')}
                count={inReviewCount}
                icon={<Icon name="search" className="w-6 h-6 text-purple-400" />} 
                onClick={() => handleCardClick(['col-3'])}
                colorClass={cardStyles.review}
            />
            <StatusCard 
                title={t('dashboard.done')}
                count={doneCount}
                icon={<Icon name="check-badge" className="w-6 h-6 text-green-400" />} 
                onClick={() => handleCardClick(['col-4'])}
                colorClass={cardStyles.done}
            />
        </div>
    );
};