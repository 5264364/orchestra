import React from 'react';
import { InboxItem, Assignee } from '../types.ts';
import { Icon } from './Icons.tsx';

interface InboxWidgetProps {
  inboxItems: InboxItem[];
  assignees: { [key: string]: Assignee };
  onNavigateToInbox: () => void;
  onInboxItemClick: (item: InboxItem) => void;
}

const timeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return "just now";
}

export const InboxWidget: React.FC<InboxWidgetProps> = ({ inboxItems, onNavigateToInbox, onInboxItemClick, assignees }) => {
    const unreadItems = inboxItems.filter(item => !item.isRead).slice(0, 4);

    return (
        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 flex flex-col h-full">
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Icon name="bell" className="w-5 h-5 text-blue-400" />
                    Inbox
                </h3>
                <button onClick={onNavigateToInbox} className="text-sm text-blue-400 hover:underline">View all</button>
            </div>
            <div className="flex-grow space-y-3 overflow-y-auto">
                {unreadItems.length > 0 ? unreadItems.map(item => {
                    const sender = assignees[item.senderId];
                    return (
                        <div key={item.id} onClick={() => onInboxItemClick(item)} className="flex gap-3 cursor-pointer p-1 rounded-md hover:bg-gray-800/50">
                            <img src={sender?.avatar} alt={sender?.name} className="w-8 h-8 rounded-full flex-shrink-0 mt-1" />
                            <div>
                                <p className="text-sm text-gray-300 leading-tight">
                                    <span className="font-bold">{sender?.name}</span> {item.text}
                                </p>
                                <p className="text-xs text-gray-500 mt-0.5">{timeAgo(item.timestamp)}</p>
                            </div>
                        </div>
                    );
                }) : (
                    <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
                        <p className="text-sm">All caught up!</p>
                    </div>
                )}
            </div>
        </div>
    );
};