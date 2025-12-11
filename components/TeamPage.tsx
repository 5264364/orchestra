import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Assignee, Task, Column, ChatMessage, Team, UserRole } from '../types.ts';
import { Icon } from './Icons.tsx';
import { PageHeader } from './PageHeader.tsx';
import { ProtectedComponent } from './ProtectedComponent.tsx';
import { TeamChatWindow } from './TeamChatWindow.tsx';
import { WorkloadView, WorkloadData } from './WorkloadView.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { fetchChatMessages, saveChatMessage, getDmConversationId } from '../services/firebaseService.ts';
import { useLanguage } from '../contexts/LanguageContext.tsx';


interface TeamPageProps {
  assignees: Assignee[];
  tasks: Task[];
  columns: { [key: string]: Column };
  teams: Team[];
  allAssigneesMap: { [key: string]: Assignee };
  onOpenInviteModal: () => void;
  onMemberClick: (member: Assignee) => void;
  onUpdateMember: (memberId: string, updates: Partial<Assignee>) => void;
  onOpenManageTeams: () => void;
}

type ViewMode = 'grid' | 'workload';

const MemberCard: React.FC<{ 
    member: Assignee; 
    taskCount: number; 
    teams: Team[];
    onClick: () => void;
    onChatClick: (e: React.MouseEvent) => void;
    onMailClick: (e: React.MouseEvent) => void;
    onUpdateMember: (memberId: string, updates: Partial<Assignee>) => void;
}> = ({ member, taskCount, teams, onClick, onChatClick, onMailClick, onUpdateMember }) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const { t } = useLanguage();

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleRoleChange = (newRole: UserRole) => {
        onUpdateMember(member.id, { role: newRole });
        setIsMenuOpen(false);
    }
    const handleTeamChange = (newTeamId: string) => {
        onUpdateMember(member.id, { teamId: newTeamId });
        setIsMenuOpen(false);
    }

    return (
        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 flex flex-col text-center items-center hover:border-blue-500/50 transition-colors relative">
            <ProtectedComponent allowedRoles={['manager']}>
                <div className="absolute top-2 right-2" ref={menuRef}>
                    <button onClick={() => setIsMenuOpen(p => !p)} className="p-2 rounded-full hover:bg-gray-700/50">
                        <Icon name="dots-horizontal" className="w-5 h-5"/>
                    </button>
                    {isMenuOpen && (
                        <div className="absolute top-full right-0 mt-1 w-48 bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl z-20 py-1 text-left">
                           <div className="px-3 py-1 text-xs text-gray-400">Change Role</div>
                           {(['manager', 'team-lead', 'member'] as UserRole[]).map(role => (
                               <button key={role} onClick={() => handleRoleChange(role)} className="w-full text-left px-3 py-1 text-sm capitalize hover:bg-gray-700/50">{role.replace('-', ' ')}</button>
                           ))}
                           <div className="border-t border-gray-700 my-1"></div>
                           <div className="px-3 py-1 text-xs text-gray-400">Change Team</div>
                           {teams.map(team => (
                                <button key={team.id} onClick={() => handleTeamChange(team.id)} className="w-full text-left px-3 py-1 text-sm hover:bg-gray-700/50">{team.name}</button>
                           ))}
                        </div>
                    )}
                </div>
            </ProtectedComponent>
            
            <div onClick={onClick} className="w-full flex flex-col items-center cursor-pointer flex-grow">
                <img src={member.avatar} alt={member.name} className="w-20 h-20 rounded-full mb-3" />
                <h3 className="text-lg font-bold text-white">{member.name}</h3>
                <p className="text-sm text-gray-400 capitalize">{member.role.replace('-', ' ')}</p>
                <p className="text-xs text-blue-400 mt-1">{teams.find(t => t.id === member.teamId)?.name || 'No Team'}</p>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-700/50 w-full flex justify-between items-center gap-2">
                <span className="text-sm text-gray-400">{taskCount} {t('team.active_tasks')}</span>
                <div className="flex items-center">
                    <button onClick={onChatClick} title="Chat" className="p-2 rounded-full hover:bg-blue-600/50 text-gray-400 hover:text-white">
                        <Icon name="chat" className="w-4 h-4" />
                    </button>
                    <button onClick={onMailClick} title="Email" className="p-2 rounded-full hover:bg-blue-600/50 text-gray-400 hover:text-white">
                        <Icon name="mail" className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export const TeamPage: React.FC<TeamPageProps> = ({ assignees, tasks, columns, teams, onOpenInviteModal, onMemberClick, onUpdateMember, onOpenManageTeams }) => {
    const { currentUser } = useAuth();
    const { t } = useLanguage();
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [chattingWith, setChattingWith] = useState<Assignee | null>(null);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
    const [selectedTeamId, setSelectedTeamId] = useState<string>('all');
    const [selectedSkill, setSelectedSkill] = useState<string>('all');

    const columnMaps = useMemo(() => {
        // Fix: Explicitly cast `Object.values(columns)` to `Column[]` to resolve `unknown` type error.
        const doneColumn = (Object.values(columns) as Column[]).find(c => c.title === 'Done');
        const inProgressColumn = (Object.values(columns) as Column[]).find(c => c.title === 'In Progress');
        return {
            doneTaskIds: new Set(doneColumn ? doneColumn.taskIds : []),
            inProgressTaskIds: new Set(inProgressColumn ? inProgressColumn.taskIds : []),
        };
    }, [columns]);
    
    const allSkills = useMemo(() => {
        const skillsSet = new Set<string>();
        assignees.forEach(a => {
            // Fix: Typo in variable name 'skills' -> 'skillsSet'
            a.skills?.forEach(skill => skillsSet.add(skill));
        });
        return Array.from(skillsSet).sort();
    }, [assignees]);

    const filteredAssignees = useMemo(() => {
        return assignees
            .filter(a => selectedTeamId === 'all' || a.teamId === selectedTeamId)
            .filter(a => selectedSkill === 'all' || a.skills?.includes(selectedSkill));
    }, [assignees, selectedTeamId, selectedSkill]);

    const workloadData = useMemo<WorkloadData[]>(() => {
        const priorityWeights = { urgent: 4, high: 3, medium: 2, low: 1 };
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        return filteredAssignees.map(member => {
            const memberTasks = tasks.filter(task => task.assigneeIds.includes(member.id));
            
            const activeTasks = memberTasks.filter(task => !columnMaps.doneTaskIds.has(task.id));
            const inProgressTasks = activeTasks.filter(task => columnMaps.inProgressTaskIds.has(task.id));
            
            const completedLastWeek = memberTasks.filter(task => 
                columnMaps.doneTaskIds.has(task.id) && new Date(task.lastModified) > sevenDaysAgo
            );

            const workloadScore = activeTasks.reduce((score, task) => score + (priorityWeights[task.priority] || 1), 0);

            return {
                member,
                active: activeTasks.length,
                inProgress: inProgressTasks.length,
                completed: completedLastWeek.length,
                workloadScore,
            };
        });
    }, [filteredAssignees, tasks, columnMaps]);

    // Effect to fetch messages when a chat window is opened
    useEffect(() => {
        if (!chattingWith || !currentUser) {
            setChatMessages([]);
            return;
        }

        const conversationId = getDmConversationId(currentUser.id, chattingWith.id);
        const unsubscribe = fetchChatMessages(conversationId, (messages) => {
            setChatMessages(messages);
        });

        // Cleanup subscription on close or component unmount
        return () => unsubscribe();
    }, [chattingWith, currentUser]);

    const handleChatClick = (e: React.MouseEvent, member: Assignee) => {
        e.stopPropagation();
        setChattingWith(member);
    };

    const handleMailClick = (e: React.MouseEvent, member: Assignee) => {
        e.stopPropagation();
        if (member.email) {
            window.location.href = `mailto:${member.email}`;
        } else {
            alert('No email address available for this member.');
        }
    };
    
    const handleSendMessage = async (text: string) => {
        if (!currentUser || !chattingWith) return;
        
        const conversationId = getDmConversationId(currentUser.id, chattingWith.id);

        const newMessageData: Omit<ChatMessage, 'id'> = {
            conversationId,
            senderId: currentUser.id,
            text,
            timestamp: new Date().toISOString()
        };
        
        try {
            await saveChatMessage(newMessageData);
        } catch (error) {
            console.error("Failed to send message from Team Page:", error);
        }
    };
    
    return (
    <>
        <PageHeader title={t('nav.team')} subtitle={t('header.team_sub')}>
             <ProtectedComponent allowedRoles={['manager', 'team-lead']}>
                <div className="flex items-center border border-gray-700/50 rounded-md">
                    <button title={t('common.grid_view')} onClick={() => setViewMode('grid')} className={`px-3 py-1.5 text-sm rounded-l-md ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'hover:bg-gray-800'}`}>{t('common.grid_view')}</button>
                    <button title={t('team.view_workload')} onClick={() => setViewMode('workload')} className={`px-3 py-1.5 text-sm rounded-r-md ${viewMode === 'workload' ? 'bg-blue-600 text-white' : 'hover:bg-gray-800'}`}>{t('team.view_workload')}</button>
                </div>
            </ProtectedComponent>
            <ProtectedComponent allowedRoles={['manager']}>
                <button onClick={onOpenManageTeams} className="flex items-center gap-2 bg-gray-700 text-white px-4 py-2 rounded-md hover:bg-gray-600 transition-colors text-sm font-medium border border-gray-600">
                    <Icon name="cog" className="w-5 h-5"/>
                    {t('team.manage_teams')}
                </button>
            </ProtectedComponent>
            <ProtectedComponent allowedRoles={['manager', 'team-lead']}>
                <button onClick={onOpenInviteModal} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium">
                    <Icon name="plus" className="w-5 h-5"/>
                    {t('team.invite_member')}
                </button>
            </ProtectedComponent>
        </PageHeader>
        <div className="px-6 py-3 border-b border-gray-800 flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2">
                <label htmlFor="team-filter" className="text-sm font-medium text-gray-400">{t('team.filter_team')}</label>
                <select
                    id="team-filter"
                    value={selectedTeamId}
                    onChange={e => setSelectedTeamId(e.target.value)}
                    className="bg-[#0D1117] border border-gray-700/50 rounded-md pl-3 pr-8 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                    <option value="all">{t('team.all_teams')}</option>
                    {teams.map(team => <option key={team.id} value={team.id}>{team.name}</option>)}
                </select>
            </div>
            <div className="flex items-center gap-2">
                <label htmlFor="skill-filter" className="text-sm font-medium text-gray-400">{t('team.filter_skill')}</label>
                <select
                    id="skill-filter"
                    value={selectedSkill}
                    onChange={e => setSelectedSkill(e.target.value)}
                    className="bg-[#0D1117] border border-gray-700/50 rounded-md pl-3 pr-8 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                    <option value="all">{t('team.all_skills')}</option>
                    {allSkills.map(skill => <option key={skill} value={skill}>{skill}</option>)}
                </select>
            </div>
        </div>
        <main className="flex-grow p-6 overflow-y-auto">
            {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {filteredAssignees.map(member => (
                        <MemberCard 
                            key={member.id} 
                            member={member} 
                            teams={teams}
                            taskCount={workloadData.find(d => d.member.id === member.id)?.active || 0}
                            onClick={() => onMemberClick(member)}
                            onChatClick={(e) => handleChatClick(e, member)}
                            onMailClick={(e) => handleMailClick(e, member)}
                            onUpdateMember={onUpdateMember}
                        />
                    ))}
                </div>
            ) : (
                <WorkloadView data={workloadData} onMemberClick={onMemberClick} />
            )}
        </main>
        
        {chattingWith && (
             <TeamChatWindow 
                chattingWith={chattingWith}
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                onClose={() => setChattingWith(null)}
            />
        )}
    </>
  );
};