
import React, { useState, useMemo } from 'react';
import { Project, Assignee, Task, Column, FileAttachment, Milestone } from '../types.ts';
import { Icon } from './Icons.tsx';
import { PageHeader } from './PageHeader.tsx';
import { ProtectedComponent } from './ProtectedComponent.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { marked } from 'marked';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { ProjectFilesTab } from './ProjectFilesTab.tsx';
import { ProjectGanttChart } from './ProjectGanttChart.tsx';
import { ChatWindow } from './ChatPage.tsx';
import { fetchChatMessages, saveChatMessage, ensureProjectChannel } from '../services/firebaseService.ts';


interface ProjectDetailPageProps {
  project: Project;
  assignees: { [key: string]: Assignee };
  tasks: { [key: string]: Task };
  columns: { [key: string]: Column };
  onUpdateProject: (projectId: string, updates: Partial<Project>) => void;
  onGoBack: () => void;
  onTaskClick: (task: Task) => void;
  onSaveAsTemplate: (project: Project) => void;
  onUploadFiles: (files: FileList, folderId?: string) => void;
  onDeleteFile: (file: FileAttachment) => void;
  onUpdateTask: (taskId: string, updates: Partial<Task>) => void;
}

const timeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    if (seconds < 5) return "just now";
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
    return Math.floor(seconds) + " seconds ago";
};

const COLORS = ['#3B82F6', '#F59E0B', '#10B981', '#8B5CF6', '#EC4899'];

const ProjectHealth: React.FC<{
    projectTasks: Task[];
    taskToColumnMap: Map<string, Column>;
    doneColumnId: string | undefined;
    columns: { [key: string]: Column };
}> = ({ projectTasks, taskToColumnMap, doneColumnId, columns }) => {
    
    const stats = useMemo(() => {
        const total = projectTasks.length;
        if (total === 0) return { total: 0, completed: 0, overdue: 0, progress: 0, byStatus: [] };

        const completed = projectTasks.filter(t => taskToColumnMap.get(t.id)?.id === doneColumnId).length;
        const overdue = projectTasks.filter(t => 
            t.dueDate && new Date(t.dueDate) < new Date() && taskToColumnMap.get(t.id)?.id !== doneColumnId
        ).length;
        const progress = Math.round((completed / total) * 100);

        const byStatus = projectTasks.reduce((acc, task) => {
            const status = taskToColumnMap.get(task.id)?.title || 'Uncategorized';
            const existing = acc.find(item => item.name === status);
            if (existing) {
                existing.value += 1;
            } else {
                acc.push({ name: status, value: 1 });
            }
            return acc;
        }, [] as { name: string, value: number }[]);

        return { total, completed, overdue, progress, byStatus };

    }, [projectTasks, taskToColumnMap, doneColumnId]);

    return (
        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1 space-y-4">
                 <h3 className="text-lg font-bold">Project Health</h3>
                 <div className="space-y-2 text-sm">
                    <div className="flex justify-between"><span>Total Tasks:</span> <span className="font-bold">{stats.total}</span></div>
                    <div className="flex justify-between"><span>Completed:</span> <span className="font-bold">{stats.completed} ({stats.progress}%)</span></div>
                    <div className="flex justify-between"><span>Overdue:</span> <span className="font-bold text-red-400">{stats.overdue}</span></div>
                 </div>
                 <div className="w-full bg-gray-700 rounded-full h-2.5">
                    <div className="bg-blue-600 h-2.5 rounded-full" style={{width: `${stats.progress}%`}}></div>
                </div>
            </div>
            <div className="md:col-span-2 h-48">
                 <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={stats.byStatus} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={60} fill="#8884d8">
                            {stats.byStatus.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563' }} />
                        <Legend iconSize={10} layout="vertical" verticalAlign="middle" align="right" />
                    </PieChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
};

const ProjectBudget: React.FC<{
    projectTasks: Task[];
    assignees: { [key: string]: Assignee };
}> = ({ projectTasks, assignees }) => {
    const budgetData = useMemo(() => {
        let totalEstHours = 0;
        let totalActHours = 0;
        let estCost = 0;
        let actCost = 0;

        projectTasks.forEach(task => {
            const taskEstHours = task.estimatedHours || 0;
            const taskActHours = task.actualHours || 0;
            
            totalEstHours += taskEstHours;
            totalActHours += taskActHours;

            // Calculate cost based on assignees hourly rate
            // If multiple assignees, average their rates. If no assignee, use default rate.
            const taskAssignees = task.assigneeIds.map(id => assignees[id]).filter(Boolean);
            const defaultRate = 50; // Default $50/hr if no rate set
            
            let avgRate = defaultRate;
            if (taskAssignees.length > 0) {
                const totalRate = taskAssignees.reduce((sum, a) => sum + (a.hourlyRate || defaultRate), 0);
                avgRate = totalRate / taskAssignees.length;
            }

            estCost += taskEstHours * avgRate;
            actCost += taskActHours * avgRate;
        });

        const chartData = [
            { name: 'Hours', Estimated: totalEstHours, Actual: totalActHours },
            { name: 'Cost', Estimated: estCost, Actual: actCost } // Scaled differently in visualization potentially
        ];

        // Format currency
        const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

        return { totalEstHours, totalActHours, estCost, actCost, chartData, formatter };
    }, [projectTasks, assignees]);

    return (
        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Icon name="clipboard-list" className="w-5 h-5 text-green-400" />
                Financial & Time Budget
            </h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700/50">
                    <p className="text-xs text-gray-400 uppercase">Est. Hours</p>
                    <p className="text-xl font-bold text-white">{budgetData.totalEstHours}h</p>
                </div>
                <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700/50">
                    <p className="text-xs text-gray-400 uppercase">Actual Hours</p>
                    <p className={`text-xl font-bold ${budgetData.totalActHours > budgetData.totalEstHours ? 'text-red-400' : 'text-green-400'}`}>
                        {budgetData.totalActHours}h
                    </p>
                </div>
                <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700/50">
                    <p className="text-xs text-gray-400 uppercase">Est. Cost</p>
                    <p className="text-xl font-bold text-white">{budgetData.formatter.format(budgetData.estCost)}</p>
                </div>
                <div className="bg-gray-800/50 p-3 rounded-lg border border-gray-700/50">
                    <p className="text-xs text-gray-400 uppercase">Actual Cost</p>
                    <p className={`text-xl font-bold ${budgetData.actCost > budgetData.estCost ? 'text-red-400' : 'text-green-400'}`}>
                        {budgetData.formatter.format(budgetData.actCost)}
                    </p>
                </div>
            </div>

            <div className="h-64 flex flex-col md:flex-row gap-6">
                <div className="flex-1">
                    <h4 className="text-sm font-semibold text-gray-400 mb-2 text-center">Time Comparison (Hours)</h4>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[budgetData.chartData[0]]} layout="vertical" margin={{top: 5, right: 30, left: 20, bottom: 5}}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
                            <XAxis type="number" stroke="#9CA3AF" />
                            <YAxis dataKey="name" type="category" stroke="#9CA3AF" hide />
                            <Tooltip cursor={{fill: '#374151', opacity: 0.2}} contentStyle={{backgroundColor: '#1F2937', border: '1px solid #4B5563'}} />
                            <Legend />
                            <Bar dataKey="Estimated" fill="#3B82F6" radius={[0, 4, 4, 0]} />
                            <Bar dataKey="Actual" fill="#10B981" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className="flex-1">
                    <h4 className="text-sm font-semibold text-gray-400 mb-2 text-center">Cost Comparison (USD)</h4>
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[budgetData.chartData[1]]} layout="vertical" margin={{top: 5, right: 30, left: 20, bottom: 5}}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" horizontal={false} />
                            <XAxis type="number" stroke="#9CA3AF" />
                            <YAxis dataKey="name" type="category" stroke="#9CA3AF" hide />
                            <Tooltip cursor={{fill: '#374151', opacity: 0.2}} contentStyle={{backgroundColor: '#1F2937', border: '1px solid #4B5563'}} />
                            <Legend />
                            <Bar dataKey="Estimated" fill="#8B5CF6" radius={[0, 4, 4, 0]} />
                            <Bar dataKey="Actual" fill="#F59E0B" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};


export const ProjectDetailPage: React.FC<ProjectDetailPageProps> = ({ project, assignees, tasks, columns, onUpdateProject, onGoBack, onTaskClick, onSaveAsTemplate, onUploadFiles, onDeleteFile, onUpdateTask }) => {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'timeline' | 'files' | 'discussion'>('overview');
  const [isEditingOverview, setIsEditingOverview] = useState(false);
  const [overviewText, setOverviewText] = useState(project.overview);
  const [newStatusUpdate, setNewStatusUpdate] = useState('');
  
  const [isAddingResource, setIsAddingResource] = useState(false);
  const [newResourceTitle, setNewResourceTitle] = useState('');
  const [newResourceUrl, setNewResourceUrl] = useState('');

  const [isAddingMilestone, setIsAddingMilestone] = useState(false);
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState('');

  // Chat State
  const [chatChannelId, setChatChannelId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatTypingUsers, setChatTypingUsers] = useState<string[]>([]); // simplified, logic omitted for brevity in single component

  const { projectMembers, projectTasks, taskToColumnMap, doneColumnId } = useMemo(() => {
      const members = project.memberIds.map(id => assignees[id]).filter(Boolean);
      const pTasks = project.taskIds.map(id => tasks[id]).filter(Boolean);

      const tMap = new Map<string, Column>();
      // Fix: Explicitly type `col` by casting the array to resolve property access on `unknown`.
      for (const col of Object.values(columns) as Column[]) {
          for (const taskId of col.taskIds) {
              tMap.set(taskId, col);
          }
      }

      // Fix: Explicitly type `c` as `Column` in the find callback to resolve property access on `unknown`.
      const dColumnId = (Object.values(columns) as Column[]).find((c: Column) => c.title === 'Done')?.id;
      
      return { projectMembers: members, projectTasks: pTasks, taskToColumnMap: tMap, doneColumnId: dColumnId };
  }, [project.memberIds, project.taskIds, assignees, tasks, columns]);

  const parsedOverview = useMemo(() => {
    const html = marked.parse(overviewText, { breaks: true, gfm: true });
    return { __html: html as string };
  }, [overviewText]);

  // Effect to load/create channel when discussion tab is active
  React.useEffect(() => {
      const initChat = async () => {
          if (activeTab === 'discussion' && currentUser) {
              const channelId = await ensureProjectChannel(project, currentUser.id);
              if (channelId && channelId !== project.channelId) {
                  onUpdateProject(project.id, { channelId });
              }
              setChatChannelId(channelId);
          }
      };
      initChat();
  }, [activeTab, project, currentUser]);

  // Effect to load messages
  React.useEffect(() => {
      if (chatChannelId) {
          const unsubscribe = fetchChatMessages(chatChannelId, (msgs) => setChatMessages(msgs));
          return () => unsubscribe();
      }
  }, [chatChannelId]);

  const handleSaveOverview = () => {
    onUpdateProject(project.id, { overview: overviewText });
    setIsEditingOverview(false);
  };
  
  const handlePostUpdate = () => {
    if (!newStatusUpdate.trim() || !currentUser) return;
    const update = {
        authorId: currentUser.id,
        text: newStatusUpdate,
        timestamp: new Date().toISOString()
    };
    onUpdateProject(project.id, { statusUpdates: [...project.statusUpdates, update] });
    setNewStatusUpdate('');
  };
  
  const handleAddResource = () => {
    if (!newResourceTitle.trim() || !newResourceUrl.trim()) return;
    const newResource = { title: newResourceTitle, url: newResourceUrl };
    onUpdateProject(project.id, { keyResources: [...project.keyResources, newResource] });
    setNewResourceTitle('');
    setNewResourceUrl('');
    setIsAddingResource(false);
  };

  const handleAddMilestone = () => {
      if (!newMilestoneTitle.trim() || !newMilestoneDate) return;
      const newMilestone: Milestone = {
          id: `ms-${Date.now()}`,
          title: newMilestoneTitle,
          dueDate: new Date(newMilestoneDate).toISOString(),
          completed: false
      };
      onUpdateProject(project.id, { milestones: [...(project.milestones || []), newMilestone] });
      setNewMilestoneTitle('');
      setNewMilestoneDate('');
      setIsAddingMilestone(false);
  };

  const handleToggleMilestone = (milestoneId: string) => {
      const updatedMilestones = (project.milestones || []).map(ms => 
          ms.id === milestoneId ? { ...ms, completed: !ms.completed } : ms
      );
      onUpdateProject(project.id, { milestones: updatedMilestones });
  };

  const handleDeleteMilestone = (milestoneId: string) => {
      const updatedMilestones = (project.milestones || []).filter(ms => ms.id !== milestoneId);
      onUpdateProject(project.id, { milestones: updatedMilestones });
  };

  const handleOpenNewTask = () => {
      window.dispatchEvent(new CustomEvent('open-new-task-modal', {
          detail: { defaultValues: { projectId: project.id } }
      }));
  };

  // Chat Handlers
  const handleSendMessage = async (text: string) => {
      if (!chatChannelId || !currentUser) return;
      await saveChatMessage({
          conversationId: chatChannelId,
          senderId: currentUser.id,
          text,
      });
  };

  const handleExportData = () => {
      const data = {
          project: project,
          tasks: projectTasks,
      };
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${project.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_export.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };
  
  const renderContent = () => {
    switch (activeTab) {
        case 'overview':
            return (
                 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                     <div className="lg:col-span-2 space-y-6">
                        <ProjectHealth projectTasks={projectTasks} taskToColumnMap={taskToColumnMap} doneColumnId={doneColumnId} columns={columns}/>
                        
                        {/* Financial Widget Added Here */}
                        <ProjectBudget projectTasks={projectTasks} assignees={assignees} />

                        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                            <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold">Overview</h3>
                            <ProtectedComponent allowedRoles={['manager']}>
                                {!isEditingOverview && <button onClick={() => setIsEditingOverview(true)} className="text-sm text-blue-400">Edit</button>}
                            </ProtectedComponent>
                            </div>
                            {isEditingOverview ? (
                            <div>
                                <textarea
                                value={overviewText}
                                onChange={e => setOverviewText(e.target.value)}
                                rows={10}
                                className="w-full bg-[#0D1117] border border-gray-600 rounded-md p-2 text-sm"
                                />
                                <div className="flex justify-end gap-2 mt-2">
                                <button onClick={() => setIsEditingOverview(false)} className="text-sm px-3 py-1 bg-gray-700 rounded-md">Cancel</button>
                                <button onClick={handleSaveOverview} className="text-sm px-3 py-1 bg-blue-600 text-white rounded-md">Save</button>
                                </div>
                            </div>
                            ) : (
                            <div
                                className="prose prose-sm prose-invert max-w-none text-gray-300"
                                dangerouslySetInnerHTML={parsedOverview}
                            />
                            )}
                        </div>

                        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                            <h3 className="text-lg font-bold mb-4">Status Updates</h3>
                            <ProtectedComponent allowedRoles={['manager']}>
                            <div className="flex items-start gap-3 mb-4">
                                <img src={currentUser?.avatar} alt="You" className="w-8 h-8 rounded-full" />
                                <div className="flex-grow">
                                <textarea
                                    value={newStatusUpdate}
                                    onChange={e => setNewStatusUpdate(e.target.value)}
                                    placeholder="Post a new update..."
                                    rows={3}
                                    className="w-full bg-[#0D1117] border border-gray-600 rounded-md p-2 text-sm"
                                />
                                <div className="text-right mt-2">
                                    <button onClick={handlePostUpdate} disabled={!newStatusUpdate.trim()} className="text-sm px-4 py-1.5 bg-blue-600 text-white rounded-md disabled:opacity-50">Post</button>
                                </div>
                                </div>
                            </div>
                            </ProtectedComponent>
                            <div className="space-y-4">
                            {project.statusUpdates.slice().reverse().map((update, index) => {
                                const author = assignees[update.authorId];
                                return (
                                <div key={index} className="flex items-start gap-3">
                                    <img src={author?.avatar} alt={author?.name} className="w-8 h-8 rounded-full" />
                                    <div>
                                    <div className="flex items-baseline gap-2">
                                        <span className="font-semibold text-sm">{author?.name}</span>
                                        <span className="text-xs text-gray-500">{timeAgo(update.timestamp)}</span>
                                    </div>
                                    <p className="text-sm text-gray-300 whitespace-pre-wrap">{update.text}</p>
                                    </div>
                                </div>
                                );
                            })}
                            </div>
                        </div>
                     </div>

                    <div className="lg:col-span-1 space-y-6">
                        {/* Milestones Widget */}
                        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-bold flex items-center gap-2">
                                    <div className="w-3 h-3 rotate-45 bg-yellow-400"></div>
                                    Key Milestones
                                </h3>
                                <ProtectedComponent allowedRoles={['manager']}>
                                    <button onClick={() => setIsAddingMilestone(p => !p)} className="text-sm text-blue-400">{isAddingMilestone ? 'Cancel' : 'Add'}</button>
                                </ProtectedComponent>
                            </div>
                            {isAddingMilestone && (
                                <div className="space-y-2 mb-4 p-3 bg-gray-900/50 rounded-md">
                                    <input type="text" value={newMilestoneTitle} onChange={e => setNewMilestoneTitle(e.target.value)} placeholder="Milestone Title" className="w-full text-sm bg-[#0D1117] border border-gray-600 rounded-md px-2 py-1" />
                                    <input type="date" value={newMilestoneDate} onChange={e => setNewMilestoneDate(e.target.value)} className="w-full text-sm bg-[#0D1117] border border-gray-600 rounded-md px-2 py-1" />
                                    <button onClick={handleAddMilestone} className="text-xs w-full py-1 bg-blue-600 rounded-md">Add Milestone</button>
                                </div>
                            )}
                            <div className="space-y-3">
                                {project.milestones && project.milestones.length > 0 ? (
                                    project.milestones.sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()).map(ms => (
                                        <div key={ms.id} className="flex items-start gap-3 group">
                                            <input 
                                                type="checkbox" 
                                                checked={ms.completed} 
                                                onChange={() => handleToggleMilestone(ms.id)}
                                                className="mt-1 w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500"
                                            />
                                            <div className="flex-grow">
                                                <p className={`text-sm font-medium ${ms.completed ? 'line-through text-gray-500' : 'text-gray-200'}`}>{ms.title}</p>
                                                <p className="text-xs text-gray-500">{new Date(ms.dueDate).toLocaleDateString()}</p>
                                            </div>
                                            <ProtectedComponent allowedRoles={['manager']}>
                                                <button onClick={() => handleDeleteMilestone(ms.id)} className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400">
                                                    <Icon name="x" className="w-3 h-3" />
                                                </button>
                                            </ProtectedComponent>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500 text-center">No milestones set.</p>
                                )}
                            </div>
                        </div>

                         <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                            <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold">Key Resources</h3>
                            <ProtectedComponent allowedRoles={['manager']}>
                                <button onClick={() => setIsAddingResource(p => !p)} className="text-sm text-blue-400">{isAddingResource ? 'Cancel' : 'Add'}</button>
                            </ProtectedComponent>
                            </div>
                            {isAddingResource && (
                                <div className="space-y-2 mb-4 p-3 bg-gray-900/50 rounded-md">
                                    <input type="text" value={newResourceTitle} onChange={e => setNewResourceTitle(e.target.value)} placeholder="Title" className="w-full text-sm bg-[#0D1117] border border-gray-600 rounded-md px-2 py-1" />
                                    <input type="url" value={newResourceUrl} onChange={e => setNewResourceUrl(e.target.value)} placeholder="https://..." className="w-full text-sm bg-[#0D1117] border border-gray-600 rounded-md px-2 py-1" />
                                    <button onClick={handleAddResource} className="text-xs w-full py-1 bg-blue-600 rounded-md">Save Resource</button>
                                </div>
                            )}
                            <div className="space-y-2">
                            {project.keyResources.map((resource, index) => (
                                <a key={index} href={resource.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 p-2 rounded-md hover:bg-gray-800/50">
                                <Icon name="link" className="w-4 h-4 text-gray-400" />
                                <span className="text-sm text-blue-400 truncate">{resource.title}</span>
                                </a>
                            ))}
                            </div>
                        </div>

                        <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                            <h3 className="text-lg font-bold mb-4">Project Team ({projectMembers.length})</h3>
                            <div className="space-y-3">
                            {projectMembers.map(member => (
                                <div key={member.id} className="flex items-center gap-3">
                                <img src={member.avatar} alt={member.name} className="w-8 h-8 rounded-full" />
                                <div>
                                    <p className="font-semibold text-sm">{member.name}</p>
                                    <p className="text-xs text-gray-500 capitalize">{member.role.replace('-', ' ')}</p>
                                </div>
                                </div>
                            ))}
                            </div>
                        </div>
                    </div>
                </div>
            );
        case 'tasks':
            return (
                <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-bold">Tasks</h3>
                         <ProtectedComponent allowedRoles={['manager', 'team-lead']}>
                            <button onClick={handleOpenNewTask} className="flex items-center gap-2 bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-700 text-sm">
                                <Icon name="plus" className="w-4 h-4"/>
                                Add Task
                            </button>
                         </ProtectedComponent>
                    </div>
                    <div className="divide-y divide-gray-800">
                        {projectTasks.map(task => (
                            <div key={task.id} onClick={() => onTaskClick(task)} className="flex items-center justify-between p-2 cursor-pointer hover:bg-gray-800/50 rounded-md">
                                <div className="flex items-center gap-3">
                                    <Icon name="check-badge" className="w-5 h-5 text-gray-500" />
                                    <span className="text-sm font-medium">{task.title}</span>
                                </div>
                                <div className="flex items-center gap-4 text-xs">
                                    <span className="text-gray-400">{taskToColumnMap.get(task.id)?.title || 'No Status'}</span>
                                    <div className="flex -space-x-2">
                                        {task.assigneeIds.map(id => assignees[id]).filter(Boolean).map(a => (
                                            <img key={a.id} src={a.avatar} alt={a.name} title={a.name} className="w-5 h-5 rounded-full border border-[#161B22]" />
                                        ))}
                                    </div>
                                    {task.dueDate && <span className="text-gray-500">{new Date(task.dueDate).toLocaleDateString('en-US', {month: 'short', day: 'numeric'})}</span>}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            );
        case 'timeline':
            return <ProjectGanttChart tasks={projectTasks} taskToColumnMap={taskToColumnMap} milestones={project.milestones || []} onUpdateTask={onUpdateTask} />;
        case 'files':
            return <ProjectFilesTab project={project} onUpload={onUploadFiles} onDelete={onDeleteFile} assignees={assignees} onUpdateProject={onUpdateProject} />;
        case 'discussion':
            if (!chatChannelId) return <div className="p-8 text-center text-gray-500">Initializing project chat...</div>;
            return (
                <div className="h-[600px] bg-[#161B22] border border-gray-800 rounded-lg flex flex-col overflow-hidden">
                    <ChatWindow 
                        conversation={{ id: chatChannelId, name: project.name, description: 'Project Discussion Channel', memberIds: project.memberIds, isPrivate: false }}
                        messages={chatMessages}
                        onSendMessage={handleSendMessage}
                        onToggleReaction={() => {}} // Not implemented in this view for brevity, can reuse logic
                        onTyping={() => {}} // Not implemented
                        usersMap={assignees}
                        allTasks={tasks}
                        taskToColumnMap={taskToColumnMap}
                        onTaskClick={onTaskClick}
                        searchQuery=""
                        onSearchChange={() => {}}
                        typingUsers={[]}
                    />
                </div>
            )
    }
  }


  return (
    <div className="flex flex-col h-full">
      <PageHeader title={project.name} subtitle={project.description}>
        <ProtectedComponent allowedRoles={['manager']}>
          <div className="flex gap-2">
            <button
                onClick={handleExportData}
                className="flex items-center gap-2 bg-gray-800 text-gray-300 px-3 py-1.5 rounded-md hover:bg-gray-700 transition-colors text-sm font-medium border border-gray-700"
                title="Download JSON backup"
            >
                <Icon name="download" className="w-4 h-4" />
                Export Data
            </button>
            <button
                onClick={() => onSaveAsTemplate(project)}
                className="flex items-center gap-2 bg-gray-700 text-white px-3 py-1.5 rounded-md hover:bg-gray-600 transition-colors text-sm font-medium"
            >
                <Icon name="archive" className="w-4 h-4" />
                Save as Template
            </button>
          </div>
        </ProtectedComponent>
        <button onClick={onGoBack} className="text-sm text-blue-400 hover:underline">
          &larr; Back to Projects
        </button>
      </PageHeader>
       <div className="px-6 border-b border-gray-800">
            <nav className="flex space-x-4">
                <button onClick={() => setActiveTab('overview')} className={`py-3 text-sm font-medium border-b-2 ${activeTab === 'overview' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}>Overview</button>
                <button onClick={() => setActiveTab('tasks')} className={`py-3 text-sm font-medium border-b-2 ${activeTab === 'tasks' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}>Tasks ({projectTasks.length})</button>
                <button onClick={() => setActiveTab('timeline')} className={`py-3 text-sm font-medium border-b-2 ${activeTab === 'timeline' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}>Timeline</button>
                <button onClick={() => setActiveTab('files')} className={`py-3 text-sm font-medium border-b-2 ${activeTab === 'files' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}>Files ({project.files?.length || 0})</button>
                <button onClick={() => setActiveTab('discussion')} className={`py-3 text-sm font-medium border-b-2 ${activeTab === 'discussion' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}>Discussion</button>
            </nav>
        </div>
      <main className="flex-grow p-6 overflow-y-auto">
        {renderContent()}
      </main>
      <style>{`
          .prose ul { list-style-type: disc; padding-left: 1.5rem; }
          .prose strong { color: white; }
          .prose a { color: #60a5fa; }
      `}</style>
    </div>
  );
};