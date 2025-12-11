
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Task, FileAttachment } from '../types.ts';
import { Icon } from './Icons.tsx';

interface TaskAttachmentsProps {
  task: Task;
  projectFiles: FileAttachment[];
  onUpdateAttachments: (newAttachmentIds: string[]) => void;
  onUploadAndAttach: (files: FileList) => void;
}

const getFileIcon = (mimeType: string): React.ReactElement => {
    if (mimeType.startsWith('image/')) {
        return <Icon name="photograph" className="w-5 h-5 text-purple-400" />;
    }
    return <Icon name="file-text" className="w-5 h-5 text-gray-400" />;
}

const AttachmentPicker: React.FC<{
    availableFiles: FileAttachment[];
    onAttach: (fileId: string) => void;
    onUpload: (files: FileList) => void;
    onClose: () => void;
}> = ({ availableFiles, onAttach, onClose, onUpload }) => {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) onClose();
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [ref, onClose]);

    return (
        <div ref={ref} className="absolute top-full right-0 mt-2 w-72 bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl z-20 flex flex-col">
            <div className="p-2 border-b border-gray-700">
                <p className="text-sm font-semibold">Attach from project</p>
            </div>
            <div className="max-h-40 overflow-y-auto">
                {availableFiles.length > 0 ? availableFiles.map(file => (
                    <button 
                        key={file.id} 
                        onClick={() => onAttach(file.id)}
                        className="w-full text-left flex items-center gap-3 p-2 text-sm hover:bg-gray-700/50"
                    >
                        {getFileIcon(file.type)}
                        <span className="truncate">{file.name}</span>
                    </button>
                )) : (
                    <p className="p-4 text-xs text-gray-500 text-center">No other files available in this project. Upload a new file below.</p>
                )}
            </div>
            <div className="p-2 border-t border-gray-700">
                <label htmlFor="task-file-upload-input" className="w-full text-center block cursor-pointer text-sm p-2 rounded-md bg-blue-600 text-white hover:bg-blue-700">
                    Upload New File
                </label>
                <input
                    type="file"
                    multiple
                    onChange={(e) => {
                        if (e.target.files) {
                            onUpload(e.target.files);
                            onClose();
                        }
                    }}
                    className="hidden"
                    id="task-file-upload-input"
                />
            </div>
        </div>
    )
};

export const TaskAttachments: React.FC<TaskAttachmentsProps> = ({ task, projectFiles, onUpdateAttachments, onUploadAndAttach }) => {
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    
    const projectFilesMap = useMemo(() => new Map(projectFiles.map(f => [f.id, f])), [projectFiles]);
    
    const attachedFiles = useMemo(() => {
        return (task.attachmentIds || [])
            .map(id => projectFilesMap.get(id))
            .filter((f): f is FileAttachment => !!f);
    }, [task.attachmentIds, projectFilesMap]);
    
    const availableFilesToAttach = useMemo(() => {
        const attachedIds = new Set(task.attachmentIds || []);
        return projectFiles.filter(f => !attachedIds.has(f.id));
    }, [projectFiles, task.attachmentIds]);

    const handleAttach = (fileId: string) => {
        const newAttachmentIds = [...(task.attachmentIds || []), fileId];
        onUpdateAttachments(newAttachmentIds);
    };
    
    const handleRemove = (fileId: string) => {
        const newAttachmentIds = (task.attachmentIds || []).filter(id => id !== fileId);
        onUpdateAttachments(newAttachmentIds);
    };
    
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-gray-200 flex items-center gap-2">
                    <Icon name="link" className="w-5 h-5"/>
                    Attachments
                </h3>
                <div className="relative">
                     <button onClick={() => setIsPickerOpen(p => !p)} className="text-sm text-blue-400 hover:underline">Attach File</button>
                     {isPickerOpen && (
                        <AttachmentPicker 
                            availableFiles={availableFilesToAttach}
                            onAttach={handleAttach}
                            onUpload={onUploadAndAttach}
                            onClose={() => setIsPickerOpen(false)}
                        />
                     )}
                </div>
            </div>
            
            <div className="space-y-2">
                {attachedFiles.map(file => (
                    <div key={file.id} className="flex items-center justify-between p-2 bg-gray-800/50 rounded-md group">
                        <div className="flex items-center gap-3 truncate">
                            {getFileIcon(file.type)}
                            <a href={file.url} download={file.name} className="text-sm text-gray-300 truncate hover:underline" title={file.name}>
                                {file.name}
                            </a>
                        </div>
                        <button onClick={() => handleRemove(file.id)} className="opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-red-900/50 text-gray-500 hover:text-red-400">
                            <Icon name="x" className="w-4 h-4" />
                        </button>
                    </div>
                ))}
                 {attachedFiles.length === 0 && (
                    <p className="text-xs text-gray-500">No files attached to this task.</p>
                )}
            </div>
        </div>
    );
};
