import React from 'react';
import { InboxItem, Assignee, Task, InboxItemType } from '../types.ts';
import { Icon, IconName } from './Icons.tsx';

interface InboxListItemProps {
  item: InboxItem;
  sender?: Assignee;
  task?: Task;
  onItemClick: (item: InboxItem) => void;
  onToggleRead: (itemId: string) => void;
  onArchiveItem: (itemId: string) => void;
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

const getNotificationDetails = (item: InboxItem, sender?: Assignee, task?: Task): { icon: IconName; message: React.ReactNode } => {
    const senderName = <strong className="font-semibold text-white">{sender?.name || 'Someone'}</strong>;
    const taskTitle = <em className="font-medium text-blue-400 not-italic">"{task?.title || 'a task'}"</em>;

    switch (item.type) {
        case 'assignment':
            return { icon: 'user', message: <>{senderName} assigned you to {taskTitle}.</> };
        case 'comment':
            return { icon: 'chat', message: <>{senderName} commented on {taskTitle}.</> };
        case 'mention':
            return { icon: 'chat', message: <>{senderName} mentioned you on {taskTitle}.</> };
        case 'status_change':
            return { 
                icon: 'kanban', 
                message: <>{senderName} changed status of {taskTitle} from <strong>{item.previousValue}</strong> to <strong>{item.newValue}</strong>.</> 
            };
        case 'due_date_change':
            return { 
                icon: 'calendar', 
                message: <>{senderName} changed the due date for {taskTitle} to <strong>{item.newValue}</strong>.</> 
            };
        case 'dependency_unblocked':
            return { 
                icon: 'link', 
                message: <>The task {taskTitle} is now unblocked.</> 
            };
        default:
            return { icon: 'bell', message: <>{senderName} {item.text}</> };
    }
};

export const InboxListItem: React.FC<InboxListItemProps> = ({ item, sender, task, onItemClick, onToggleRead, onArchiveItem }) => {
    const { icon, message } = getNotificationDetails(item, sender, task);
    
    return (
        <li className={`p-4 flex gap-4 items-start transition-colors group ${item.isRead ? 'hover:bg-gray-800/30' : 'bg-blue-900/20 hover:bg-blue-900/40'}`}>
            <div className="mt-1 flex-shrink-0">
                <Icon name={icon} className="w-5 h-5 text-gray-400" />
            </div>
            <div className="flex-grow">
                <div className="text-sm text-gray-300">
                    {message}
                </div>
                <p className="text-xs text-gray-500 mt-1">{timeAgo(item.timestamp)}</p>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                    onClick={() => onItemClick(item)} 
                    title="View Task"
                    className="p-2 rounded-md text-gray-400 hover:bg-gray-700/50 hover:text-white"
                >
                    <Icon name="tasks" className="w-4 h-4" />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onToggleRead(item.id); }}
                    title={item.isRead ? "Mark as unread" : "Mark as read"}
                    className="p-2 rounded-md text-gray-400 hover:bg-gray-700/50 hover:text-white"
                >
                    <Icon name={item.isRead ? 'mail' : 'check-badge'} className="w-4 h-4" />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onArchiveItem(item.id); }}
                    title="Archive"
                    className="p-2 rounded-md text-gray-400 hover:bg-gray-700/50 hover:text-white"
                >
                    <Icon name="archive" className="w-4 h-4" />
                </button>
            </div>
        </li>
    );
};