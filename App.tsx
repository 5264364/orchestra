import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Sidebar } from './components/Sidebar.tsx';
import { Header } from './components/Header.tsx';
import { KanbanBoard } from './components/KanbanBoard.tsx';
import { Dashboard } from './components/Dashboard.tsx';
import { TasksPage } from './components/TasksPage.tsx';
import { ProjectsPage } from './components/ProjectsPage.tsx';
import { ProjectDetailPage } from './components/ProjectDetailPage.tsx';
import { TeamPage } from './components/TeamPage.tsx';
import { ChatPage } from './components/ChatPage.tsx';
import { ReportsPage } from './components/ReportsPage.tsx';
import { SettingsPage } from './components/SettingsPage.tsx';
import { InboxPage } from './components/InboxPage.tsx';
import { MyWorkPage } from './components/MyWorkPage.tsx';
import { TaskModal } from './components/TaskModal.tsx';
import { ColumnForm } from './components/ColumnForm.tsx';
import { WipLimitForm } from './components/WipLimitForm.tsx';
import { ProjectForm } from './components/ProjectForm.tsx';
import { InviteMemberModal } from './components/InviteMemberModal.tsx';
import { MemberProfileModal } from './components/MemberProfileModal.tsx';
import { CalendarView } from './components/CalendarView.tsx';
import { DayDetailModal } from './components/DayDetailModal.tsx';
import { ShareTaskModal } from './components/ShareTaskModal.tsx';
import { LoginPage } from './components/LoginPage.tsx';
import { ManageTeamsModal } from './components/ManageTeamsModal.tsx';
import {
    Task, Column, Assignee, Project, Team, InboxItem, PageName, BoardFilters,
    ArchivingSettings, ChatChannel, FileAttachment, ChecklistItem
} from './types.ts';
import {
    fetchBoardData, fetchProjects, fetchTeams, fetchInboxItems, fetchChatChannels,
    uploadProjectFile, deleteProjectFile, updateProjectInFirestore, saveProjectToFirestore,
    saveTask as saveTaskToFirestore, updateTask as updateTaskInFirestore,
    reorderTasksInColumn, moveTaskBetweenColumns, saveColumn as saveColumnToFirestore,
    renameColumn as renameColumnInFirestore, deleteColumnAndMoveTasks, updateColumnOrder,
    updateWipLimit, updateTaskAndStatus, batchSaveTasks, createInvite, updateUser,
    addTeam, updateTeam, deleteTeam
} from './services/firebaseService.ts';

import { useAuth } from './contexts/AuthContext.tsx';
import { useToast } from './contexts/ToastContext.tsx';
import { useLanguage } from './contexts/LanguageContext.tsx';

const App: React.FC = () => {
    const { currentUser } = useAuth();
    const { showToast } = useToast();
    const { setLanguage, t } = useLanguage();

    const [tasks, setTasks] = useState<Record<string, Task>>({});
    const [columns, setColumns] = useState<Record<string, Column>>({});
    const [assignees, setAssignees] = useState<Record<string, Assignee>>({});
    const [columnOrder, setColumnOrder] = useState<string[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [teams, setTeams] = useState<Team[]>([]);
    const [inboxItems, setInboxItems] = useState<InboxItem[]>([]);
    const [settings, setSettings] = useState<ArchivingSettings>({ enabled: true, archiveAfterDays: 30 });

    const [isLoading, setIsLoading] = useState(true);
    const [activePage, setActivePage] = useState<PageName>('dashboard');
    const [initialBoardFilters, setInitialBoardFilters] = useState<BoardFilters | null>(null);
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

    // Modal States
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [taskModalDefaultColumnId, setTaskModalDefaultColumnId] = useState<string | null>(null);
    const [taskModalDefaultValues, setTaskModalDefaultValues] = useState<Partial<Task> | null>(null);

    const [isNewColumnModalOpen, setIsNewColumnModalOpen] = useState(false);
    const [isRenameColumnModalOpen, setIsRenameColumnModalOpen] = useState(false);
    const [isWipLimitModalOpen, setIsWipLimitModalOpen] = useState(false);
    const [selectedColumnId, setSelectedColumnId] = useState<string | null>(null);

    const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
    const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [selectedMember, setSelectedMember] = useState<Assignee | null>(null);
    const [isManageTeamsModalOpen, setIsManageTeamsModalOpen] = useState(false);

    const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false);
    const [isDayDetailModalOpen, setIsDayDetailModalOpen] = useState(false);
    const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | null>(null);

    const [isShareTaskModalOpen, setIsShareTaskModalOpen] = useState(false);
    const [taskToShare, setTaskToShare] = useState<Task | null>(null);

    const [initialChatConversationId, setInitialChatConversationId] = useState<string | null>(null);

    const taskToColumnMap = useMemo(() => {
        const map = new Map<string, Column>();
        Object.values(columns).forEach((col: Column) => {
            col.taskIds.forEach(tid => map.set(tid, col));
        });
        return map;
    }, [columns]);

    // Sync language from user preferences on load
    useEffect(() => {
        if (currentUser && currentUser.preferences?.language) {
            const prefLang = currentUser.preferences.language;
            if (prefLang === 'en' || prefLang === 'it') {
                setLanguage(prefLang);
            }
        }
    }, [currentUser, setLanguage]);

    // Set default page based on role when currentUser loads
    useEffect(() => {
        if (currentUser && activePage === 'dashboard' && currentUser.role === 'member') {
            setActivePage('my-work');
        }
    }, [currentUser]);

    useEffect(() => {
        if (!currentUser) return; // Don't fetch data if not logged in

        const loadData = async () => {
            setIsLoading(true);
            try {
                const [boardData, projectsData, teamsData, inboxData] = await Promise.all([
                    fetchBoardData(),
                    fetchProjects(),
                    fetchTeams(),
                    fetchInboxItems(),
                ]);
                setTasks(boardData.tasks);
                setColumns(boardData.columns);
                // Merge current user into assignees if not present (handled by fetchBoardData usually, but good for safety)
                setAssignees({ ...boardData.assignees, [currentUser.id]: currentUser });
                setColumnOrder(boardData.columnOrder);
                setProjects(projectsData);
                setTeams(teamsData);
                setInboxItems(inboxData);
            } catch (error) {
                console.error("Error loading data:", error);
                showToast("Failed to load application data. Please refresh.", "error");
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, [currentUser, showToast]); // Re-run when user logs in

    // Event Listeners for global actions
    useEffect(() => {
        const handleOpenNewTask = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            setSelectedTask(null);
            setTaskModalDefaultColumnId(detail?.columnId || 'col-1');
            setTaskModalDefaultValues(detail?.defaultValues || (detail?.description ? { description: detail.description } : null));
            setIsTaskModalOpen(true);
        };
        const handleOpenNewColumn = () => setIsNewColumnModalOpen(true);
        const handleOpenNewProject = () => setIsProjectModalOpen(true);
        const handleOpenCalendar = () => setIsCalendarModalOpen(true);
        const handleNavigate = (e: Event) => {
            const { page } = (e as CustomEvent).detail;
            if (page) setActivePage(page);
        }
        const handleAddInboxItems = (e: Event) => {
            const newItems = (e as CustomEvent).detail as InboxItem[];
            if (newItems?.length > 0) {
                setInboxItems(prev => [...newItems, ...prev]);
            }
        };
        const handleOpenChat = (e: Event) => {
            const { conversationId } = (e as CustomEvent).detail;
            setActivePage('chat');
            setInitialChatConversationId(conversationId);
        };

        window.addEventListener('open-new-task-modal', handleOpenNewTask);
        window.addEventListener('open-new-column-modal', handleOpenNewColumn);
        window.addEventListener('open-new-project-modal', handleOpenNewProject);
        window.addEventListener('open-calendar-modal', handleOpenCalendar);
        window.addEventListener('navigate-to-page', handleNavigate);
        window.addEventListener('add-inbox-items', handleAddInboxItems);
        window.addEventListener('open-chat-conversation', handleOpenChat);

        return () => {
            window.removeEventListener('open-new-task-modal', handleOpenNewTask);
            window.removeEventListener('open-new-column-modal', handleOpenNewColumn);
            window.removeEventListener('open-new-project-modal', handleOpenNewProject);
            window.removeEventListener('open-calendar-modal', handleOpenCalendar);
            window.removeEventListener('navigate-to-page', handleNavigate);
            window.removeEventListener('add-inbox-items', handleAddInboxItems);
            window.removeEventListener('open-chat-conversation', handleOpenChat);
        };
    }, []);

    const handleNavigate = useCallback((page: PageName) => {
        setActivePage(page);
        setInitialBoardFilters(null);
        if (page !== 'project-detail') {
            setSelectedProjectId(null);
        }
    }, []);

    const handleNavigateWithFilter = useCallback((filters: BoardFilters) => {
        setInitialBoardFilters(filters);
        setActivePage('kanban');
    }, []);


    const handleOpenTaskDetail = (task: Task) => {
        setSelectedTask(task);
        setIsTaskModalOpen(true);
    };

    const handleOpenAddTaskModal = (columnId: string) => {
        setSelectedTask(null);
        setTaskModalDefaultColumnId(columnId);
        setIsTaskModalOpen(true);
    };

    const handleSaveTask = async (taskData: Omit<Task, 'id' | 'comments' | 'creatorId' | 'checklist' | 'createdAt' | 'lastModified'>, taskId?: string) => {
        if (taskId) { // Update existing task
            setTasks(prev => ({ ...prev, [taskId]: { ...prev[taskId], ...taskData, lastModified: new Date().toISOString() } }));
            try {
                await updateTaskInFirestore(taskId, taskData);
                showToast("Task updated", "success");
            } catch (error) {
                console.error("Failed to update task:", error);
                showToast("Failed to update task", "error");
            }
        } else { // Create new task
            const tempId = `task-${Date.now()}`;
            const defaultColId = taskModalDefaultColumnId || 'col-1';
            const newTask: Task = {
                ...taskData,
                id: tempId, // Temporary ID for optimistic update
                comments: [],
                checklist: [],
                attachmentIds: [],
                creatorId: currentUser!.id,
                createdAt: new Date().toISOString(),
                lastModified: new Date().toISOString(),
            };
            // Optimistic UI updates
            setTasks(prev => ({ ...prev, [tempId]: newTask }));
            setColumns(prev => {
                const newCols = { ...prev };
                newCols[defaultColId].taskIds.push(tempId);
                return newCols;
            });
            if (newTask.projectId) {
                setProjects(prev => prev.map(p =>
                    p.id === newTask.projectId ? { ...p, taskIds: [...p.taskIds, tempId] } : p
                ));
            }

            const dataForFirestore: Omit<Task, 'id' | 'createdAt' | 'lastModified'> = {
                ...taskData,
                comments: [],
                checklist: [],
                attachmentIds: [],
                creatorId: currentUser!.id
            };

            try {
                const savedTask = await saveTaskToFirestore(dataForFirestore, defaultColId);
                // Replace temporary task with real one from Firestore
                setTasks(prev => {
                    const newTasks = { ...prev };
                    delete newTasks[tempId];
                    newTasks[savedTask.id] = savedTask;
                    return newTasks;
                });
                setColumns(prev => {
                    const newCols = { ...prev };
                    newCols[defaultColId].taskIds = newCols[defaultColId].taskIds.map(id => id === tempId ? savedTask.id : id);
                    return newCols;
                });
                if (savedTask.projectId) {
                    setProjects(prev => prev.map(p =>
                        p.id === savedTask.projectId ? { ...p, taskIds: p.taskIds.map(id => id === tempId ? savedTask.id : id) } : p
                    ));
                }
                showToast("Task created successfully", "success");
            } catch (error) {
                console.error("Failed to save task:", error);
                showToast("Failed to save task", "error");
                // Revert optimistic updates on failure
                setTasks(prev => {
                    const newTasks = { ...prev };
                    delete newTasks[tempId];
                    return newTasks;
                });
                setColumns(prev => {
                    const newCols = { ...prev };
                    newCols[defaultColId].taskIds = newCols[defaultColId].taskIds.filter(id => id !== tempId);
                    return newCols;
                });
            }
        }
        setIsTaskModalOpen(false);
        setSelectedTask(null);
        setTaskModalDefaultValues(null);
    };

    const handleImportTasks = async (newTasksData: Partial<Task>[]) => {
        if (!currentUser || newTasksData.length === 0) return;

        const defaultColId = 'col-1'; // Default to "To Do"

        const tasksToCreate: Omit<Task, 'id' | 'createdAt' | 'lastModified'>[] = newTasksData.map(t => ({
            title: t.title || 'Untitled',
            description: t.description || '',
            priority: t.priority || 'medium',
            assigneeIds: [],
            creatorId: currentUser.id,
            comments: [],
            checklist: [],
            attachmentIds: [],
            dueDate: t.dueDate || null,
            projectId: undefined // Could be mapped if projectId is in CSV
        }));

        try {
            const createdTasks = await batchSaveTasks(tasksToCreate, defaultColId);

            setTasks(prev => {
                const newTasksMap = { ...prev };
                createdTasks.forEach(t => { newTasksMap[t.id] = t; });
                return newTasksMap;
            });

            setColumns(prev => {
                const newCols = { ...prev };
                const newIds = createdTasks.map(t => t.id);
                newCols[defaultColId].taskIds = [...newCols[defaultColId].taskIds, ...newIds];
                return newCols;
            });

            showToast(`Successfully imported ${createdTasks.length} tasks.`, 'success');
        } catch (error) {
            console.error("Failed to import tasks:", error);
            showToast("Failed to import tasks. Please try again.", 'error');
        }
    };

    const handleDragEnd = async (result: { destination?: { droppableId: string, index: number }, source: { droppableId: string, index: number }, draggableId: string }) => {
        const { destination, source, draggableId } = result;
        if (!destination) return;
        if (source.droppableId === destination.droppableId && source.index === destination.index) return;

        const startCol = columns[source.droppableId];
        const finishCol = columns[destination.droppableId];

        // --- Optimistic UI Update ---
        if (startCol === finishCol) {
            // Fix: Cast Array.from result to string[] explicitly
            const newTaskIds = Array.from(startCol.taskIds) as string[];
            newTaskIds.splice(source.index, 1);
            newTaskIds.splice(destination.index, 0, draggableId);
            const newColumn = { ...startCol, taskIds: newTaskIds };
            setColumns(prev => ({ ...prev, [newColumn.id]: newColumn }));
            // --- Firestore Update ---
            try {
                await reorderTasksInColumn(newColumn.id, newTaskIds);
            } catch (error) {
                console.error("Failed to reorder task:", error);
                showToast("Failed to reorder task", "error");
                // Revert UI
                setColumns(prev => ({ ...prev, [startCol.id]: startCol }));
            }
        } else {
            // Fix: Cast Array.from result to string[] explicitly
            const startTaskIds = Array.from(startCol.taskIds) as string[];
            startTaskIds.splice(source.index, 1);
            const newStart = { ...startCol, taskIds: startTaskIds };

            // Fix: Cast Array.from result to string[] explicitly
            const finishTaskIds = Array.from(finishCol.taskIds) as string[];
            finishTaskIds.splice(destination.index, 0, draggableId);
            const newFinish = { ...finishCol, taskIds: finishTaskIds };

            setColumns(prev => ({ ...prev, [newStart.id]: newStart, [newFinish.id]: newFinish }));
            // --- Firestore Update ---
            try {
                await moveTaskBetweenColumns(draggableId, newStart.id, newFinish.id, startTaskIds, finishTaskIds);
            } catch (error) {
                console.error("Failed to move task:", error);
                showToast("Failed to move task", "error");
                // Revert UI
                setColumns(prev => ({ ...prev, [startCol.id]: startCol, [finishCol.id]: finishCol }));
            }
        }
    };

    const handleUpdateChecklist = (taskId: string, newChecklist: ChecklistItem[]) => {
        setTasks(prev => ({ ...prev, [taskId]: { ...prev[taskId], checklist: newChecklist } }));
        updateTaskInFirestore(taskId, { checklist: newChecklist }).catch(e => console.error("Failed to update checklist", e));
    }

    const handleUpdateTaskAttachments = (taskId: string, newAttachmentIds: string[]) => {
        setTasks(prev => ({ ...prev, [taskId]: { ...prev[taskId], attachmentIds: newAttachmentIds } }));
        updateTaskInFirestore(taskId, { attachmentIds: newAttachmentIds }).catch(e => console.error("Failed to update attachments", e));
    };

    const handleAddComment = (taskId: string, text: string) => {
        const newComment = { id: `comment-${Date.now()}`, authorId: currentUser!.id, text, timestamp: new Date().toISOString() };
        const oldComments = tasks[taskId].comments;
        setTasks(prev => {
            const task = prev[taskId];
            return { ...prev, [taskId]: { ...task, comments: [...task.comments, newComment] } };
        });
        updateTaskInFirestore(taskId, { comments: [...oldComments, newComment] }).catch(e => console.error("Failed to add comment", e));
    }

    const handleSaveColumn = async (name: string) => {
        if (selectedColumnId && isRenameColumnModalOpen) { // Rename
            setColumns(prev => ({ ...prev, [selectedColumnId]: { ...prev[selectedColumnId], title: name } }));
            try {
                await renameColumnInFirestore(selectedColumnId, name);
            } catch (e) {
                console.error("Failed to rename column", e);
                showToast("Failed to rename column", "error");
            }
        } else { // Create
            try {
                const newColumn = await saveColumnToFirestore(name, columnOrder);
                setColumns(prev => ({ ...prev, [newColumn.id]: newColumn }));
                setColumnOrder(prev => [...prev, newColumn.id]);
                showToast("Column created", "success");
            } catch (e) {
                console.error("Failed to create column", e);
                showToast("Failed to create column", "error");
            }
        }
        setIsNewColumnModalOpen(false);
        setIsRenameColumnModalOpen(false);
        setSelectedColumnId(null);
    };

    const handleOpenRenameColumn = (columnId: string) => {
        setSelectedColumnId(columnId);
        setIsRenameColumnModalOpen(true);
    };

    const handleDeleteColumn = async (columnId: string) => {
        if (window.confirm("Are you sure you want to delete this column? Its tasks will be moved to the first column.")) {
            const columnToDelete = columns[columnId];
            if (!columnToDelete) return;

            const inboxColumnId = columnOrder[0];
            const newOrder = columnOrder.filter(id => id !== columnId);

            // Extract tasks to move to avoid closure/type issues. Explicit typing.
            const tasksToMove: string[] = [...(columnToDelete.taskIds || [])];

            // Optimistic UI update
            const originalColumns = { ...columns };
            const originalOrder = [...columnOrder];

            setColumns(prevColumns => {
                const newColumns = { ...prevColumns };
                const inboxColumn = { ...newColumns[inboxColumnId] } as Column; // Explicit cast
                if (inboxColumn) {
                    inboxColumn.taskIds = [...(inboxColumn.taskIds || []), ...tasksToMove];
                    newColumns[inboxColumnId] = inboxColumn;
                }
                delete newColumns[columnId];
                return newColumns;
            });
            setColumnOrder(newOrder);

            try {
                await deleteColumnAndMoveTasks(columnId, inboxColumnId, tasksToMove, newOrder);
                showToast("Column deleted", "success");
            } catch (e) {
                console.error("Failed to delete column", e);
                showToast("Failed to delete column", "error");
                setColumns(originalColumns);
                setColumnOrder(originalOrder);
            }
        }
    };

    const handleReorderColumn = async (newOrder: string[]) => {
        setColumnOrder(newOrder);
        try {
            await updateColumnOrder(newOrder);
        } catch (e) {
            console.error("Failed to reorder columns", e);
            showToast("Failed to reorder columns", "error");
        }
    };

    const handleSetWipLimit = (columnId: string) => {
        setSelectedColumnId(columnId);
        setIsWipLimitModalOpen(true);
    };

    const handleSaveWipLimit = async (limit: number | null) => {
        if (selectedColumnId) {
            setColumns(prev => ({ ...prev, [selectedColumnId]: { ...prev[selectedColumnId], wipLimit: limit } }));
            try {
                await updateWipLimit(selectedColumnId, limit);
            } catch (e) {
                console.error("Failed to update WIP limit", e);
                showToast("Failed to update WIP limit", "error");
            }
        }
        setIsWipLimitModalOpen(false);
        setSelectedColumnId(null);
    };

    const handleArchiveTask = async (taskId: string) => {
        setTasks(prev => ({ ...prev, [taskId]: { ...prev[taskId], archived: true } }));
        await updateTaskInFirestore(taskId, { archived: true });
        showToast("Task archived", "info");
    };

    const handleRestoreTask = async (taskId: string) => {
        setTasks(prev => ({ ...prev, [taskId]: { ...prev[taskId], archived: false } }));
        await updateTaskInFirestore(taskId, { archived: false });
        showToast("Task restored", "success");
    };

    const handleUpdateTask = async (taskId: string, updates: Partial<Task>) => {
        setTasks(prev => ({ ...prev, [taskId]: { ...prev[taskId], ...updates, lastModified: new Date().toISOString() } }));
        await updateTaskInFirestore(taskId, updates);
    }

    const handleBulkUpdate = async (taskIds: string[], updates: Partial<Task>, newColumnId?: string) => {
        taskIds.forEach(id => {
            setTasks(prev => ({ ...prev, [id]: { ...prev[id], ...updates, lastModified: new Date().toISOString() } }));
        });
        // Batch update logic simulation
        for (const id of taskIds) {
            await updateTaskAndStatus(id, updates, newColumnId, newColumnId ? taskToColumnMap.get(id)?.id : undefined);
        }
        if (newColumnId) {
            setColumns(prev => {
                const next = { ...prev };
                taskIds.forEach(tid => {
                    // Explicitly type 'c' as Column to avoid 'unknown' error
                    const oldColId = (Object.values(prev) as Column[]).find((c: Column) => c.taskIds.includes(tid))?.id;
                    if (oldColId && oldColId !== newColumnId) {
                        next[oldColId] = { ...next[oldColId], taskIds: next[oldColId].taskIds.filter(id => id !== tid) };
                        next[newColumnId] = { ...next[newColumnId], taskIds: [...next[newColumnId].taskIds, tid] };
                    }
                });
                return next;
            });
            showToast(`Moved ${taskIds.length} tasks`, "success");
        } else {
            showToast(`Updated ${taskIds.length} tasks`, "success");
        }
    };

    const handleBulkArchive = async (taskIds: string[]) => {
        taskIds.forEach(id => handleArchiveTask(id));
        showToast(`Archived ${taskIds.length} tasks`, "info");
    };

    // Projects
    const handleSaveProject = async (projectData: Omit<Project, 'id'>, templateId?: string) => {
        const newProject: Project = { ...projectData, id: `proj-${Date.now()}` };

        setProjects(prev => [...prev, newProject]);
        try {
            await saveProjectToFirestore(newProject);
            showToast("Project created successfully", "success");
        } catch (e) {
            console.error("Failed to create project", e);
            showToast("Failed to create project", "error");
        }
        setIsProjectModalOpen(false);
    };

    const handleUpdateProject = async (projectId: string, updates: Partial<Project>) => {
        setProjects(prev => prev.map(p => p.id === projectId ? { ...p, ...updates } : p));
        await updateProjectInFirestore(projectId, updates);
    };

    const handleUploadProjectFile = async (files: FileList, folderId?: string) => {
        if (!selectedProjectId || !currentUser) return;
        Array.from(files).forEach(async (file) => {
            try {
                const newFile = await uploadProjectFile(selectedProjectId, file, currentUser.id);
                if (folderId) {
                    newFile.folderId = folderId;
                }

                setProjects(prev => prev.map(p => {
                    if (p.id === selectedProjectId) {
                        return { ...p, files: [...(p.files || []), newFile] };
                    }
                    return p;
                }));
                const proj = projects.find(p => p.id === selectedProjectId);
                if (proj) {
                    updateProjectInFirestore(selectedProjectId, { files: [...(proj.files || []), newFile] });
                }
                showToast(`File ${file.name} uploaded`, "success");
            } catch (e) {
                console.error("Upload failed", e);
                showToast(`Failed to upload ${file.name}`, "error");
            }
        });
    };

    const handleTaskFileUpload = async (taskId: string, files: FileList) => {
        if (!currentUser) return;
        const task = tasks[taskId];
        if (!task) return;
        const projectId = task.projectId || selectedProjectId;

        if (!projectId) return;

        const newFiles: FileAttachment[] = [];
        for (const file of Array.from(files)) {
            try {
                const newFile = await uploadProjectFile(projectId, file, currentUser.id);
                newFiles.push(newFile);
                showToast(`File ${file.name} attached`, "success");
            } catch (e) {
                console.error("Upload failed", e);
                showToast(`Failed to upload ${file.name}`, "error");
            }
        }

        // Update project files in state
        setProjects(prev => prev.map(p => {
            if (p.id === projectId) {
                return { ...p, files: [...(p.files || []), ...newFiles] };
            }
            return p;
        }));

        // Update project files in Firestore
        const project = projects.find(p => p.id === projectId);
        if (project) {
            updateProjectInFirestore(projectId, { files: [...(project.files || []), ...newFiles] });
        }

        // Attach to task
        const newAttachmentIds = newFiles.map(f => f.id);
        handleUpdateTaskAttachments(taskId, [...(task.attachmentIds || []), ...newAttachmentIds]);
    };

    const handleDeleteProjectFile = async (file: FileAttachment) => {
        if (!selectedProjectId) return;
        try {
            await deleteProjectFile(file.storagePath);
            setProjects(prev => prev.map(p => {
                if (p.id === selectedProjectId) {
                    return { ...p, files: (p.files || []).filter(f => f.id !== file.id) };
                }
                return p;
            }));
            const proj = projects.find(p => p.id === selectedProjectId);
            if (proj) updateProjectInFirestore(selectedProjectId, { files: (proj.files || []).filter(f => f.id !== file.id) });
            showToast("File deleted", "info");
        } catch (e) {
            console.error("Failed to delete file", e);
            showToast("Failed to delete file", "error");
        }
    };

    const handleSaveAsTemplate = (project: Project) => {
        const templateData: Project = {
            ...project,
            id: `proj-template-${Date.now()}`,
            name: `${project.name} Template`,
            isTemplate: true,
            taskIds: [], // Deep copy of tasks logic omitted for brevity
            memberIds: [currentUser!.id],
            statusUpdates: [],
            files: [],
        };
        setProjects(prev => [...prev, templateData]);
        saveProjectToFirestore(templateData);
        showToast('Project saved as template!', 'success');
    }

    // Settings
    const handleSettingsChange = (newSettings: ArchivingSettings) => {
        setSettings(newSettings);
        // Persist settings if needed
    };

    // Inbox
    const handleToggleRead = (itemId: string) => {
        setInboxItems(prev => prev.map(i => i.id === itemId ? { ...i, isRead: !i.isRead } : i));
    };
    const handleArchiveItem = (itemId: string) => {
        setInboxItems(prev => prev.map(i => i.id === itemId ? { ...i, archived: true } : i));
    };
    const handleMarkAllAsRead = () => {
        setInboxItems(prev => prev.map(i => ({ ...i, isRead: true })));
    };
    const handleArchiveAllRead = () => {
        setInboxItems(prev => prev.map(i => i.isRead ? { ...i, archived: true } : i));
    };

    // Dependencies
    const handleAddDependency = (taskId: string, dependencyId: string, type: 'blocks' | 'isBlockedBy') => {
        const task = tasks[taskId];
        if (!task) return;
        const updates: any = {};
        if (type === 'blocks') {
            updates.blocking = [...(task.blocking || []), dependencyId];
            const depTask = tasks[dependencyId];
            if (depTask) handleUpdateTask(dependencyId, { blockedBy: [...(depTask.blockedBy || []), taskId] });
        } else {
            updates.blockedBy = [...(task.blockedBy || []), dependencyId];
            const depTask = tasks[dependencyId];
            if (depTask) handleUpdateTask(dependencyId, { blocking: [...(depTask.blocking || []), taskId] });
        }
        handleUpdateTask(taskId, updates);
    };

    const handleRemoveDependency = (taskId: string, dependencyId: string, type: 'blocks' | 'isBlockedBy') => {
        const task = tasks[taskId];
        if (!task) return;
        const updates: any = {};
        if (type === 'blocks') {
            updates.blocking = (task.blocking || []).filter(id => id !== dependencyId);
            const depTask = tasks[dependencyId];
            if (depTask) handleUpdateTask(dependencyId, { blockedBy: (depTask.blockedBy || []).filter(id => id !== taskId) });
        } else {
            updates.blockedBy = (task.blockedBy || []).filter(id => id !== dependencyId);
            const depTask = tasks[dependencyId];
            if (depTask) handleUpdateTask(dependencyId, { blocking: (depTask.blocking || []).filter(id => id !== taskId) });
        }
        handleUpdateTask(taskId, updates);
    };

    const handleAddTeam = async (name: string) => {
        try {
            const newTeam = await addTeam(name);
            setTeams(prev => [...prev, newTeam]);
            showToast(`Team "${name}" created`, "success");
        } catch (e) {
            showToast("Failed to create team", "error");
        }
    };

    const handleUpdateTeam = async (teamId: string, updates: Partial<Team>) => {
        setTeams(prev => prev.map(t => t.id === teamId ? { ...t, ...updates } : t));
        await updateTeam(teamId, updates);
    };

    const handleDeleteTeam = async (teamId: string) => {
        if (window.confirm('Are you sure you want to delete this team?')) {
            setTeams(prev => prev.filter(t => t.id !== teamId));
            await deleteTeam(teamId);
            showToast("Team deleted", "info");
        }
    };

    // Centralized Member Update
    const handleUpdateMember = async (memberId: string, updates: Partial<Assignee>) => {
        setAssignees(prev => ({ ...prev, [memberId]: { ...prev[memberId], ...updates } }));
        await updateUser(memberId, updates);
    };

    const selectedProject = projects.find(p => p.id === selectedProjectId);

    if (!currentUser) return <LoginPage />;
    if (isLoading) return <div className="flex items-center justify-center h-screen bg-[#0D1117] text-white">Loading Application...</div>;

    return (
        <div className="flex h-screen bg-[#0D1117] text-gray-300 font-sans overflow-hidden">
            <Sidebar activePage={activePage} onNavigate={handleNavigate} />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <Header
                    activePage={activePage}
                    tasks={tasks}
                    projects={projects}
                    assignees={assignees}
                    columns={columns}
                    inboxItems={inboxItems}
                    onTaskClick={handleOpenTaskDetail}
                    onProjectClick={(id) => { setSelectedProjectId(id); setActivePage('project-detail'); }}
                    onMemberClick={(member) => { setSelectedMember(member); setIsProfileModalOpen(true); }}
                    onNotificationClick={(item) => {
                        if (item.taskId && tasks[item.taskId]) handleOpenTaskDetail(tasks[item.taskId]);
                        handleToggleRead(item.id);
                    }}
                    onMarkAllNotificationsRead={handleMarkAllAsRead}
                />
                {activePage === 'dashboard' && (
                    <Dashboard
                        tasks={tasks} columns={columns} assignees={assignees} inboxItems={inboxItems}
                        onTaskClick={handleOpenTaskDetail}
                        onInboxItemClick={(item) => {
                            if (item.taskId && tasks[item.taskId]) handleOpenTaskDetail(tasks[item.taskId]);
                        }}
                        onNavigateToInbox={() => setActivePage('inbox')}
                        onNavigateWithFilter={handleNavigateWithFilter}
                    />
                )}
                {activePage === 'kanban' && (
                    <KanbanBoard
                        columns={columns} tasks={tasks} assignees={assignees} columnOrder={columnOrder}
                        initialFilters={initialBoardFilters}
                        onBoardLoad={() => setInitialBoardFilters(null)}
                        onDragEnd={handleDragEnd}
                        onOpenAddTaskModal={handleOpenAddTaskModal}
                        onOpenTaskDetailModal={handleOpenTaskDetail}
                        onReorderColumn={handleReorderColumn}
                        onDeleteColumn={handleDeleteColumn}
                        onRenameColumn={handleOpenRenameColumn}
                        onSetWipLimit={handleSetWipLimit}
                        onArchiveTask={handleArchiveTask}
                    />
                )}
                {activePage === 'tasks' && (
                    <TasksPage
                        tasks={Object.values(tasks)} assignees={assignees} projects={projects}
                        columns={columns} columnOrder={columnOrder}
                        onTaskClick={handleOpenTaskDetail}
                        onRestoreTask={handleRestoreTask}
                        onUpdateTask={handleUpdateTask}
                        onBulkUpdate={handleBulkUpdate}
                        onBulkArchive={handleBulkArchive}
                        onImportTasks={handleImportTasks}
                    />
                )}
                {activePage === 'projects' && (
                    <ProjectsPage
                        projects={projects} assignees={assignees} tasks={tasks} columns={columns}
                        onOpenAddProjectModal={() => setIsProjectModalOpen(true)}
                        onSelectProject={(id) => { setSelectedProjectId(id); setActivePage('project-detail'); }}
                    />
                )}
                {activePage === 'project-detail' && selectedProject && (
                    <ProjectDetailPage
                        project={selectedProject} assignees={assignees} tasks={tasks} columns={columns}
                        onUpdateProject={handleUpdateProject}
                        onGoBack={() => setActivePage('projects')}
                        onTaskClick={handleOpenTaskDetail}
                        onSaveAsTemplate={handleSaveAsTemplate}
                        onUploadFiles={handleUploadProjectFile}
                        onDeleteFile={handleDeleteProjectFile}
                        onUpdateTask={handleUpdateTask}
                    />
                )}
                {activePage === 'team' && (
                    <TeamPage
                        assignees={Object.values(assignees)} tasks={Object.values(tasks)} columns={columns} teams={teams} allAssigneesMap={assignees}
                        onOpenInviteModal={() => setIsInviteModalOpen(true)}
                        onMemberClick={(member) => { setSelectedMember(member); setIsProfileModalOpen(true); }}
                        onUpdateMember={handleUpdateMember}
                        onOpenManageTeams={() => setIsManageTeamsModalOpen(true)}
                    />
                )}
                {activePage === 'chat' && (
                    <ChatPage
                        tasks={tasks} assignees={assignees} columns={columns}
                        initialConversationId={initialChatConversationId}
                        onClearInitialConversation={() => setInitialChatConversationId(null)}
                        onTaskClick={handleOpenTaskDetail}
                    />
                )}
                {activePage === 'reports' && (
                    <ReportsPage
                        tasks={Object.values(tasks)}
                        projects={projects}
                        assignees={assignees}
                        columns={columns}
                    />
                )}
                {activePage === 'settings' && <SettingsPage settings={settings} onSettingsChange={handleSettingsChange} />}
                {activePage === 'inbox' && (
                    <InboxPage
                        items={inboxItems} assignees={assignees} tasks={tasks}
                        onItemClick={(item) => {
                            if (item.taskId && tasks[item.taskId]) handleOpenTaskDetail(tasks[item.taskId]);
                            handleToggleRead(item.id);
                        }}
                        onToggleRead={handleToggleRead}
                        onArchiveItem={handleArchiveItem}
                        onMarkAllAsRead={handleMarkAllAsRead}
                        onArchiveAllRead={handleArchiveAllRead}
                    />
                )}
                {activePage === 'my-work' && (
                    <MyWorkPage
                        tasks={Object.values(tasks)} columns={columns} assignees={assignees} projects={projects}
                        onTaskClick={handleOpenTaskDetail}
                    />
                )}
            </div>

            {/* Modals */}
            <TaskModal
                isOpen={isTaskModalOpen}
                onClose={() => setIsTaskModalOpen(false)}
                task={selectedTask}
                assignees={Object.values(assignees)}
                allAssignees={Object.values(assignees)}
                onSave={handleSaveTask}
                onUpdateChecklist={handleUpdateChecklist}
                onAddComment={handleAddComment}

                defaultDueDate={null} // Could pass active calendar date here if needed
                allTasks={Object.values(tasks)}
                onAddDependency={handleAddDependency}
                onRemoveDependency={handleRemoveDependency}
                onRestore={handleRestoreTask}
                onShareTask={(task) => { setTaskToShare(task); setIsShareTaskModalOpen(true); }}
                defaultValues={taskModalDefaultValues || undefined}
                projectFiles={selectedProject?.files || []}
                onUpdateAttachments={handleUpdateTaskAttachments}
                onUploadAndAttach={handleTaskFileUpload}
            />

            {(isNewColumnModalOpen || isRenameColumnModalOpen) && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
                    <div className="fixed inset-0" onClick={() => { setIsNewColumnModalOpen(false); setIsRenameColumnModalOpen(false); }}></div>
                    <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-50 w-full max-w-md p-6">
                        <ColumnForm
                            onSave={handleSaveColumn}
                            onCancel={() => { setIsNewColumnModalOpen(false); setIsRenameColumnModalOpen(false); }}
                            initialName={isRenameColumnModalOpen && selectedColumnId ? columns[selectedColumnId]?.title : ''}
                        />
                    </div>
                </div>
            )}

            {isWipLimitModalOpen && selectedColumnId && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
                    <div className="fixed inset-0" onClick={() => setIsWipLimitModalOpen(false)}></div>
                    <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-50 w-full max-w-md p-6">
                        <WipLimitForm
                            currentLimit={columns[selectedColumnId]?.wipLimit || undefined}
                            onSave={handleSaveWipLimit}
                            onCancel={() => setIsWipLimitModalOpen(false)}
                        />
                    </div>
                </div>
            )}

            {isProjectModalOpen && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
                    <div className="fixed inset-0" onClick={() => setIsProjectModalOpen(false)}></div>
                    <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-50 w-full max-w-2xl p-6">
                        <ProjectForm
                            onSave={handleSaveProject}
                            onCancel={() => setIsProjectModalOpen(false)}
                            templates={projects.filter(p => p.isTemplate)}
                        />
                    </div>
                </div>
            )}

            <InviteMemberModal
                isOpen={isInviteModalOpen}
                onClose={() => setIsInviteModalOpen(false)}
                onSendInvite={(email, role, teamId) => {
                    createInvite(email, role, teamId);
                    showToast(`Invite sent to ${email}`, 'success');
                }}
                teams={teams}
            />

            <ManageTeamsModal
                isOpen={isManageTeamsModalOpen}
                onClose={() => setIsManageTeamsModalOpen(false)}
                teams={teams}
                onAddTeam={handleAddTeam}
                onUpdateTeam={handleUpdateTeam}
                onDeleteTeam={handleDeleteTeam}
            />

            {selectedMember && (
                <MemberProfileModal
                    isOpen={isProfileModalOpen}
                    onClose={() => setIsProfileModalOpen(false)}
                    member={selectedMember}
                    tasks={Object.values(tasks)}
                    allAssigneesMap={assignees}
                    onTaskClick={(task) => { setIsProfileModalOpen(false); handleOpenTaskDetail(task); }}
                    doneColumnId={columnOrder.find(id => columns[id].title === 'Done')}
                    taskToColumnMap={taskToColumnMap}
                    onUpdateMember={handleUpdateMember}
                />
            )}

            <CalendarView
                isOpen={isCalendarModalOpen}
                onClose={() => setIsCalendarModalOpen(false)}
                tasks={Object.values(tasks)}
                onDayClick={(date, dayTasks) => {
                    setSelectedCalendarDate(date);
                    setIsDayDetailModalOpen(true);
                }}
            />

            <DayDetailModal
                isOpen={isDayDetailModalOpen}
                onClose={() => setIsDayDetailModalOpen(false)}
                date={selectedCalendarDate}
                tasks={selectedCalendarDate ? Object.values(tasks).filter((t: Task) => t.dueDate && new Date(t.dueDate).toDateString() === selectedCalendarDate.toDateString()) : []}
                assignees={assignees}
                onTaskClick={(task) => { setIsDayDetailModalOpen(false); setIsCalendarModalOpen(false); handleOpenTaskDetail(task); }}
            />

            {taskToShare && (
                <ShareTaskModal
                    isOpen={isShareTaskModalOpen}
                    onClose={() => setIsShareTaskModalOpen(false)}
                    task={taskToShare}
                    channels={[]} // Fetch from chat service if needed
                    dms={Object.values(assignees).filter((u: Assignee) => u.id !== currentUser.id)}
                    onSend={() => {
                        setIsShareTaskModalOpen(false);
                        showToast('Task shared successfully!', 'success');
                    }}
                />
            )}
        </div>
    );
};

export default App;
