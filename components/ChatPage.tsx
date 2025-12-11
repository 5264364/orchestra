import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Icon } from './Icons.tsx';
import { Assignee, ChatChannel, ChatMessage, Task, Column, InboxItem } from '../types.ts';
import { CreateChannelModal } from './CreateChannelModal.tsx';
import { 
    fetchChatChannels, 
    fetchUsersForDM, 
    fetchChatMessages, 
    saveChatMessage, 
    saveChatChannel, 
    getDmConversationId, 
    updateMessageReactions,
    updateTypingStatus,
    listenForTypingStatus
} from '../services/firebaseService.ts';
import { ChatMessageItem } from './ChatMessageItem.tsx';

interface ChatPageProps {
    tasks: { [key: string]: Task };
    assignees: { [key: string]: Assignee };
    columns: { [key: string]: Column };
    initialConversationId: string | null;
    onClearInitialConversation: () => void;
    onTaskClick: (task: Task) => void;
}

const ChatSidebar: React.FC<{
    channels: ChatChannel[];
    dms: Assignee[];
    activeConversationId: string | null;
    onSelectConversation: (id: string) => void;
    onOpenCreateChannel: () => void;
}> = ({ channels, dms, activeConversationId, onSelectConversation, onOpenCreateChannel }) => {
    const { currentUser } = useAuth();
    
    return (
        <div className="w-64 bg-[#0D1117] border-r border-gray-800 flex flex-col flex-shrink-0">
            <div className="p-4 border-b border-gray-800">
                <h2 className="font-bold text-lg">Chat</h2>
            </div>
            <div className="flex-grow overflow-y-auto p-2">
                <div className="mb-4">
                    <div className="flex justify-between items-center px-2 mb-1">
                        <h3 className="text-sm font-semibold text-gray-400">Channels</h3>
                        <button onClick={onOpenCreateChannel} className="text-gray-500 hover:text-white"><Icon name="plus" className="w-4 h-4" /></button>
                    </div>
                    {channels.map(ch => (
                        <button key={ch.id} onClick={() => onSelectConversation(ch.id)} className={`w-full text-left px-2 py-1.5 rounded-md text-sm flex items-center gap-2 ${activeConversationId === ch.id ? 'bg-blue-600/50 text-white' : 'hover:bg-gray-800/50'}`}>
                           {ch.isPrivate ? <Icon name="lock-closed" className="w-4 h-4"/> : <span>#</span>} {ch.name}
                        </button>
                    ))}
                </div>
                <div>
                     <h3 className="text-sm font-semibold text-gray-400 px-2 mb-1">Direct Messages</h3>
                     {/* Fix: Add explicit type annotation to `dm` to prevent type inference issues. */}
                     {dms.map((dm: Assignee) => {
                        const conversationIdForThisDm = currentUser ? getDmConversationId(currentUser.id, dm.id) : '';
                        const isActive = activeConversationId === conversationIdForThisDm;
                        return (
                            <button key={dm.id} onClick={() => onSelectConversation(dm.id)} className={`w-full text-left px-2 py-1.5 rounded-md text-sm flex items-center gap-2 ${isActive ? 'bg-blue-600/50 text-white' : 'hover:bg-gray-800/50'}`}>
                                <img src={dm.avatar} alt={dm.name} className="w-5 h-5 rounded-full" /> {dm.name}
                            </button>
                        );
                     })}
                </div>
            </div>
        </div>
    );
};

export const ChatWindow: React.FC<{
    conversation: ChatChannel | Assignee | null;
    messages: ChatMessage[];
    onSendMessage: (text: string) => void;
    onToggleReaction: (messageId: string, emoji: string) => void;
    onTyping: () => void;
    usersMap: { [key: string]: Assignee };
    allTasks: { [key: string]: Task };
    taskToColumnMap: Map<string, Column>;
    onTaskClick: (task: Task) => void;
    searchQuery: string;
    onSearchChange: (query: string) => void;
    typingUsers: Assignee[];
}> = ({ 
    conversation, messages, onSendMessage, onToggleReaction, onTyping,
    usersMap, allTasks, taskToColumnMap, onTaskClick,
    searchQuery, onSearchChange, typingUsers 
}) => {
    const [newMessage, setNewMessage] = useState('');
    const { currentUser } = useAuth();
    const messagesEndRef = useRef<null | HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    if (!conversation) return (
        <div className="flex-grow flex items-center justify-center text-gray-500">
            <p>Select a conversation to start chatting.</p>
        </div>
    );

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (newMessage.trim()) {
            onSendMessage(newMessage);
            setNewMessage('');
        }
    };
    
    const isChannel = 'memberIds' in conversation;

    const filteredMessages = useMemo(() => {
        if (!searchQuery) return messages;
        return messages.filter(msg => 
            msg.text.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [messages, searchQuery]);

    const typingIndicatorText = useMemo(() => {
        if (typingUsers.length === 0) return null;
        if (typingUsers.length === 1) return `${typingUsers[0].name} is typing...`;
        if (typingUsers.length === 2) return `${typingUsers[0].name} and ${typingUsers[1].name} are typing...`;
        return `${typingUsers.length} people are typing...`;
    }, [typingUsers]);

    return (
        <div className="flex-grow flex flex-col">
            <div className="p-4 border-b border-gray-800 flex-shrink-0 flex justify-between items-center">
                <div>
                    <h3 className="font-bold">{isChannel ? `# ${conversation.name}` : conversation.name}</h3>
                    {isChannel && <p className="text-sm text-gray-400">{conversation.description}</p>}
                </div>
                <div className="relative">
                    <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                        type="search"
                        placeholder="Search messages..."
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="bg-[#0D1117] border border-gray-700/50 rounded-md pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-56"
                    />
                </div>
            </div>
            <div className="flex-grow p-4 overflow-y-auto">
                {filteredMessages.map((msg, index) => {
                    const sender = usersMap[msg.senderId];
                    if (!sender) return null;
                    const isMe = sender.id === currentUser?.id;
                    const prevMessage = index > 0 ? messages[index - 1] : null;
                    return (
                        <ChatMessageItem
                            key={msg.id}
                            message={msg}
                            prevMessage={prevMessage}
                            sender={sender}
                            isMe={isMe}
                            onToggleReaction={onToggleReaction}
                            allTasks={allTasks}
                            usersMap={usersMap}
                            taskToColumnMap={taskToColumnMap}
                            onTaskClick={onTaskClick}
                            searchQuery={searchQuery}
                        />
                    )
                })}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-4 border-t border-gray-800 flex-shrink-0">
                {typingIndicatorText && (
                    <div className="h-5 text-xs text-gray-400 italic mb-1">
                        {typingIndicatorText}
                    </div>
                )}
                <form onSubmit={handleSend}>
                    <input 
                        type="text"
                        value={newMessage}
                        onChange={e => {
                            setNewMessage(e.target.value);
                            onTyping();
                        }}
                        placeholder={`Message ${isChannel ? `#${conversation.name}` : conversation.name}`}
                        className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                </form>
            </div>
        </div>
    );
};

export const ChatPage: React.FC<ChatPageProps> = ({ tasks, assignees, columns, initialConversationId, onClearInitialConversation, onTaskClick }) => {
    const [channels, setChannels] = useState<ChatChannel[]>([]);
    const [dms, setDms] = useState<Assignee[]>([]);
    // Fix: Use Record<string, T> for better type safety.
    const [usersMap, setUsersMap] = useState<Record<string, Assignee>>({});
    const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const { currentUser } = useAuth();
    
    // New state for search and typing indicators
    const [searchQuery, setSearchQuery] = useState('');
    const [typingUserIds, setTypingUserIds] = useState<string[]>([]);
    // Fix: Change NodeJS.Timeout to number for browser compatibility.
    const typingTimeoutRef = useRef<number | null>(null);

    const taskToColumnMap = useMemo(() => {
        const map = new Map<string, Column>();
        // Fix: Explicitly cast Object.values(columns) to Column[]
        (Object.values(columns) as Column[]).forEach((column: Column) => {
            column.taskIds.forEach(taskId => {
                map.set(taskId, column);
            });
        });
        return map;
    }, [columns]);
    
    useEffect(() => {
        const loadInitialData = async () => {
          if (!currentUser) return;
          setIsLoading(true);
          const [channelsData, usersData] = await Promise.all([
            fetchChatChannels(),
            fetchUsersForDM(),
          ]);
          setChannels(channelsData);
          
          if (channelsData.length > 0 && !initialConversationId) {
              setActiveConversationId(channelsData[0].id);
          }
          
          const dmsUsers = usersData.filter(u => u.id !== currentUser.id);
          setDms(dmsUsers);
          
          const allUsersMap = usersData.reduce((acc, user) => {
              acc[user.id] = user;
              return acc;
          }, {} as Record<string, Assignee>);
          setUsersMap(allUsersMap);
    
          setIsLoading(false);
        };
        loadInitialData();
    }, [currentUser, initialConversationId]);

    useEffect(() => {
        if (initialConversationId) {
            setActiveConversationId(initialConversationId);
            onClearInitialConversation();
        }
    }, [initialConversationId, onClearInitialConversation]);

    // Combined useEffect for message and typing listeners
    useEffect(() => {
        if (!activeConversationId || !currentUser) {
          setMessages([]);
          return;
        };
        
        setSearchQuery(''); // Reset search when changing conversations
    
        const messageUnsubscribe = fetchChatMessages(activeConversationId, (fetchedMessages) => {
            setMessages(fetchedMessages);
        });
        
        const typingUnsubscribe = listenForTypingStatus(activeConversationId, currentUser.id, (userIds) => {
            setTypingUserIds(userIds);
        });

        // Cleanup subscriptions
        return () => {
            messageUnsubscribe();
            typingUnsubscribe();
        };
    }, [activeConversationId, currentUser]);
    
    const typingUsers = useMemo(() => {
        return typingUserIds.map(id => usersMap[id]).filter(Boolean);
    }, [typingUserIds, usersMap]);

    const handleSelectConversation = (id: string) => {
        const isUser = dms.some(dm => dm.id === id);
        if (isUser && currentUser) {
            setActiveConversationId(getDmConversationId(currentUser.id, id));
        } else {
            setActiveConversationId(id);
        }
    };
    
    const handleTyping = () => {
        if (!activeConversationId || !currentUser) return;
        
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }
        
        updateTypingStatus(activeConversationId, currentUser.id, true);
        
        typingTimeoutRef.current = window.setTimeout(() => {
            updateTypingStatus(activeConversationId, currentUser.id, false);
        }, 3000); // User is considered "stopped typing" after 3 seconds
    };
    
    const handleSendMessage = async (text: string) => {
        if (!activeConversationId || !currentUser) return;
        
        // Stop typing indicator immediately
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        updateTypingStatus(activeConversationId, currentUser.id, false);

        const newMessageData: Omit<ChatMessage, 'id' | 'reactions'> = {
            conversationId: activeConversationId,
            senderId: currentUser.id,
            text,
            timestamp: new Date().toISOString()
        };
  
        try {
            await saveChatMessage(newMessageData);
            
            const mentionRegex = /@(\w+)/g;
            const matches = text.matchAll(mentionRegex);
            const mentionedUserNames = new Set(Array.from(matches, m => m[1].toLowerCase()));

            if (mentionedUserNames.size > 0) {
                // Fix: Cast Object.values(usersMap) to Assignee[]
                const usersToNotify = (Object.values(usersMap) as Assignee[]).filter((user: Assignee) => 
                    mentionedUserNames.has(user.name.toLowerCase())
                );
                
                const newInboxItems: InboxItem[] = usersToNotify.map(user => ({
                    id: `inbox-${Date.now()}-${user.id}`,
                    type: 'mention',
                    text: `mentioned you in a chat.`,
                    senderId: currentUser.id,
                    conversationId: activeConversationId,
                    timestamp: new Date().toISOString(),
                    isRead: false,
                    archived: false,
                }));

                if (newInboxItems.length > 0) {
                    window.dispatchEvent(new CustomEvent('add-inbox-items', { detail: newInboxItems }));
                }
            }
        } catch (error) {
            console.error("Failed to save message:", error);
        }
    };

    const handleToggleReaction = async (messageId: string, emoji: string) => {
        if (!currentUser) return;
        const message = messages.find(m => m.id === messageId);
        if (!message) return;
        const newReactions = JSON.parse(JSON.stringify(message.reactions || {}));
        if (!newReactions[emoji]) newReactions[emoji] = [];
        const userIndex = newReactions[emoji].indexOf(currentUser.id);
        if (userIndex > -1) {
          newReactions[emoji].splice(userIndex, 1);
          if (newReactions[emoji].length === 0) delete newReactions[emoji];
        } else {
          newReactions[emoji].push(currentUser.id);
        }
        await updateMessageReactions(messageId, newReactions);
    };
  
    const handleCreateChannel = async (name: string, description: string, isPrivate: boolean) => {
        if (!currentUser) return;
        const newChannelData = { name, description, isPrivate, memberIds: [currentUser.id] };
        const savedChannel = await saveChatChannel(newChannelData);
        setChannels(prev => [...prev, savedChannel]);
        setActiveConversationId(savedChannel.id);
        setIsModalOpen(false);
    }

    const activeConversation = useMemo(() => {
        if (!activeConversationId) return null;
        
        const channel = channels.find((c: ChatChannel) => c.id === activeConversationId);
        if (channel) {
            return channel;
        } else {
            const userIds = activeConversationId.replace('dm_', '').split('_');
            const otherUserId = userIds.find(id => id !== currentUser?.id);
            // Fix: Cast dms to Assignee[] and type u to resolve potential type inference issues.
            // Also need to handle potential unknown type for `dms`
            return (dms as Assignee[]).find((u: Assignee) => u.id === otherUserId) || null;
        }
    }, [activeConversationId, channels, dms, currentUser]);

    if (isLoading) {
        return (
            <div className="flex h-full items-center justify-center">
                <p>Loading Chat...</p>
            </div>
        );
    }

    return (
        <div className="flex h-full">
            <ChatSidebar 
                channels={channels} 
                dms={dms}
                activeConversationId={activeConversationId}
                onSelectConversation={handleSelectConversation}
                onOpenCreateChannel={() => setIsModalOpen(true)}
            />
            <ChatWindow 
                conversation={activeConversation}
                messages={messages}
                onSendMessage={handleSendMessage}
                onToggleReaction={handleToggleReaction}
                onTyping={handleTyping}
                usersMap={usersMap}
                allTasks={tasks}
                taskToColumnMap={taskToColumnMap}
                onTaskClick={onTaskClick}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                typingUsers={typingUsers}
            />
            <CreateChannelModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onCreate={handleCreateChannel}
            />
        </div>
    );
};