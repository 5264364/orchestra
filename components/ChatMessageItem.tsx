import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Icon } from './Icons.tsx';
import { Assignee, ChatMessage, Task, Column } from '../types.ts';
import { TaskPreviewCard } from './TaskPreviewCard.tsx';

const EMOJI_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

interface ChatMessageItemProps {
    message: ChatMessage;
    prevMessage: ChatMessage | null;
    sender: Assignee;
    isMe: boolean;
    onToggleReaction: (messageId: string, emoji: string) => void;
    allTasks: { [key: string]: Task };
    usersMap: { [key: string]: Assignee };
    taskToColumnMap: Map<string, Column>;
    onTaskClick: (task: Task) => void;
    searchQuery: string;
}

export const ChatMessageItem: React.FC<ChatMessageItemProps> = ({ 
    message, prevMessage, sender, isMe, onToggleReaction, 
    allTasks, usersMap, taskToColumnMap, onTaskClick, searchQuery
}) => {
    const [isHovering, setIsHovering] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const { currentUser } = useAuth();

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleCreateTask = () => {
        window.dispatchEvent(new CustomEvent('open-new-task-modal', {
            detail: { description: message.text }
        }));
        setIsMenuOpen(false);
    };

    const isContinuation = useMemo(() => {
        if (!prevMessage) return false;
        const timeDiff = new Date(message.timestamp).getTime() - new Date(prevMessage.timestamp).getTime();
        return prevMessage.senderId === message.senderId && timeDiff < 5 * 60 * 1000; // 5 minutes
    }, [message, prevMessage]);
    
    const renderMessageContent = () => {
        const taskAndMentionRegex = /(task-\d+|@\w+)/g;
        const initialParts = message.text.split(taskAndMentionRegex);
    
        const renderedParts = initialParts.map((part, index) => {
          if (part.match(/^task-\d+$/) && allTasks[part]) {
            const task = allTasks[part];
            const status = taskToColumnMap.get(task.id)?.title || 'Unknown';
            const taskAssignees = task.assigneeIds.map(id => usersMap[id]).filter(Boolean);
            return (
              <TaskPreviewCard 
                key={`${message.id}-task-${index}`}
                task={task}
                status={status}
                taskAssignees={taskAssignees}
                onClick={() => onTaskClick(task)}
              />
            );
          }
          if (part.match(/^@\w+$/)) {
            const userName = part.substring(1).toLowerCase();
            const user = Object.values(usersMap).find((u: Assignee) => u.name.toLowerCase() === userName);
            if (user) {
              return <strong key={`${message.id}-mention-${index}`} className="text-blue-400 bg-blue-900/50 p-0.5 rounded-sm">{part}</strong>;
            }
          }
          return part;
        });

        if (!searchQuery) {
            return renderedParts;
        }

        const highlightRegex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');

        return renderedParts.flatMap((part, index) => {
            if (typeof part === 'string') {
                return part.split(highlightRegex).map((textSegment, i) => {
                    if (textSegment.toLowerCase() === searchQuery.toLowerCase()) {
                        return <mark key={`${index}-${i}`} className="bg-yellow-400 text-black rounded-sm px-0.5">{textSegment}</mark>;
                    }
                    return textSegment;
                });
            }
            return part; // Return non-string components (like TaskPreviewCard) as is
        });
    };

    if (!currentUser) return null;

    return (
        <div 
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
            className={`flex items-start gap-3 group relative ${isMe ? 'flex-row-reverse' : ''} ${isContinuation ? 'mt-1' : 'mt-4'}`}
        >
            <div className="w-8 h-8 flex-shrink-0">
                {!isContinuation && <img src={sender.avatar} alt={sender.name} className="w-8 h-8 rounded-full" />}
            </div>
            
            <div className={`flex flex-col max-w-lg ${isMe ? 'items-end' : 'items-start'}`}>
                {!isContinuation && (
                    <div className="flex items-baseline gap-2 mb-1">
                        <span className="text-sm font-bold text-gray-300">{sender.name}</span>
                        <span className="text-xs text-gray-500">
                            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>
                )}
                
                <div className={`relative px-3 py-2 rounded-lg ${isMe ? 'bg-blue-600 text-white' : 'bg-gray-700'}`}>
                    <div className="whitespace-pre-wrap break-words">{renderMessageContent()}</div>
                    
                    {message.reactions && Object.keys(message.reactions).length > 0 && (
                        <div className="absolute -bottom-5 left-2 flex gap-1.5">
                            {Object.entries(message.reactions).map(([emoji, userIds]: [string, string[]]) => 
                                userIds.length > 0 && (
                                    <button 
                                        key={emoji} 
                                        onClick={() => onToggleReaction(message.id, emoji)}
                                        className={`px-1.5 py-0.5 rounded-full text-xs border flex items-center gap-1 transition-colors ${
                                            userIds.includes(currentUser.id) ? 'bg-blue-800 border-blue-500' : 'bg-gray-800/80 border-gray-600/80 hover:bg-gray-700'
                                        }`}
                                    >
                                        <span>{emoji}</span>
                                        <span className="font-semibold">{userIds.length}</span>
                                    </button>
                                )
                            )}
                        </div>
                    )}
                </div>
            </div>

            {isHovering && (
                <div className="absolute top-[-16px] flex items-center gap-1 z-10" style={isMe ? { left: '45px'} : { right: '45px' }}>
                    <div className="bg-[#1F2937] border border-gray-700 rounded-full p-0.5 flex gap-0.5 shadow-lg">
                        {EMOJI_REACTIONS.map(emoji => (
                            <button key={emoji} onClick={() => onToggleReaction(message.id, emoji)} className="p-1.5 rounded-full hover:bg-gray-700/50 transition-colors text-sm leading-none">
                                {emoji}
                            </button>
                        ))}
                    </div>
                    <div ref={menuRef}>
                        <button onClick={() => setIsMenuOpen(p => !p)} className="p-1.5 bg-[#1F2937] border border-gray-700 rounded-full hover:bg-gray-700/50 shadow-lg">
                            <Icon name="dots-horizontal" className="w-4 h-4" />
                        </button>
                        {isMenuOpen && (
                            <div className="absolute top-full right-0 mt-1 w-40 bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl py-1">
                                <button onClick={handleCreateTask} className="w-full text-left px-3 py-1.5 text-sm hover:bg-gray-700/50">Create Task from Message</button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};