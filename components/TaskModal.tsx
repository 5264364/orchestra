import React, { useState, useEffect, useMemo } from 'react';
import { Task, Assignee, ChecklistItem, Comment, FileAttachment } from '../types.ts';
import { Icon } from './Icons.tsx';
import { TaskForm } from './TaskForm.tsx';
import { TaskDetailView } from './TaskDetailView.tsx';
import { CommentSection } from './CommentSection.tsx';
import { ProtectedComponent } from './ProtectedComponent.tsx';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  assignees: Assignee[];
  allAssignees: Assignee[];
  onSave: (taskData: Omit<Task, 'id' | 'comments' | 'creatorId' | 'checklist' | 'createdAt' | 'lastModified'>, taskId?: string) => void;
  onUpdateChecklist: (taskId: string, newChecklist: ChecklistItem[]) => void;
  onAddComment: (taskId: string, text: string) => void;

  defaultDueDate?: string | null;
  allTasks: Task[];
  onAddDependency: (taskId: string, dependencyId: string, type: 'blocks' | 'isBlockedBy') => void;
  onRemoveDependency: (taskId: string, dependencyId: string, type: 'blocks' | 'isBlockedBy') => void;
  onRestore: (taskId: string) => void;
  onShareTask: (task: Task) => void;
  defaultValues?: Partial<Task>;
  projectFiles: FileAttachment[];
  onUpdateAttachments: (taskId: string, newAttachmentIds: string[]) => void;
  onUploadAndAttach: (taskId: string, files: FileList) => void;
}

const priorityClasses = {
  low: 'bg-blue-900/50 text-blue-300 border-blue-700/50',
  medium: 'bg-yellow-900/50 text-yellow-300 border-yellow-700/50',
  high: 'bg-orange-900/50 text-orange-300 border-orange-700/50',
  urgent: 'bg-red-900/50 text-red-300 border-red-700/50',
};

type ModalTab = 'details' | 'activity';

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen, onClose, task, assignees, allAssignees, onSave, onUpdateChecklist, onAddComment, defaultDueDate,
  allTasks, onAddDependency, onRemoveDependency, onRestore, onShareTask, defaultValues, projectFiles, onUpdateAttachments,
  onUploadAndAttach
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<ModalTab>('details');

  const allAssigneesMap = useMemo(() => {
    return allAssignees.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {} as { [key: string]: Assignee });
  }, [allAssignees]);

  useEffect(() => {
    if (isOpen) {
      if (task) {
        setIsEditing(false);
        setActiveTab('details');
      } else {
        setIsEditing(true);
      }
    }
  }, [isOpen, task]);

  const handleSave = (taskData: Omit<Task, 'id' | 'comments' | 'creatorId' | 'checklist' | 'createdAt' | 'lastModified'>) => {
    onSave(taskData, task?.id);
    if (task) {
      setIsEditing(false);
    } else {
      onClose();
    }
  };

  const handleCancel = () => {
    if (task) {
      setIsEditing(false);
    } else {
      onClose();
    }
  };

  const handleUpdateChecklistWithId = (newChecklist: ChecklistItem[]) => {
    if (task) {
      onUpdateChecklist(task.id, newChecklist);
    }
  }

  const handleUpdateAttachmentsWithId = (newAttachmentIds: string[]) => {
    if (task) {
      onUpdateAttachments(task.id, newAttachmentIds);
    }
  }

  const handleUploadAndAttachWithId = (files: FileList) => {
    if (task) {
      onUploadAndAttach(task.id, files);
    }
  }

  // Fix: Defined missing handler function.
  const handleAddCommentWithId = (text: string) => {
    if (task) {
      onAddComment(task.id, text);
    }
  };

  const handleRestore = () => {
    if (task) {
      onRestore(task.id);
      onClose();
    }
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-30 flex items-center justify-center p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="relative bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-40 w-full max-w-3xl flex flex-col max-h-[90vh]">

        {isEditing ? (
          <div className="p-6 overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">{task ? 'Edit Task' : 'New Task'}</h2>
            <TaskForm
              onSave={handleSave}
              onCancel={handleCancel}
              task={task}
              assignees={allAssignees}

              defaultDueDate={defaultDueDate}
              defaultValues={defaultValues}
            />
          </div>
        ) : task && (
          <>
            {task.archived && (
              <div className="p-2 text-center bg-yellow-900/50 text-yellow-300 text-sm border-b border-yellow-700/50">
                This task is archived. Restore it to make changes.
              </div>
            )}
            <div className="p-6 border-b border-gray-700/50 flex-shrink-0">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-bold">{task.title}</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    Created by {allAssigneesMap[task.creatorId]?.name || 'Unknown'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {task.archived ? (
                    <button onClick={handleRestore} className="text-sm px-3 py-1 bg-blue-600 rounded-md hover:bg-blue-700 text-white">Restore Task</button>
                  ) : (
                    <>
                      <button onClick={() => onShareTask(task)} title="Share Task" className="p-2 rounded-md text-gray-400 hover:bg-gray-700 hover:text-white transition-colors">
                        <Icon name="share" className="w-5 h-5" />
                      </button>
                      <ProtectedComponent allowedRoles={['manager', 'team-lead']}>
                        <button onClick={() => setIsEditing(true)} className="text-sm text-blue-400 hover:text-blue-300">Edit</button>
                      </ProtectedComponent>
                    </>
                  )}
                  <button onClick={onClose}><Icon name="x" className="w-5 h-5" /></button>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                <div className={`capitalize text-xs font-semibold px-2 py-1 rounded-full border flex items-center gap-1 ${priorityClasses[task.priority]}`}>
                  {task.priority}
                </div>
                {task.dueDate && (
                  <div className="flex items-center gap-1.5 text-gray-400">
                    <Icon name="clock" className="w-4 h-4" />
                    <span>{new Date(task.dueDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <span className="text-gray-400">Assignees:</span>
                  <div className="flex -space-x-2">
                    {assignees.map(a => (
                      <img key={a.id} src={a.avatar} alt={a.name} title={a.name} className="w-6 h-6 rounded-full border-2 border-[#161B22]" />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex-grow overflow-y-auto">
              <div className="border-b border-gray-700/50 px-6">
                <nav className="flex space-x-4">
                  <button onClick={() => setActiveTab('details')} className={`py-3 text-sm font-medium border-b-2 ${activeTab === 'details' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}>Details</button>
                  <button onClick={() => setActiveTab('activity')} className={`py-3 text-sm font-medium border-b-2 ${activeTab === 'activity' ? 'text-blue-400 border-blue-400' : 'text-gray-400 border-transparent hover:text-white'}`}>Activity ({task.comments.length})</button>
                </nav>
              </div>
              <div className="p-6">
                {activeTab === 'details' ? (
                  <TaskDetailView
                    task={task}
                    onUpdateChecklist={handleUpdateChecklistWithId}
                    allTasks={allTasks}
                    onAddDependency={onAddDependency}
                    onRemoveDependency={onRemoveDependency}
                    projectFiles={projectFiles}
                    onUpdateAttachments={handleUpdateAttachmentsWithId}
                    onUploadAndAttach={handleUploadAndAttachWithId}
                  />
                ) : (
                  <CommentSection comments={task.comments} assignees={allAssigneesMap} onAddComment={handleAddCommentWithId} />
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};