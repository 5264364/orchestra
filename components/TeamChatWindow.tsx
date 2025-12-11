import React, { useState } from 'react';
import { Assignee, ChatMessage } from '../types.ts';
import { Icon } from './Icons.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';

interface TeamChatWindowProps {
  chattingWith: Assignee | null;
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  onClose: () => void;
}

export const TeamChatWindow: React.FC<TeamChatWindowProps> = ({ chattingWith, messages, onSendMessage, onClose }) => {
  const [newMessage, setNewMessage] = useState('');
  const { currentUser } = useAuth();

  if (!chattingWith) {
    return null;
  }

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      onSendMessage(newMessage);
      setNewMessage('');
    }
  };

  return (
    <div className="fixed bottom-4 right-4 w-80 h-96 bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl flex flex-col z-40">
      {/* Header */}
      <div className="p-3 border-b border-gray-700/50 flex justify-between items-center flex-shrink-0">
        <div className="flex items-center gap-2">
          <img src={chattingWith.avatar} alt={chattingWith.name} className="w-8 h-8 rounded-full" />
          <h3 className="font-bold text-sm">{chattingWith.name}</h3>
        </div>
        <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-700">
          <Icon name="x" className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-grow p-3 space-y-3 overflow-y-auto flex flex-col">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-end gap-2 ${msg.senderId === currentUser?.id ? 'justify-end' : 'justify-start'}`}>
            {msg.senderId !== currentUser?.id && <img src={chattingWith.avatar} className="w-6 h-6 rounded-full"/>}
            <div className={`max-w-[80%] p-2 rounded-lg text-sm ${
                msg.senderId === currentUser?.id 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-gray-700 text-gray-200 rounded-bl-none'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="p-2 border-t border-gray-700/50 flex-shrink-0">
        <form onSubmit={handleSendMessage}>
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="w-full bg-[#0D1117] border border-gray-600 rounded-full px-4 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
        </form>
      </div>
    </div>
  );
};
