import React from 'react';
import { InboxItem, Assignee } from '../types.ts';
import { Icon } from './Icons.tsx';

interface NotificationPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  items: InboxItem[];
  assignees: { [key: string]: Assignee };
  onItemClick: (item: InboxItem) => void;
  onMarkAllRead: () => void;
  onViewAll: () => void;
}

const timeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({ 
    isOpen, onClose, items, assignees, onItemClick, onMarkAllRead, onViewAll 
}) => {
    if (!isOpen) return null;

    const unreadItems = items.filter(i => !i.isRead);
    const displayItems = unreadItems.length > 0 ? unreadItems.slice(0, 5) : items.slice(0, 5);

    return (
        <div className="absolute top-full right-0 mt-2 w-80 bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl z-50 overflow-hidden flex flex-col">
            <div className="p-3 border-b border-gray-700 flex justify-between items-center bg-[#161B22]">
                <h3 className="text-sm font-bold text-white">Notifications</h3>
                {unreadItems.length > 0 && (
                    <button onClick={onMarkAllRead} className="text-xs text-blue-400 hover:text-blue-300">
                        Mark all read
                    </button>
                )}
            </div>
            
            <div className="max-h-80 overflow-y-auto">
                {displayItems.length > 0 ? (
                    displayItems.map(item => {
                        const sender = assignees[item.senderId];
                        return (
                            <div 
                                key={item.id} 
                                onClick={() => { onItemClick(item); onClose(); }}
                                className={`p-3 border-b border-gray-700/50 hover:bg-gray-700/50 cursor-pointer flex gap-3 ${!item.isRead ? 'bg-blue-900/10' : ''}`}
                            >
                                <div className="relative flex-shrink-0">
                                    <img src={sender?.avatar} alt={sender?.name} className="w-8 h-8 rounded-full" />
                                    {!item.isRead && <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-500 rounded-full border-2 border-[#1F2937]"></div>}
                                </div>
                                <div className="flex-grow min-w-0">
                                    <p className="text-xs text-gray-300 line-clamp-2">
                                        <span className="font-bold text-white mr-1">{sender?.name}</span>
                                        {item.text}
                                    </p>
                                    <p className="text-[10px] text-gray-500 mt-1">{timeAgo(item.timestamp)}</p>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="p-8 text-center text-gray-500">
                        <Icon name="bell" className="w-8 h-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No notifications</p>
                    </div>
                )}
            </div>

            <button 
                onClick={() => { onViewAll(); onClose(); }}
                className="p-2 text-center text-xs font-medium text-gray-400 hover:text-white hover:bg-gray-700/50 transition-colors border-t border-gray-700 bg-[#161B22]"
            >
                View all notifications
            </button>
        </div>
    );
};