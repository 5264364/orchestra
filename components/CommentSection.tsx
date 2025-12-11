import React, { useState } from 'react';
import { Comment, Assignee } from '../types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';

interface CommentSectionProps {
  comments: Comment[];
  assignees: { [key: string]: Assignee };
  onAddComment: (text: string) => void;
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
    if (Math.floor(seconds) < 5) return "just now";
    return Math.floor(seconds) + " seconds ago";
}

export const CommentSection: React.FC<CommentSectionProps> = ({ comments, assignees, onAddComment }) => {
  const [newComment, setNewComment] = useState('');
  const { currentUser } = useAuth();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim()) {
      onAddComment(newComment);
      setNewComment('');
    }
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold text-gray-200">Activity</h3>
      {/* Add Comment Form */}
      <div className="flex items-start gap-3">
        <img src={currentUser.avatar} alt={currentUser.name} className="w-8 h-8 rounded-full flex-shrink-0 mt-1" />
        <form onSubmit={handleSubmit} className="flex-grow">
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            rows={2}
            className="w-full bg-[#0D1117] border border-gray-600 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
          />
          <div className="mt-2 text-right">
            <button
              type="submit"
              disabled={!newComment.trim()}
              className="px-4 py-1.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed"
            >
              Comment
            </button>
          </div>
        </form>
      </div>

      {/* Comments List */}
      <div className="space-y-4">
        {comments.slice().reverse().map(comment => {
          const author = assignees[comment.authorId];
          if (!author) return null;
          return (
            <div key={comment.id} className="flex items-start gap-3">
              <img src={author.avatar} alt={author.name} className="w-8 h-8 rounded-full flex-shrink-0 mt-1" />
              <div className="flex-grow">
                <div className="flex items-baseline gap-2">
                  <span className="font-bold text-sm text-gray-200">{author.name}</span>
                  <span className="text-xs text-gray-500">{timeAgo(comment.timestamp)}</span>
                </div>
                <p className="text-sm text-gray-300 whitespace-pre-wrap">{comment.text}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
};