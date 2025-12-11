
import React, { useState } from 'react';
import { Icon, IconName } from './Icons.tsx';
// Fix: Import PageName from types.ts to resolve module not found error.
import { PageName } from '../types.ts';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface SidebarProps {
  activePage: PageName;
  onNavigate: (page: PageName) => void;
}

const NavItem: React.FC<{
  icon: IconName;
  label: string;
  page: PageName;
  activePage: PageName;
  onNavigate: (page: PageName) => void;
  isCollapsed: boolean;
}> = ({ icon, label, page, activePage, onNavigate, isCollapsed }) => {
  const isActive = activePage === page;
  return (
    <button
      onClick={() => onNavigate(page)}
      title={isCollapsed ? label : ''}
      className={`flex items-center w-full px-3 h-10 rounded-md text-sm font-medium transition-colors ${
        isActive ? 'bg-blue-600 text-white' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
      }`}
    >
      <Icon name={icon} className="w-5 h-5 flex-shrink-0" />
      {!isCollapsed && <span className="ml-3 truncate">{label}</span>}
    </button>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ activePage, onNavigate }) => {
  const [isCollapsed, setIsCollapsed] = useState(true); // Default collapsed on mobile
  const { t } = useLanguage();

  const handleNavigate = (page: PageName) => {
      onNavigate(page);
      // Auto-collapse on mobile after navigation
      if (window.innerWidth < 768) {
          setIsCollapsed(true);
      }
  }

  return (
    <>
        {/* Mobile Backdrop */}
        {!isCollapsed && (
            <div 
                className="fixed inset-0 bg-black/50 z-20 md:hidden"
                onClick={() => setIsCollapsed(true)}
            ></div>
        )}

        <aside className={`
            bg-[#0D1117] border-r border-gray-800 flex flex-col transition-all duration-300
            fixed md:relative z-30 h-full
            ${isCollapsed ? 'w-16' : 'w-64'}
        `}>
        {/* Header */}
        <div className="h-16 border-b border-gray-800 flex items-center justify-between px-3 flex-shrink-0">
            {!isCollapsed && <div className="flex items-center gap-2 overflow-hidden">
                <Icon name="check-badge" className="w-7 h-7 text-blue-500 flex-shrink-0"/>
                <span className="font-bold text-lg truncate">TaskFlow</span>
            </div>}
            <button onClick={() => setIsCollapsed(!isCollapsed)} className={`p-2 rounded-md hover:bg-gray-800 ${isCollapsed ? 'mx-auto' : ''}`}>
            <Icon name={isCollapsed ? 'chevron-double-right' : 'chevron-double-left'} className="w-5 h-5" />
            </button>
        </div>

        {/* Navigation */}
        <nav className="flex-grow p-2 space-y-1 overflow-y-auto overflow-x-hidden">
            <NavItem icon="dashboard" label={t('nav.dashboard')} page="dashboard" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <NavItem icon="user" label={t('nav.my_work')} page="my-work" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <NavItem icon="kanban" label={t('nav.board')} page="kanban" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <NavItem icon="tasks" label={t('nav.all_tasks')} page="tasks" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <NavItem icon="clipboard-list" label={t('nav.inbox')} page="inbox" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <NavItem icon="projects" label={t('nav.projects')} page="projects" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <NavItem icon="team" label={t('nav.team')} page="team" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <NavItem icon="chat" label={t('nav.chat')} page="chat" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <NavItem icon="reports" label={t('nav.reports')} page="reports" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
        </nav>

        {/* Footer */}
        <div className="p-2 border-t border-gray-800 flex-shrink-0">
            <NavItem icon="settings" label={t('nav.settings')} page="settings" activePage={activePage} onNavigate={handleNavigate} isCollapsed={isCollapsed} />
            <button
                title={isCollapsed ? t('nav.logout') : ''}
                className="flex items-center w-full px-3 h-10 rounded-md text-sm font-medium text-gray-400 hover:bg-gray-800 hover:text-white"
            >
            <Icon name="logout" className="w-5 h-5 flex-shrink-0" />
            {!isCollapsed && <span className="ml-3 truncate">{t('nav.logout')}</span>}
            </button>
        </div>
        </aside>
    </>
  );
};
