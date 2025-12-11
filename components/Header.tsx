import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Icon } from './Icons.tsx';
import { ProtectedComponent } from './ProtectedComponent.tsx';
import { PageName, Task, Project, Assignee, Column, InboxItem } from '../types.ts';
import { GlobalSearch } from './GlobalSearch.tsx';
import { NotificationPopover } from './NotificationPopover.tsx';

interface HeaderProps {
  activePage: PageName;
  tasks?: { [key: string]: Task };
  projects?: Project[];
  assignees?: { [key: string]: Assignee };
  columns?: { [key: string]: Column };
  inboxItems?: InboxItem[];
  onTaskClick?: (task: Task) => void;
  onProjectClick?: (projectId: string) => void;
  onMemberClick?: (member: Assignee) => void;
  onNotificationClick?: (item: InboxItem) => void;
  onMarkAllNotificationsRead?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
    activePage, tasks, projects, assignees, columns, inboxItems = [],
    onTaskClick, onProjectClick, onMemberClick,
    onNotificationClick, onMarkAllNotificationsRead
}) => {
  const { currentUser } = useAuth();
  const [isNewMenuOpen, setIsNewMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  
  // PWA Install Prompt State
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsNewMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    
    // PWA Install Event Listener
    const handleBeforeInstallPrompt = (e: any) => {
        e.preventDefault();
        setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
        document.removeEventListener("mousedown", handleClickOutside);
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      if (outcome === 'accepted') {
          setInstallPrompt(null);
      }
  };

  const handleDispatchEvent = (eventName: string, detail?: any) => {
    window.dispatchEvent(new CustomEvent(eventName, { detail }));
    setIsNewMenuOpen(false); // Close menu after action
  };

  const unreadCount = useMemo(() => inboxItems.filter(i => !i.isRead).length, [inboxItems]);

  return (
    <header className="h-16 flex-shrink-0 bg-[#0D1117] border-b border-gray-800 flex items-center justify-between px-3 md:px-6 z-20 relative ml-16 md:ml-0 transition-all">
      {/* Left Side: Global Search */}
      <div className="flex items-center gap-4 flex-grow md:flex-grow-0">
        {tasks && projects && assignees && columns && onTaskClick && onProjectClick && onMemberClick ? (
            <GlobalSearch 
                tasks={tasks}
                projects={projects}
                assignees={assignees}
                columns={columns}
                onTaskClick={onTaskClick}
                onProjectClick={onProjectClick}
                onMemberClick={onMemberClick}
            />
        ) : (
            <div className="relative">
                <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                    type="search"
                    disabled
                    placeholder="Loading..."
                    className="bg-[#161B22] border border-gray-700/50 rounded-md pl-9 pr-3 py-1.5 text-sm w-32 opacity-50 cursor-not-allowed"
                />
            </div>
        )}
      </div>
      
      {/* Right Side: Actions & User Menu */}
      <div className="flex items-center gap-1 md:gap-2">
        {/* PWA Install Button (Visible only when installable) */}
        {installPrompt && (
            <button 
                onClick={handleInstallClick}
                className="hidden md:flex items-center gap-2 bg-green-600/20 text-green-400 border border-green-600/50 px-3 py-1.5 rounded-md hover:bg-green-600/30 transition-colors text-sm font-medium mr-2"
            >
                <Icon name="download" className="w-4 h-4" />
                Install App
            </button>
        )}

        {/* + New Dropdown */}
        <div className="relative hidden sm:block" ref={menuRef}>
          <button onClick={() => setIsNewMenuOpen(prev => !prev)} className="flex items-center gap-2 bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium">
            <Icon name="plus" className="w-5 h-5" />
            <span className="hidden md:inline">New</span>
          </button>
          {isNewMenuOpen && (
            <div className="absolute top-full right-0 mt-2 w-48 bg-[#161B22] border border-gray-700 rounded-lg shadow-2xl z-20 py-1">
              <button onClick={() => handleDispatchEvent('open-new-task-modal')} className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700/50">New Task</button>
              {activePage === 'kanban' && (
                <ProtectedComponent allowedRoles={['manager', 'team-lead']}>
                  <button onClick={() => handleDispatchEvent('open-new-column-modal')} className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700/50">New Column</button>
                </ProtectedComponent>
              )}
              <ProtectedComponent allowedRoles={['manager']}>
                <button onClick={() => handleDispatchEvent('open-new-project-modal')} className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-gray-700/50">New Project</button>
              </ProtectedComponent>
            </div>
          )}
        </div>
        
        {/* Icons */}
        <div className="hidden md:flex gap-1">
            <a href="mailto:" className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800">
            <Icon name="mail" className="w-5 h-5" />
            </a>
            <button onClick={() => handleDispatchEvent('open-calendar-modal')} className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800">
            <Icon name="calendar" className="w-5 h-5" />
            </button>
        </div>
        
        {/* Notification Bell with Popover */}
        <div className="relative" ref={notifRef}>
            <button 
                onClick={() => setIsNotifOpen(prev => !prev)} 
                className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800 relative"
            >
                <Icon name="bell" className="w-5 h-5" />
                {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-[#0D1117]"></span>
                )}
            </button>
            <NotificationPopover 
                isOpen={isNotifOpen}
                onClose={() => setIsNotifOpen(false)}
                items={inboxItems}
                assignees={assignees || {}}
                onItemClick={(item) => onNotificationClick && onNotificationClick(item)}
                onMarkAllRead={() => onMarkAllNotificationsRead && onMarkAllNotificationsRead()}
                onViewAll={() => handleDispatchEvent('navigate-to-page', { page: 'inbox' })}
            />
        </div>

        <button className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-800 hidden md:block">
          <Icon name="question-mark-circle" className="w-5 h-5" />
        </button>
        
        {/* User Menu */}
        {currentUser && (
            <div className="flex items-center gap-3 pl-2">
                <img src={currentUser.avatar} alt={currentUser.name} className="w-8 h-8 rounded-full" />
                <div className="hidden md:block">
                    <p className="text-sm font-medium text-gray-200">{currentUser.name}</p>
                    <p className="text-xs text-gray-500 capitalize">{currentUser.role.replace('-', ' ')}</p>
                </div>
            </div>
        )}
      </div>
    </header>
  );
};