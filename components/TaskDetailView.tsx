
import React, { useMemo } from 'react';
import { Task, ChecklistItem, FileAttachment } from '../types.ts';
import { Checklist } from './Checklist.tsx';
import { Dependencies } from './Dependencies.tsx';
import { TaskAttachments } from './TaskAttachments.tsx';
import { marked } from 'marked';

interface TaskDetailViewProps {
  task: Task;
  onUpdateChecklist: (newChecklist: ChecklistItem[]) => void;
  allTasks: Task[];
  onAddDependency: (taskId: string, dependencyId: string, type: 'blocks' | 'isBlockedBy') => void;
  onRemoveDependency: (taskId:string, dependencyId: string, type: 'blocks' | 'isBlockedBy') => void;
  projectFiles: FileAttachment[];
  onUpdateAttachments: (newAttachmentIds: string[]) => void;
  onUploadAndAttach: (files: FileList) => void;
}

export const TaskDetailView: React.FC<TaskDetailViewProps> = ({ 
    task, onUpdateChecklist, allTasks, onAddDependency, onRemoveDependency,
    projectFiles, onUpdateAttachments, onUploadAndAttach
}) => {
  const parsedDescription = useMemo(() => {
    const html = marked.parse(task.description, { breaks: true, gfm: true });
    return { __html: html as string };
  }, [task.description]);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-gray-200 mb-2">Description</h3>
        <div
          className="prose prose-sm prose-invert max-w-none text-gray-300 space-y-2"
          dangerouslySetInnerHTML={parsedDescription}
        />
        <style>{`
          .prose ul { list-style-type: disc; padding-left: 1.5rem; }
          .prose strong { color: white; }
          .prose a { color: #60a5fa; }
        `}</style>
      </div>

      <div className="border-t border-gray-700 pt-6">
         <TaskAttachments 
            task={task}
            projectFiles={projectFiles}
            onUpdateAttachments={onUpdateAttachments}
            onUploadAndAttach={onUploadAndAttach}
         />
      </div>
      
      <div className="border-t border-gray-700 pt-6">
         <Dependencies 
            task={task} 
            allTasks={allTasks}
            onAddDependency={onAddDependency}
            onRemoveDependency={onRemoveDependency}
        />
      </div>

      <div className="border-t border-gray-700 pt-6">
         <Checklist items={task.checklist || []} onUpdate={onUpdateChecklist} />
      </div>
      
    </div>
  );
};
