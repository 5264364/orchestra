import React, { useMemo } from 'react';
import { Icon } from './Icons.tsx';
import { PageHeader } from './PageHeader.tsx';
import { Task, Project, Assignee, Column } from '../types.ts';
import { 
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    BarChart, Bar, Legend, PieChart, Pie, Cell 
} from 'recharts';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface ReportsPageProps {
    tasks: Task[];
    projects: Project[];
    assignees: { [key: string]: Assignee };
    columns: { [key: string]: Column };
}

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export const ReportsPage: React.FC<ReportsPageProps> = ({ tasks, projects, assignees, columns }) => {
    const { t } = useLanguage();
    
    // --- 1. Executive KPIs ---
    const kpis = useMemo(() => {
        // Fix: Explicitly cast `Object.values(columns)` to `Column[]` to resolve `unknown` type error.
        const doneColumn = (Object.values(columns) as Column[]).find(c => c.title === 'Done');
        const doneTaskIds = new Set(doneColumn ? doneColumn.taskIds : []);
        
        const now = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        // Velocity: Tasks completed in last 30 days
        const completedRecently = tasks.filter(t => 
            doneTaskIds.has(t.id) && 
            new Date(t.lastModified) > thirtyDaysAgo
        ).length;
        const velocity = Math.round(completedRecently / 4); // Avg per week

        // On-Time Delivery
        const completedWithDueDate = tasks.filter(t => doneTaskIds.has(t.id) && t.dueDate);
        const onTime = completedWithDueDate.filter(t => new Date(t.lastModified) <= new Date(t.dueDate!)).length;
        const onTimeRate = completedWithDueDate.length > 0 ? Math.round((onTime / completedWithDueDate.length) * 100) : 100;

        // Time Accuracy (Est vs Actual)
        const trackedTasks = tasks.filter(t => t.estimatedHours && t.actualHours);
        const totalEst = trackedTasks.reduce((acc, t) => acc + (t.estimatedHours || 0), 0);
        const totalAct = trackedTasks.reduce((acc, t) => acc + (t.actualHours || 0), 0);
        const accuracy = totalEst > 0 ? Math.round((totalAct / totalEst) * 100) : 100; // >100 means over budget

        // Budget Burn (Current Month)
        const currentMonthBurn = tasks.reduce((acc, t) => {
            const modDate = new Date(t.lastModified);
            if (modDate.getMonth() === now.getMonth() && modDate.getFullYear() === now.getFullYear()) {
                const assigneesList = t.assigneeIds.map(id => assignees[id]).filter(Boolean);
                const avgRate = assigneesList.length > 0 
                    ? assigneesList.reduce((sum, a) => sum + (a.hourlyRate || 50), 0) / assigneesList.length 
                    : 50;
                // Rough estimate: Assume actualHours happened this month if lastModified is this month
                // Ideally we'd have a time log entry system, but this works for the current data model.
                return acc + ((t.actualHours || 0) * avgRate);
            }
            return acc;
        }, 0);

        return { velocity, onTimeRate, accuracy, currentMonthBurn };
    }, [tasks, columns, assignees]);

    // --- 2. Activity Trend (Last 30 Days) ---
    const activityData = useMemo(() => {
        const data: { date: string; Created: number; Completed: number }[] = [];
        // Fix: Explicitly cast `Object.values(columns)` to `Column[]` to resolve `unknown` type error.
        const doneColumn = (Object.values(columns) as Column[]).find(c => c.title === 'Done');
        const doneTaskIds = new Set(doneColumn ? doneColumn.taskIds : []);

        for (let i = 29; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            
            const createdCount = tasks.filter(t => new Date(t.createdAt).toDateString() === d.toDateString()).length;
            const completedCount = tasks.filter(t => 
                doneTaskIds.has(t.id) && new Date(t.lastModified).toDateString() === d.toDateString()
            ).length;

            data.push({ date: dateStr, Created: createdCount, Completed: completedCount });
        }
        return data;
    }, [tasks, columns]);

    // --- 3. Financial Overview (By Project) ---
    const financialData = useMemo(() => {
        return projects.map(proj => {
            const projTasks = tasks.filter(t => t.projectId === proj.id);
            let estCost = 0;
            let actCost = 0;

            projTasks.forEach(t => {
                const assigneesList = t.assigneeIds.map(id => assignees[id]).filter(Boolean);
                const avgRate = assigneesList.length > 0 
                    ? assigneesList.reduce((sum, a) => sum + (a.hourlyRate || 50), 0) / assigneesList.length 
                    : 50;
                
                estCost += (t.estimatedHours || 0) * avgRate;
                actCost += (t.actualHours || 0) * avgRate;
            });

            return {
                name: proj.name,
                Budget: Math.round(estCost),
                Actual: Math.round(actCost)
            };
        }).sort((a, b) => b.Budget - a.Budget).slice(0, 5); // Top 5 by budget
    }, [projects, tasks, assignees]);

    // --- 4. Team Workload ---
    const workloadData = useMemo(() => {
        const data: { name: string; value: number }[] = [];
        // Fix: Explicitly cast `Object.values(assignees)` to `Assignee[]` to resolve `unknown` type error.
        (Object.values(assignees) as Assignee[]).forEach(user => {
            const userTasks = tasks.filter(t => t.assigneeIds.includes(user.id) && !t.archived);
            const totalHours = userTasks.reduce((acc, t) => acc + (t.estimatedHours || 0), 0);
            if (totalHours > 0) {
                data.push({ name: user.name, value: totalHours });
            }
        });
        return data.sort((a, b) => b.value - a.value);
    }, [assignees, tasks]);

    const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

    return (
        <div className="flex-1 flex flex-col h-full bg-[#0D1117] overflow-y-auto">
            <PageHeader title={t('nav.reports')} subtitle={t('reports.subtitle')}>
                <button className="flex items-center gap-2 bg-gray-800 text-gray-300 px-4 py-2 rounded-md hover:bg-gray-700 transition-colors text-sm font-medium border border-gray-700">
                    <Icon name="download" className="w-4 h-4"/>
                    {t('common.export_pdf')}
                </button>
            </PageHeader>
            
            <main className="flex-grow p-6 space-y-6">
                
                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-gray-400 text-xs uppercase font-semibold">{t('reports.velocity')}</p>
                                <h3 className="text-2xl font-bold text-white mt-1">{kpis.velocity} Tasks</h3>
                            </div>
                            <div className="p-2 bg-blue-900/30 rounded-lg">
                                <Icon name="fire" className="w-6 h-6 text-blue-400" />
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-3">{t('reports.velocity_desc')}</p>
                    </div>

                    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-gray-400 text-xs uppercase font-semibold">{t('reports.on_time')}</p>
                                <h3 className={`text-2xl font-bold mt-1 ${kpis.onTimeRate >= 80 ? 'text-green-400' : 'text-yellow-400'}`}>
                                    {kpis.onTimeRate}%
                                </h3>
                            </div>
                            <div className="p-2 bg-green-900/30 rounded-lg">
                                <Icon name="check-badge" className="w-6 h-6 text-green-400" />
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-3">{t('reports.on_time_desc')}</p>
                    </div>

                    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-gray-400 text-xs uppercase font-semibold">{t('reports.accuracy')}</p>
                                <h3 className={`text-2xl font-bold mt-1 ${kpis.accuracy > 110 ? 'text-red-400' : 'text-white'}`}>
                                    {kpis.accuracy}%
                                </h3>
                            </div>
                            <div className="p-2 bg-purple-900/30 rounded-lg">
                                <Icon name="clock" className="w-6 h-6 text-purple-400" />
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-3">{t('reports.accuracy_desc')}</p>
                    </div>

                    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-gray-400 text-xs uppercase font-semibold">{t('reports.budget_burn')}</p>
                                <h3 className="text-2xl font-bold text-white mt-1">{formatter.format(kpis.currentMonthBurn)}</h3>
                            </div>
                            <div className="p-2 bg-yellow-900/30 rounded-lg">
                                <Icon name="chart-bar" className="w-6 h-6 text-yellow-400" />
                            </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-3">{t('reports.budget_burn_desc')}</p>
                    </div>
                </div>

                {/* Activity Chart */}
                <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 h-80">
                    <h3 className="text-lg font-bold text-white mb-4">{t('reports.chart_activity')}</h3>
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={activityData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                                </linearGradient>
                                <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="date" stroke="#6B7280" tick={{fontSize: 12}} />
                            <YAxis stroke="#6B7280" tick={{fontSize: 12}} />
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563', borderRadius: '0.5rem' }} />
                            <Area type="monotone" dataKey="Created" stroke="#3B82F6" fillOpacity={1} fill="url(#colorCreated)" />
                            <Area type="monotone" dataKey="Completed" stroke="#10B981" fillOpacity={1} fill="url(#colorCompleted)" />
                            <Legend />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Financial Overview */}
                    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 h-80">
                        <h3 className="text-lg font-bold text-white mb-4">{t('reports.chart_financial')}</h3>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={financialData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                                <XAxis dataKey="name" stroke="#6B7280" tick={{fontSize: 12}} />
                                <YAxis stroke="#6B7280" tick={{fontSize: 12}} />
                                <Tooltip 
                                    cursor={{fill: '#374151', opacity: 0.4}} 
                                    contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563', borderRadius: '0.5rem' }}
                                    formatter={(value: number) => formatter.format(value)} 
                                />
                                <Legend />
                                <Bar dataKey="Budget" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                                <Bar dataKey="Actual" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    {/* Team Workload */}
                    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 h-80">
                        <h3 className="text-lg font-bold text-white mb-4">{t('reports.chart_workload')}</h3>
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={workloadData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {workloadData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563', borderRadius: '0.5rem' }} />
                                <Legend layout="vertical" verticalAlign="middle" align="right" />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </main>
        </div>
    );
};