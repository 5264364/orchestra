
import React, { useState, useMemo } from 'react';
import { Project, Assignee, Task, Column, ProjectStatus } from '../types.ts';
import { Icon } from './Icons.tsx';
import { PageHeader } from './PageHeader.tsx';
import { ProtectedComponent } from './ProtectedComponent.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { PortfolioRoadmap } from './PortfolioRoadmap.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface ProjectsPageProps {
  projects: Project[];
  assignees: { [key: string]: Assignee };
  tasks: { [key: string]: Task };
  columns: { [key: string]: Column };
  onOpenAddProjectModal: () => void;
  onSelectProject: (projectId: string) => void;
}

type SortOption = 'recent' | 'deadline' | 'budget';
type OwnershipFilter = 'all' | 'mine';

const useStatusConfig = () => {
    const { t } = useLanguage();
    return {
        'on-track': { label: t('projects.status.on_track'), color: 'text-green-400', bg: 'bg-green-900/30 border-green-700/50', dot: 'bg-green-400' },
        'at-risk': { label: t('projects.status.at_risk'), color: 'text-yellow-400', bg: 'bg-yellow-900/30 border-yellow-700/50', dot: 'bg-yellow-400' },
        'off-track': { label: t('projects.status.off_track'), color: 'text-red-400', bg: 'bg-red-900/30 border-red-700/50', dot: 'bg-red-400' },
        'on-hold': { label: t('projects.status.on_hold'), color: 'text-gray-400', bg: 'bg-gray-800 border-gray-700', dot: 'bg-gray-400' },
        'completed': { label: t('projects.status.completed'), color: 'text-blue-400', bg: 'bg-blue-900/30 border-blue-700/50', dot: 'bg-blue-400' },
    };
};

const ProjectCard: React.FC<{ 
    project: Project; 
    members: Assignee[];
    totalTasks: number;
    completedTasks: number;
    smartStatus: ProjectStatus;
    budgetUsed: number;
    onClick: () => void;
    statusConfig: any;
}> = ({ project, members, totalTasks, completedTasks, smartStatus, budgetUsed, onClick, statusConfig }) => {
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : (project.status === 'completed' ? 100 : 0);
    // Use the computed smart status instead of the static one, unless it's completed/on-hold
    const displayStatus = (project.status === 'completed' || project.status === 'on-hold') ? project.status : smartStatus;
    const statusInfo = statusConfig[displayStatus];
    const { t } = useLanguage();
    
    // Calculate days remaining if endDate exists
    let timeStatus = "";
    if (project.endDate) {
        const end = new Date(project.endDate);
        const now = new Date();
        const diffTime = end.getTime() - now.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays < 0) timeStatus = `${Math.abs(diffDays)} ${t('settings.days')} overdue`;
        else if (diffDays === 0) timeStatus = "Due today";
        else timeStatus = `${diffDays} ${t('settings.days')} left`;
    }

    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

    return (
        <div 
            onClick={onClick}
            className="bg-[#161B22] border border-gray-800 rounded-xl p-5 flex flex-col hover:border-blue-500/50 transition-all cursor-pointer group shadow-sm hover:shadow-md relative overflow-hidden"
        >
            {project.status !== displayStatus && (
                <div className="absolute top-0 right-0 w-3 h-3 bg-blue-500 rounded-bl-lg" title="Status auto-calculated based on task health"></div>
            )}

            <div className="flex justify-between items-start mb-3">
                <div className={`px-2.5 py-1 rounded-full border text-xs font-semibold flex items-center gap-1.5 ${statusInfo.bg}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}></div>
                    <span className={statusInfo.color}>{statusInfo.label}</span>
                </div>
                {project.endDate && (
                    <div className={`text-xs font-medium ${timeStatus.includes('overdue') ? 'text-red-400' : 'text-gray-500'}`}>
                        {timeStatus}
                    </div>
                )}
            </div>

            <h3 className="text-lg font-bold text-white group-hover:text-blue-400 transition-colors mb-2 line-clamp-1">{project.name}</h3>
            
            <p className="text-sm text-gray-400 mb-4 line-clamp-2 h-10">{project.description}</p>
            
            {project.tags && project.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                    {project.tags.slice(0, 3).map(tag => (
                        <span key={tag} className="px-2 py-0.5 text-xs bg-gray-800 text-gray-300 rounded border border-gray-700">
                            {tag}
                        </span>
                    ))}
                    {project.tags.length > 3 && <span className="text-xs text-gray-500">+{project.tags.length - 3}</span>}
                </div>
            )}

            <div className="mt-auto pt-4 border-t border-gray-700/50">
                 <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-400 font-medium">Progress</span>
                    <div className="flex gap-3">
                        {budgetUsed > 0 && <span className="text-xs text-gray-500" title="Estimated Budget Used">{t('projects.est_cost')}: {formatter.format(budgetUsed)}</span>}
                        <span className="text-xs font-bold text-white">{progress}%</span>
                    </div>
                 </div>
                 <div className="w-full bg-gray-800 rounded-full h-1.5 mb-4">
                    <div 
                        className={`h-1.5 rounded-full transition-all duration-500 ${progress === 100 ? 'bg-green-500' : 'bg-blue-600'}`} 
                        style={{ width: `${progress}%` }}
                    ></div>
                </div>

                <div className="flex justify-between items-center">
                    <div className="flex -space-x-2">
                        {members.slice(0, 4).map(member => (
                            <img key={member.id} src={member.avatar} alt={member.name} title={member.name} className="w-6 h-6 rounded-full border-2 border-[#161B22]" />
                        ))}
                        {members.length > 4 && (
                            <div className="w-6 h-6 rounded-full border-2 border-[#161B22] bg-gray-700 flex items-center justify-center text-[10px] text-gray-300 font-medium">
                                +{members.length - 4}
                            </div>
                        )}
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-gray-500">
                        {project.startDate && (
                            <div className="flex items-center gap-1" title={`Start: ${new Date(project.startDate).toLocaleDateString()}`}>
                                <Icon name="calendar" className="w-3.5 h-3.5" />
                                <span>{new Date(project.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric'})}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const ProjectTableRow: React.FC<{
    project: Project;
    members: Assignee[];
    totalTasks: number;
    completedTasks: number;
    smartStatus: ProjectStatus;
    budgetUsed: number;
    onClick: () => void;
    statusConfig: any;
}> = ({ project, members, totalTasks, completedTasks, smartStatus, budgetUsed, onClick, statusConfig }) => {
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : (project.status === 'completed' ? 100 : 0);
    const displayStatus = (project.status === 'completed' || project.status === 'on-hold') ? project.status : smartStatus;
    const statusInfo = statusConfig[displayStatus];
    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
    const { t } = useLanguage();
    
    return (
        <tr onClick={onClick} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors cursor-pointer group">
            <td className="px-6 py-4">
                <div className="flex flex-col">
                    <span className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">{project.name}</span>
                    <span className="text-xs text-gray-500 truncate max-w-[250px]">{project.description}</span>
                </div>
            </td>
            <td className="px-6 py-4">
                <div className={`inline-flex px-2.5 py-1 rounded-full border text-xs font-semibold items-center gap-1.5 ${statusInfo.bg}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`}></div>
                    <span className={statusInfo.color}>{statusInfo.label}</span>
                </div>
            </td>
            <td className="px-6 py-4">
                 <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <div className="flex-grow w-24 bg-gray-800 rounded-full h-1.5">
                            <div 
                                className={`h-1.5 rounded-full ${progress === 100 ? 'bg-green-500' : 'bg-blue-600'}`} 
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                        <span className="text-xs font-medium text-gray-300">{progress}%</span>
                    </div>
                    {budgetUsed > 0 && <span className="text-[10px] text-gray-500">{t('projects.est_cost')} {formatter.format(budgetUsed)}</span>}
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center gap-4 text-xs text-gray-400">
                   <div>
                       <span className="block text-[10px] text-gray-500 uppercase">Start</span>
                       {project.startDate ? new Date(project.startDate).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : '-'}
                   </div>
                   <div>
                       <span className="block text-[10px] text-gray-500 uppercase">End</span>
                       {project.endDate ? new Date(project.endDate).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : '-'}
                   </div>
                </div>
            </td>
            <td className="px-6 py-4">
                 <div className="flex -space-x-2">
                    {members.slice(0, 4).map(member => (
                        <img key={member.id} src={member.avatar} alt={member.name} title={member.name} className="w-7 h-7 rounded-full border-2 border-[#161B22]" />
                    ))}
                    {members.length > 4 && (
                        <div className="w-7 h-7 rounded-full border-2 border-[#161B22] bg-gray-700 flex items-center justify-center text-[10px] text-gray-300 font-medium">
                            +{members.length - 4}
                        </div>
                    )}
                </div>
            </td>
            <td className="px-6 py-4">
                 <div className="flex flex-wrap gap-1">
                    {project.tags && project.tags.length > 0 ? project.tags.slice(0, 3).map(tag => (
                        <span key={tag} className="px-2 py-0.5 text-xs bg-gray-800 text-gray-400 rounded border border-gray-700/50">
                            {tag}
                        </span>
                    )) : <span className="text-xs text-gray-600">-</span>}
                    {project.tags && project.tags.length > 3 && <span className="text-xs text-gray-500">+{project.tags.length - 3}</span>}
                </div>
            </td>
        </tr>
    );
};

export const ProjectsPage: React.FC<ProjectsPageProps> = ({ projects, assignees, tasks, columns, onOpenAddProjectModal, onSelectProject }) => {
  const { currentUser } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'roadmap'>('grid');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const { t } = useLanguage();
  const statusConfig = useStatusConfig();

  const processedData = useMemo(() => {
    // 1. Pre-calculate data for each project (Status, Budget, Latest Activity)
    const enrichedProjects = projects.map(project => {
        const projectTasks = project.taskIds.map(id => tasks[id]).filter(Boolean);
        // Fix: Explicitly type `c` as `Column` in find callback
        const doneColumnId = (Object.values(columns) as Column[]).find((c: Column) => c.title === 'Done')?.id;
        
        let overdueCount = 0;
        let totalEstHours = 0;
        let totalCost = 0;
        let latestActivity = project.startDate ? new Date(project.startDate).getTime() : 0;

        projectTasks.forEach(t => {
            // Re-calculate column based check specifically for logic
            // Fix: Explicitly cast columns values to Column[]
            const col = (Object.values(columns) as Column[]).find((c: Column) => c.taskIds.includes(t.id));
            if (col && col.id !== doneColumnId && t.dueDate && new Date(t.dueDate) < new Date()) {
                overdueCount++;
            }

            // Budget
            totalEstHours += (t.estimatedHours || 0);
            const taskAssignees = t.assigneeIds.map(id => assignees[id]).filter(Boolean);
            const avgRate = taskAssignees.length > 0 
                ? taskAssignees.reduce((acc, curr) => acc + (curr.hourlyRate || 50), 0) / taskAssignees.length 
                : 50;
            totalCost += (t.actualHours || 0) * avgRate;

            // Last Activity
            const modTime = new Date(t.lastModified).getTime();
            if (modTime > latestActivity) latestActivity = modTime;
        });

        // Determine Smart Status
        let smartStatus: ProjectStatus = 'on-track';
        if (projectTasks.length > 0) {
            const overduePercentage = overdueCount / projectTasks.length;
            if (overduePercentage > 0.2) smartStatus = 'off-track';
            else if (overduePercentage > 0.1) smartStatus = 'at-risk';
        }
        
        return {
            ...project,
            _stats: {
                totalTasks: projectTasks.length,
                completedTasks: projectTasks.filter(t => {
                     // Fix: Explicitly cast columns values to Column[]
                     const col = (Object.values(columns) as Column[]).find((c: Column) => c.taskIds.includes(t.id));
                     return col?.id === doneColumnId;
                }).length,
                smartStatus,
                totalCost,
                latestActivity
            }
        };
    });

    // 2. Filter
    const filtered = enrichedProjects.filter(project => {
        if (project.isTemplate) return false;
        
        const searchMatch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) || project.tags?.some(t => t.toLowerCase().includes(searchTerm.toLowerCase()));
        
        // Use smart status for filtering if project isn't completed/on-hold
        const activeStatus = (project.status === 'completed' || project.status === 'on-hold') ? project.status : project._stats.smartStatus;
        const statusMatch = statusFilter === 'all' || activeStatus === statusFilter;

        const ownerMatch = ownershipFilter === 'all' || (currentUser && project.memberIds.includes(currentUser.id));

        return searchMatch && statusMatch && ownerMatch;
    });

    // 3. Sort
    return filtered.sort((a, b) => {
        switch (sortBy) {
            case 'deadline':
                if (!a.endDate) return 1;
                if (!b.endDate) return -1;
                return new Date(a.endDate).getTime() - new Date(b.endDate).getTime(); // Ascending (earliest first)
            case 'budget':
                return b._stats.totalCost - a._stats.totalCost; // Descending
            case 'recent':
            default:
                return b._stats.latestActivity - a._stats.latestActivity; // Descending
        }
    });

  }, [projects, tasks, columns, searchTerm, statusFilter, ownershipFilter, sortBy, assignees, currentUser]);

  return (
    <div className="flex flex-col h-full bg-[#0D1117]">
        <PageHeader title={t('nav.projects')} subtitle={t('header.projects_sub')}>
            <ProtectedComponent allowedRoles={['manager']}>
                <button onClick={onOpenAddProjectModal} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors text-sm font-medium">
                    <Icon name="plus" className="w-5 h-5"/>
                    {t('projects.new_project')}
                </button>
            </ProtectedComponent>
        </PageHeader>
        
        {/* Quick Filters Tab */}
        <div className="px-6 pt-2 border-b border-gray-800 bg-[#161B22]">
            <div className="flex gap-6">
                <button 
                    onClick={() => setOwnershipFilter('all')} 
                    className={`pb-3 text-sm font-medium border-b-2 transition-colors ${ownershipFilter === 'all' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}
                >
                    {t('projects.filter_all')}
                </button>
                <button 
                    onClick={() => setOwnershipFilter('mine')} 
                    className={`pb-3 text-sm font-medium border-b-2 transition-colors ${ownershipFilter === 'mine' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}
                >
                    {t('projects.filter_mine')}
                </button>
            </div>
        </div>

        <div className="p-4 border-b border-gray-800 flex-shrink-0 flex items-center justify-between gap-4 flex-wrap bg-[#161B22]">
             <div className="flex items-center gap-4 flex-wrap">
                 <div className="relative">
                    <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                    <input
                        type="search"
                        placeholder={t('projects.search_placeholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="bg-[#0D1117] border border-gray-700/50 rounded-md pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-56 text-gray-300 placeholder-gray-600"
                    />
                </div>
                
                <div className="h-6 w-px bg-gray-700 mx-2"></div>

                {/* Status Filter */}
                <div className="flex items-center gap-1">
                    {(['all', ...Object.keys(statusConfig)] as (ProjectStatus | 'all')[]).map(status => (
                        <button
                            key={status}
                            onClick={() => setStatusFilter(status)}
                            className={`px-2 py-1 text-xs font-medium rounded-md capitalize transition-all border ${
                                statusFilter === status 
                                    ? 'bg-blue-900/50 border-blue-500 text-blue-200' 
                                    : 'bg-transparent border-transparent text-gray-400 hover:text-white hover:bg-gray-800'
                            }`}
                        >
                            {status === 'all' ? 'All' : statusConfig[status].label}
                        </button>
                    ))}
                </div>
            </div>
            
            <div className="flex items-center gap-3">
                {/* Sort Dropdown */}
                <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 font-medium uppercase">{t('projects.sort_by')}</span>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as SortOption)}
                        className="bg-[#0D1117] border border-gray-700/50 rounded-md px-2 py-1.5 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none text-gray-300"
                    >
                        <option value="recent">{t('projects.sort.recent')}</option>
                        <option value="deadline">{t('projects.sort.deadline')}</option>
                        <option value="budget">{t('projects.sort.budget')}</option>
                    </select>
                </div>

                <div className="flex items-center bg-[#0D1117] rounded-md border border-gray-700/50 p-0.5">
                    <button 
                        onClick={() => setViewMode('grid')}
                        className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
                        title={t('common.grid_view')}
                    >
                        <Icon name="layout-grid" className="w-4 h-4" />
                    </button>
                    <button 
                        onClick={() => setViewMode('list')}
                        className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
                        title={t('common.list_view')}
                    >
                        <Icon name="list" className="w-4 h-4" />
                    </button>
                    <button 
                        onClick={() => setViewMode('roadmap')}
                        className={`p-1.5 rounded-md transition-colors ${viewMode === 'roadmap' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white'}`}
                        title={t('projects.view_roadmap')}
                    >
                        <Icon name="chart-bar" className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
        <main className="flex-grow p-6 overflow-y-auto">
            {viewMode === 'grid' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {processedData.map(project => {
                        const members = project.memberIds.map(id => assignees[id]).filter(Boolean);
                        
                        return (
                            <ProjectCard 
                                key={project.id} 
                                project={project} 
                                members={members}
                                totalTasks={project._stats.totalTasks}
                                completedTasks={project._stats.completedTasks}
                                smartStatus={project._stats.smartStatus}
                                budgetUsed={project._stats.totalCost}
                                onClick={() => onSelectProject(project.id)}
                                statusConfig={statusConfig}
                            />
                        );
                    })}
                     <ProtectedComponent allowedRoles={['manager']}>
                        <button onClick={onOpenAddProjectModal} className="group bg-[#0D1117] border-2 border-dashed border-gray-800 rounded-xl p-5 flex flex-col items-center justify-center hover:border-blue-500/50 hover:bg-blue-900/5 transition-all text-gray-500 min-h-[300px]">
                            <div className="p-4 rounded-full bg-gray-800/50 group-hover:bg-blue-500/20 group-hover:text-blue-400 transition-colors mb-3">
                                <Icon name="plus" className="w-8 h-8" />
                            </div>
                            <span className="font-semibold group-hover:text-blue-400 transition-colors">{t('projects.create_new')}</span>
                            <span className="text-xs text-gray-600 mt-1">{t('projects.start_template')}</span>
                        </button>
                    </ProtectedComponent>
                </div>
            )}
            
            {viewMode === 'list' && (
                <div className="bg-[#161B22] border border-gray-800 rounded-lg overflow-hidden">
                    <table className="w-full text-left">
                        <thead className="bg-[#0D1117] border-b border-gray-800 text-gray-400 text-xs uppercase">
                            <tr>
                                <th className="px-6 py-3 font-semibold w-1/4">{t('projects.table.project')}</th>
                                <th className="px-6 py-3 font-semibold">{t('projects.table.status')}</th>
                                <th className="px-6 py-3 font-semibold w-1/6">{t('projects.table.progress')}</th>
                                <th className="px-6 py-3 font-semibold">{t('projects.table.timeline')}</th>
                                <th className="px-6 py-3 font-semibold">{t('projects.table.team')}</th>
                                <th className="px-6 py-3 font-semibold">{t('projects.table.tags')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                            {processedData.map(project => {
                                const members = project.memberIds.map(id => assignees[id]).filter(Boolean);
                                
                                return (
                                    <ProjectTableRow
                                        key={project.id}
                                        project={project}
                                        members={members}
                                        totalTasks={project._stats.totalTasks}
                                        completedTasks={project._stats.completedTasks}
                                        smartStatus={project._stats.smartStatus}
                                        budgetUsed={project._stats.totalCost}
                                        onClick={() => onSelectProject(project.id)}
                                        statusConfig={statusConfig}
                                    />
                                );
                            })}
                            <ProtectedComponent allowedRoles={['manager']}>
                                <tr onClick={onOpenAddProjectModal} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors cursor-pointer group">
                                    <td colSpan={6} className="px-6 py-4 text-center text-gray-500 group-hover:text-blue-400">
                                        <div className="flex items-center justify-center gap-2">
                                            <Icon name="plus" className="w-4 h-4"/>
                                            <span className="text-sm font-medium">{t('projects.create_new')}</span>
                                        </div>
                                    </td>
                                </tr>
                            </ProtectedComponent>
                        </tbody>
                    </table>
                </div>
            )}

            {viewMode === 'roadmap' && (
                <PortfolioRoadmap projects={processedData} onProjectClick={onSelectProject} />
            )}
        </main>
    </div>
  );
};
