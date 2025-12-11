import React, { useState, useMemo } from 'react';
import { InboxItem, Assignee, Task } from '../types.ts';
import { PageHeader } from './PageHeader.tsx';
import { InboxListItem } from './InboxListItem.tsx';
import { Icon } from './Icons.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface InboxPageProps {
  items: InboxItem[];
  assignees: { [key: string]: Assignee };
  tasks: { [key: string]: Task };
  onItemClick: (item: InboxItem) => void;
  onToggleRead: (itemId: string) => void;
  onArchiveItem: (itemId: string) => void;
  onMarkAllAsRead: () => void;
  onArchiveAllRead: () => void;
}

type InboxView = 'active' | 'archived';

export const InboxPage: React.FC<InboxPageProps> = ({ 
    items, assignees, tasks, onItemClick, 
    onToggleRead, onArchiveItem, onMarkAllAsRead, onArchiveAllRead
}) => {
  const [activeView, setActiveView] = useState<InboxView>('active');
  const { t } = useLanguage();

  const filteredItems = useMemo(() => {
    return items.filter(item => {
        if (activeView === 'active') return !item.archived;
        if (activeView === 'archived') return item.archived;
        return true;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [items, activeView]);

  return (
    <>
      <PageHeader title={t('nav.inbox')} subtitle={t('header.inbox_sub')} />
      <main className="flex-grow p-4 flex flex-col">
        <div className="bg-[#161B22] border border-gray-800 rounded-lg flex flex-col flex-grow">
            <div className="p-2 border-b border-gray-800 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <button 
                        onClick={() => setActiveView('active')}
                        className={`px-3 py-1 text-sm rounded-md ${activeView === 'active' ? 'bg-blue-600 text-white' : 'hover:bg-gray-800'}`}
                    >
                        {t('inbox.active')}
                    </button>
                    <button 
                        onClick={() => setActiveView('archived')}
                        className={`px-3 py-1 text-sm rounded-md ${activeView === 'archived' ? 'bg-blue-600 text-white' : 'hover:bg-gray-800'}`}
                    >
                        {t('inbox.archived')}
                    </button>
                </div>
                <div className="flex items-center gap-4">
                    <button onClick={onMarkAllAsRead} className="text-sm text-blue-400 hover:underline">{t('inbox.mark_all_read')}</button>
                    <button onClick={onArchiveAllRead} className="text-sm text-blue-400 hover:underline">{t('inbox.archive_read')}</button>
                </div>
            </div>
            {filteredItems.length > 0 ? (
                <ul className="divide-y divide-gray-800 overflow-y-auto">
                    {filteredItems.map(item => (
                        <InboxListItem
                            key={item.id}
                            item={item}
                            sender={assignees[item.senderId]}
                            task={tasks[item.taskId]}
                            onItemClick={onItemClick}
                            onToggleRead={onToggleRead}
                            onArchiveItem={onArchiveItem}
                        />
                    ))}
                </ul>
            ) : (
                <div className="flex-grow flex flex-col items-center justify-center text-gray-500">
                    <Icon name="check-badge" className="w-12 h-12 mb-4" />
                    <h3 className="text-lg font-semibold">
                        {activeView === 'active' ? t('inbox.empty_active') : t('inbox.empty_archived')}
                    </h3>
                    <p className="text-sm">
                        {activeView === 'active' ? t('inbox.empty_active_desc') : t('inbox.empty_archived_desc')}
                    </p>
                </div>
            )}
        </div>
      </main>
    </>
  );
};