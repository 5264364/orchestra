import React, { useState, useMemo } from 'react';
import { Task, ChatChannel, Assignee } from '../types.ts';
import { Icon } from './Icons.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { getDmConversationId } from '../services/firebaseService.ts';

interface ShareTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task;
  channels: ChatChannel[];
  dms: Assignee[];
  onSend: (conversationId: string, message: string, taskId: string) => void;
}

type Conversation = 
    | { type: 'channel', data: ChatChannel }
    | { type: 'dm', data: Assignee };

export const ShareTaskModal: React.FC<ShareTaskModalProps> = ({
  isOpen, onClose, task, channels, dms, onSend
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [message, setMessage] = useState('');
  const { currentUser } = useAuth();

  const allConversations: Conversation[] = useMemo(() => {
    const channelItems: Conversation[] = channels.map(c => ({ type: 'channel', data: c }));
    const dmItems: Conversation[] = dms.map(u => ({ type: 'dm', data: u }));
    return [...channelItems, ...dmItems];
  }, [channels, dms]);

  const filteredConversations = useMemo(() => {
    if (!searchTerm) return allConversations;
    return allConversations.filter(conv => 
      conv.data.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [allConversations, searchTerm]);

  const handleSend = () => {
    if (!selectedConversation || !currentUser) return;

    let conversationId: string;
    if (selectedConversation.type === 'channel') {
      conversationId = selectedConversation.data.id;
    } else {
      conversationId = getDmConversationId(currentUser.id, selectedConversation.data.id);
    }
    
    onSend(conversationId, message, task.id);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-50 w-full max-w-md flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-gray-700/50 flex-shrink-0">
          <h2 className="text-lg font-bold">Share Task</h2>
          <p className="text-sm text-gray-400 truncate">Share "{task.title}" to a conversation.</p>
        </div>

        <div className="p-4 space-y-4 flex-grow flex flex-col min-h-0">
          <div>
            <label htmlFor="share-search" className="sr-only">Search conversations</label>
            <div className="relative">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="search"
                id="share-search"
                placeholder="Search channels or people..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-[#0D1117] border border-gray-600 rounded-md pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>
          
          <div className="border border-gray-700/50 rounded-md flex-grow overflow-y-auto min-h-0">
            {filteredConversations.map(conv => {
              const isSelected = selectedConversation?.data.id === conv.data.id && selectedConversation?.type === conv.type;
              return (
                <div 
                  key={`${conv.type}-${conv.data.id}`}
                  onClick={() => setSelectedConversation(conv)}
                  className={`flex items-center gap-3 p-2 cursor-pointer border-b border-gray-800 last:border-b-0 ${isSelected ? 'bg-blue-600/50' : 'hover:bg-gray-800/50'}`}
                >
                  {conv.type === 'channel' ? (
                    <>
                      <span className="text-gray-500">{conv.data.isPrivate ? <Icon name="lock-closed" className="w-4 h-4"/> : '#'}</span>
                      <span className="text-sm">{conv.data.name}</span>
                    </>
                  ) : (
                    <>
                      <img src={conv.data.avatar} alt={conv.data.name} className="w-6 h-6 rounded-full" />
                      <span className="text-sm">{conv.data.name}</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div>
            <label htmlFor="share-message" className="sr-only">Add a message</label>
            <textarea
              id="share-message"
              rows={3}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Add a message (optional)..."
              className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="p-4 border-t border-gray-700/50 flex justify-end gap-3 flex-shrink-0">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-300 bg-gray-700 rounded-md hover:bg-gray-600">
            Cancel
          </button>
          <button 
            onClick={handleSend}
            disabled={!selectedConversation}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};
