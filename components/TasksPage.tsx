import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Task, Assignee, Project, Column, TaskGroupKey, TaskColumnKey, Priority, CustomView, TasksPageFilters, DateRangeFilter } from '../types.ts';
import { TaskListItem } from './TaskListItem.tsx';
import { PageHeader } from './PageHeader.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import { TasksToolbar } from './TasksToolbar.tsx';
import { SaveViewModal } from './SaveViewModal.tsx';
import { ImportTasksModal } from './ImportTasksModal.tsx';
import { Icon } from './Icons.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';

type TabName = 'assigned' | 'created' | 'private' | 'archived';
type ViewDensity = 'comfortable' | 'compact';

interface TasksPageProps {
  tasks: Task[];
  assignees: { [key: string]: Assignee };
  projects: Project[];
  columns: { [key: string]: Column };
  columnOrder: string[];
  onTaskClick: (task: Task) => void;
  onRestoreTask: (taskId: string) => void;
  // Fix: Update onUpdateTask signature to allow 'status' property.
  onUpdateTask: (taskId: string, updates: Partial<Omit<Task, 'id'>> & { status?: string }) => void;
  onBulkUpdate: (taskIds: string[], updates: Partial<Omit<Task, 'id'>>, newColumnId?: string) => void;
  onBulkArchive: (taskIds: string[]) => void;
  onImportTasks: (tasks: Partial<Task>[]) => void;
}

const TabButton: React.FC<{ name: string; tabId: TabName; activeTab: TabName; onClick: (tabId: TabName) => void }> = ({ name, tabId, activeTab, onClick }) => {
    const isActive = activeTab === tabId;
    return (
        <button
            onClick={() => onClick(tabId)}
            className={`px-3 py-2 text-sm font-medium rounded-t-md border-b-2 transition-colors whitespace-nowrap ${
                isActive 
                ? 'text-blue-400 border-blue-400'
                : 'text-gray-400 border-transparent hover:text-white hover:border-gray-600'
            }`}
        >
            {name}
        </button>
    );
};

// Fix: Remove export to break circular dependency with TasksToolbar.tsx. The constant will be passed as a prop.
// This needs to be dynamic based on translation, so moving into component or hook
const DEFAULT_VISIBLE_COLUMNS: TaskColumnKey[] = ['status', 'title', 'priority', 'dueDate', 'assignees'];

const groupTasksRecursively = (tasks: Task[], groupByKeys: TaskGroupKey[], level: number, maps: any): Record<string, any> | Task[] => {
    if (level >= groupByKeys.length || groupByKeys[level] === 'none') {
        return tasks;
    }

    const { projectsMap, assigneesMap, taskToColumnMap } = maps;
    const key = groupByKeys[level];
    const groups: Record<string, Task[]> = {};

    tasks.forEach((task: Task) => {
        let groupValues: string[] = [];
        switch (key) {
            case 'project':
                const project = task.projectId ? projectsMap.get(task.projectId) : null;
                groupValues.push(project ? project.name : 'No Project');
                break;
            case 'assignee':
                if (task.assigneeIds.length > 0) {
                    task.assigneeIds.forEach(id => {
                        const assignee = assigneesMap.get(id);
                        if (assignee) groupValues.push(assignee.name);
                    });
                } else {
                    groupValues.push('Unassigned');
                }
                break;
            case 'priority':
                groupValues.push(task.priority);
                break;
            case 'status':
                const column = taskToColumnMap.get(task.id);
                groupValues.push(column ? column.title : 'No Status');
                break;
        }

        groupValues.forEach(value => {
            if (!groups[value]) groups[value] = [];
            groups[value].push(task);
        });
    });

    const result: Record<string, any> = {};
    for (const groupValue in groups) {
        result[groupValue] = groupTasksRecursively(groups[groupValue], groupByKeys, level + 1, maps);
    }
    return result;
}

export const TasksPage: React.FC<TasksPageProps> = ({ 
    tasks, assignees, projects, columns, columnOrder, 
    onTaskClick, onRestoreTask, onUpdateTask, onBulkUpdate, onBulkArchive, onImportTasks 
}) => {
    const { t } = useLanguage();
    const [filters, setFilters] = useState<TasksPageFilters>({ searchTerm: '', priorities: [], dateRange: 'all' });
    const [sort, setSort] = useState<{ key: TaskColumnKey; order: 'asc' | 'desc' }>({ key: 'lastModified', order: 'desc' });
    const [activeTab, setActiveTab] = useState<TabName>('assigned');
    const { currentUser } = useAuth();
    
    const [groupBy, setGroupBy] = useState<TaskGroupKey[]>([]);
    const [visibleColumns, setVisibleColumns] = useState<Set<TaskColumnKey>>(() => {
        try {
            const saved = localStorage.getItem('visibleTaskColumns');
            return saved ? new Set(JSON.parse(saved)) : new Set(DEFAULT_VISIBLE_COLUMNS);
        } catch {
            return new Set(DEFAULT_VISIBLE_COLUMNS);
        }
    });
    
    const [density, setDensity] = useState<ViewDensity>('comfortable');
    const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
    const [savedViews, setSavedViews] = useState<CustomView[]>([]);
    const [activeView, setActiveView] = useState<CustomView | null>(null);
    const [isViewModified, setIsViewModified] = useState(false);
    const [isSaveViewModalOpen, setIsSaveViewModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);

    const ALL_COLUMNS: { key: TaskColumnKey; label: string }[] = useMemo(() => [
        { key: 'id', label: t('tasks.col.id') },
        { key: 'title', label: t('tasks.col.title') },
        { key: 'status', label: t('tasks.col.status') },
        { key: 'priority', label: t('tasks.col.priority') },
        { key: 'dueDate', label: t('tasks.col.due_date') },
        { key: 'assignees', label: t('tasks.col.assignees') },
        { key: 'projectId', label: t('tasks.col.project') },
        { key: 'creatorId', label: t('tasks.col.creator') },
        { key: 'lastModified', label: t('tasks.col.last_modified') },
    ], [t]);

    useEffect(() => {
      try {
        const storedViews = localStorage.getItem('taskViews');
        if (storedViews) {
            setSavedViews(JSON.parse(storedViews));
        }
      } catch (e) { console.error("Could not load views from localStorage", e); }
    }, []);

    const projectsMap = useMemo(() => new Map(projects.map(p => [p.id, p])), [projects]);
    // Fix: Explicitly type `a` as `Assignee` to prevent potential type inference issues with `Object.values`.
    const assigneesMap = useMemo(() => new Map(Object.values(assignees).map((a: Assignee) => [a.id, a])), [assignees]);
    const taskToColumnMap = useMemo(() => {
        const map = new Map<string, Column>();
        Object.values(columns).forEach((column: Column) => {
            column.taskIds.forEach(taskId => {
                map.set(taskId, column);
            });
        });
        return map;
    }, [columns]);

    const sortedAndFilteredTasks = useMemo(() => {
        if (!currentUser) return [];

        let tabFilteredTasks: Task[];
        if (activeTab === 'archived') {
            tabFilteredTasks = tasks.filter(task => task.archived);
        } else {
            const activeTasks = tasks.filter(task => !task.archived);
            switch (activeTab) {
                case 'created':
                    tabFilteredTasks = activeTasks.filter(task => task.creatorId === currentUser.id);
                    break;
                case 'private':
                    tabFilteredTasks = activeTasks.filter(task => task.isPrivate && (task.creatorId === currentUser.id || task.assigneeIds.includes(currentUser.id)));
                    break;
                case 'assigned':
                default:
                    tabFilteredTasks = activeTasks.filter(task => 
                        task.assigneeIds.some(aId => aId === currentUser.id)
                    );
                    break;
            }
        }
        
        // Fix: Explicitly cast `Object.values(columns)` to `Column[]` to resolve `unknown` type error.
        const doneColumn = (Object.values(columns) as Column[]).find(c => c.title === 'Done');
        const doneTaskIds = new Set(doneColumn ? doneColumn.taskIds : []);
        
        // Fix: Explicitly type 'task' to resolve type inference issue.
        // Fix: Cast `tabFilteredTasks` to ensure `task` is correctly typed as `Task` inside the filter callback.
        let searchedTasks = tabFilteredTasks.filter((task: Task) => {
            const searchTermMatch = !filters.searchTerm || task.title.toLowerCase().includes(filters.searchTerm.toLowerCase()) || task.id.toLowerCase().includes(filters.searchTerm.toLowerCase());
            const priorityMatch = !filters.priorities || filters.priorities.length === 0 || filters.priorities.includes(task.priority);

            if (!searchTermMatch || !priorityMatch) return false;

            if (filters.dateRange && filters.dateRange !== 'all') {
                const now = new Date();
                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                
                switch (filters.dateRange) {
                    case 'no_date':
                        return !task.dueDate;
                    case 'overdue':
                        return task.dueDate && new Date(task.dueDate) < today && !doneTaskIds.has(task.id);
                    case 'this_week':
                        if (!task.dueDate) return false;
                        const taskDate = new Date(task.dueDate);
                        const dayOfWeek = today.getDay();
                        const startOfWeek = new Date(new Date(today).setDate(today.getDate() - dayOfWeek));
                        const endOfWeek = new Date(startOfWeek);
                        endOfWeek.setDate(endOfWeek.getDate() + 6);
                        return taskDate >= startOfWeek && taskDate <= endOfWeek;
                }
            }
            return true;
        });

        // Fix: Explicitly type 'a' and 'b' to resolve type inference issues.
        return searchedTasks.sort((a: Task, b: Task) => {
            const { key, order } = sort;
            
            let valA, valB;
            if (key === 'projectId') {
                valA = projectsMap.get(a.projectId || '')?.name || '';
                valB = projectsMap.get(b.projectId || '')?.name || '';
            } else if (key === 'creatorId') {
                valA = assigneesMap.get(a.creatorId)?.name || '';
                valB = assigneesMap.get(b.creatorId)?.name || '';
            } else if (key === 'status') {
                valA = taskToColumnMap.get(a.id)?.title || '';
                valB = taskToColumnMap.get(b.id)?.title || '';
            } else if (key === 'assignees') {
                 valA = a.assigneeIds.length;
                 valB = b.assigneeIds.length;
            } else {
                valA = a[key as keyof Task];
                valB = b[key as keyof Task];
            }

            let comparison = 0;
            if (valA === null || valA === undefined) return 1;
            if (valB === null || valB === undefined) return -1;
            
            if (valA > valB) comparison = 1;
            else if (valA < valB) comparison = -1;
            
            return order === 'desc' ? comparison * -1 : comparison;
        });
    }, [tasks, filters, sort, activeTab, currentUser, projectsMap, assigneesMap, taskToColumnMap, columns]);

    const groupedTasks = useMemo(() => {
        if (groupBy.length === 0 || groupBy[0] === 'none') {
            return { 'All Tasks': sortedAndFilteredTasks };
        }
        return groupTasksRecursively(sortedAndFilteredTasks, groupBy, 0, { projectsMap, assigneesMap, taskToColumnMap });
    }, [groupBy, sortedAndFilteredTasks, projectsMap, assigneesMap, taskToColumnMap]);

    useEffect(() => {
        setSelectedTaskIds(new Set()); // Reset selection when filters or tabs change
    }, [activeTab, filters, groupBy, sort]);

    useEffect(() => {
        if (!activeView) return;
        
        const currentViewState = {
            filters,
            sort,
            groupBy,
            visibleColumns: Array.from(visibleColumns),
        };
        
        const savedViewState = {
            filters: activeView.filters,
            sort: activeView.sort,
            groupBy: activeView.groupBy,
            visibleColumns: activeView.visibleColumns,
        };

        setIsViewModified(JSON.stringify(currentViewState) !== JSON.stringify(savedViewState));
    }, [filters, sort, groupBy, visibleColumns, activeView]);

    const handleSort = (key: TaskColumnKey) => {
        setSort(prev => ({ key, order: prev.key === key && prev.order === 'asc' ? 'desc' : 'asc' }));
    };

    const handleColumnVisibilityChange = (key: TaskColumnKey) => {
        const newSet = new Set(visibleColumns);
        if (newSet.has(key)) {
            newSet.delete(key);
        } else {
            newSet.add(key);
        }
        setVisibleColumns(newSet);
        localStorage.setItem('visibleTaskColumns', JSON.stringify(Array.from(newSet)));
    };
    
    const handleSelectTask = (taskId: string) => {
        const newSelection = new Set(selectedTaskIds);
        if (newSelection.has(taskId)) {
            newSelection.delete(taskId);
        } else {
            newSelection.add(taskId);
        }
        setSelectedTaskIds(newSelection);
    };

    const handleSelectAll = () => {
        if (selectedTaskIds.size === sortedAndFilteredTasks.length) {
            setSelectedTaskIds(new Set());
        } else {
            setSelectedTaskIds(new Set(sortedAndFilteredTasks.map(t => t.id)));
        }
    };

    const handleSaveView = (name: string, isUpdate: boolean) => {
        const currentView: Omit<CustomView, 'id' | 'name'> = {
            filters,
            sort,
            groupBy,
            visibleColumns: Array.from(visibleColumns),
        };

        let newViews: CustomView[];
        if (isUpdate && activeView) {
            newViews = savedViews.map(v => v.id === activeView.id ? { ...activeView, ...currentView, name } : v);
        } else {
            const newView = { ...currentView, name, id: `view-${Date.now()}` };
            newViews = [...savedViews, newView];
            setActiveView(newView);
        }

        setSavedViews(newViews);
        localStorage.setItem('taskViews', JSON.stringify(newViews));
        setIsSaveViewModalOpen(false);
        setIsViewModified(false);
    };

    const handleLoadView = (view: CustomView | null) => {
        if (view) {
            setFilters(view.filters);
            setSort(view.sort);
            setGroupBy(view.groupBy);
            setVisibleColumns(new Set(view.visibleColumns));
        }
        setActiveView(view);
    };

    const handleDeleteView = (viewId: string) => {
        const newViews = savedViews.filter(v => v.id !== viewId);
        setSavedViews(newViews);
        localStorage.setItem('taskViews', JSON.stringify(newViews));
        if (activeView?.id === viewId) {
            setActiveView(null);
        }
    };
    
    const handleExportCSV = useCallback(() => {
        const headers = ALL_COLUMNS.filter(c => visibleColumns.has(c.key)).map(c => c.label);
        const rows = sortedAndFilteredTasks.map(task => {
            return ALL_COLUMNS.filter(c => visibleColumns.has(c.key)).map(col => {
                let value: any = '';
                switch (col.key) {
                    case 'title': value = task.title; break;
                    case 'id': value = task.id; break;
                    case 'status': value = taskToColumnMap.get(task.id)?.title || 'N/A'; break;
                    case 'priority': value = task.priority; break;
                    case 'dueDate': value = task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No date'; break;
                    case 'assignees': value = task.assigneeIds.map(id => assigneesMap.get(id)?.name).filter(Boolean).join(', '); break;
                    case 'projectId': value = projectsMap.get(task.projectId || '')?.name || 'N/A'; break;
                    case 'creatorId': value = assigneesMap.get(task.creatorId)?.name || 'N/A'; break;
                    case 'lastModified': value = new Date(task.lastModified).toLocaleString(); break;
                }
                return `"${String(value).replace(/"/g, '""')}"`;
            }).join(',');
        });

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", "tasks_export.csv");
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    }, [sortedAndFilteredTasks, visibleColumns, assigneesMap, projectsMap, taskToColumnMap, ALL_COLUMNS]);

    const handleClearFilters = () => {
        setFilters({ searchTerm: '', priorities: [], dateRange: 'all' });
    };

    const RenderGroupedRows: React.FC<{ data: Record<string, any> | Task[], level: number }> = ({ data, level }) => {
        if (Array.isArray(data)) {
            return data.map(task => (
                <TaskListItem 
                    key={task.id} task={task} assignees={assignees} onClick={() => onTaskClick(task)}
                    onRestore={onRestoreTask} isArchived={task.archived} visibleColumns={visibleColumns}
                    projectsMap={projectsMap} taskToColumnMap={taskToColumnMap}
                    isSelected={selectedTaskIds.has(task.id)} onSelect={() => handleSelectTask(task.id)}
                    density={density} onUpdateTask={onUpdateTask} allAssignees={Object.values(assignees)}
                    columns={columns} columnOrder={columnOrder}
                />
            ));
        }
        
        return (
            <>
                {Object.entries(data).map(([groupTitle, groupTasks]) => (
                    <React.Fragment key={groupTitle}>
                        <tr className="bg-gray-800/50 hover:bg-gray-800 sticky top-12 z-[5]">
                           <td colSpan={visibleColumns.size + 2} className="p-2 font-bold text-sm" style={{ paddingLeft: `${level * 20 + 10}px`}}>
                               {groupTitle} <span className="text-gray-400 font-normal">({Array.isArray(groupTasks) ? groupTasks.length : Object.keys(groupTasks).length})</span>
                           </td>
                        </tr>
                        <RenderGroupedRows data={groupTasks} level={level + 1} />
                    </React.Fragment>
                ))}
            </>
        );
    };

    const SortableHeader: React.FC<{ sortKey: TaskColumnKey; children: React.ReactNode }> = ({ sortKey, children }) => {
        const isSorting = sort.key === sortKey;
        return (
            <th onClick={() => handleSort(sortKey)} className="p-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-800/50">
                <div className="flex items-center gap-1">
                    {children}
                    {isSorting && (sort.order === 'asc' ? '▲' : '▼')}
                </div>
            </th>
        );
    };
    
    if (!currentUser) return null;

    const visibleHeaders = ALL_COLUMNS.filter(c => visibleColumns.has(c.key));

    return (
        <div className="flex flex-col h-full bg-[#0D1117]">
            <PageHeader title={t('nav.all_tasks')} subtitle={t('header.all_tasks_sub')} />
             <div className="px-4 border-b border-gray-800 flex-shrink-0 flex justify-between items-center">
                <div className="flex items-center gap-2 overflow-x-auto">
                    <TabButton name={t('tasks.tab.assigned')} tabId="assigned" activeTab={activeTab} onClick={setActiveTab} />
                    <TabButton name={t('tasks.tab.created')} tabId="created" activeTab={activeTab} onClick={setActiveTab} />
                    <TabButton name={t('tasks.tab.private')} tabId="private" activeTab={activeTab} onClick={setActiveTab} />
                    <TabButton name={t('tasks.tab.archived')} tabId="archived" activeTab={activeTab} onClick={setActiveTab} />
                </div>
            </div>
            
            <TasksToolbar
                filters={filters} onFiltersChange={setFilters}
                groupBy={groupBy} onGroupByChange={setGroupBy}
                density={density} onDensityChange={setDensity}
                visibleColumns={visibleColumns} onColumnVisibilityChange={handleColumnVisibilityChange}
                selectedTaskIds={selectedTaskIds}
                onBulkUpdate={onBulkUpdate} onBulkArchive={onBulkArchive}
                columns={columns} columnOrder={columnOrder}
                activeView={activeView} isViewModified={isViewModified}
                savedViews={savedViews}
                onLoadView={handleLoadView} onDeleteView={handleDeleteView}
                onSaveViewClick={() => setIsSaveViewModalOpen(true)}
                onExport={handleExportCSV}
                onImport={() => setIsImportModalOpen(true)}
                allColumns={ALL_COLUMNS}
            />

            <div className="flex-grow overflow-auto">
                <table className="w-full min-w-[800px]">
                    <thead className="bg-[#161B22] sticky top-0 z-10">
                        <tr>
                            <th className="p-3 w-10">
                                <input 
                                    type="checkbox"
                                    checked={selectedTaskIds.size > 0 && selectedTaskIds.size === sortedAndFilteredTasks.length}
                                    ref={el => { if (el) el.indeterminate = selectedTaskIds.size > 0 && selectedTaskIds.size < sortedAndFilteredTasks.length; }}
                                    onChange={handleSelectAll}
                                    className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500"
                                />
                            </th>
                            {visibleHeaders.map(col => (
                                <SortableHeader key={col.key} sortKey={col.key}>{col.label}</SortableHeader>
                            ))}
                            <th className="p-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        <RenderGroupedRows data={groupedTasks} level={0} />
                    </tbody>
                </table>
                {sortedAndFilteredTasks.length === 0 && (
                    <div className="text-center p-16 text-gray-500 flex flex-col items-center justify-center">
                        <Icon name="search" className="w-12 h-12 mb-4 text-gray-600" />
                        <h3 className="text-lg font-semibold text-gray-400">{t('tasks.no_match')}</h3>
                        <p className="mt-2 text-sm">
                            {t('tasks.try_clearing')}
                            {' '}
                            <button onClick={handleClearFilters} className="text-blue-400 hover:underline">
                                Clear
                            </button>
                            .
                        </p>
                    </div>
                )}
            </div>
            <SaveViewModal
                isOpen={isSaveViewModalOpen}
                onClose={() => setIsSaveViewModalOpen(false)}
                onSave={handleSaveView}
                existingView={activeView}
            />
            <ImportTasksModal 
                isOpen={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                onImport={onImportTasks}
            />
        </div>
    );
};