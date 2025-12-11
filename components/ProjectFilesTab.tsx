import React, { useState, useCallback, useMemo } from 'react';
import { Project, FileAttachment, Assignee, Folder } from '../types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { Icon } from './Icons.tsx';

interface ProjectFilesTabProps {
    project: Project;
    assignees: { [key: string]: Assignee };
    onUpload: (files: FileList, folderId?: string) => void;
    onDelete: (file: FileAttachment) => void;
    onUpdateProject: (projectId: string, updates: Partial<Project>) => void;
}

const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

const getFileIcon = (mimeType: string): React.ReactElement => {
    if (mimeType.startsWith('image/')) return <Icon name="photograph" className="w-8 h-8 text-purple-400" />;
    if (mimeType === 'application/pdf') return <Icon name="file-text" className="w-8 h-8 text-red-400" />;
    return <Icon name="file-text" className="w-8 h-8 text-gray-400" />;
}

export const ProjectFilesTab: React.FC<ProjectFilesTabProps> = ({ project, assignees, onUpload, onDelete, onUpdateProject }) => {
    const [currentFolderId, setCurrentFolderId] = useState<string | undefined>(undefined);
    const [isDragging, setIsDragging] = useState(false);
    const [previewFile, setPreviewFile] = useState<FileAttachment | null>(null);
    const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
    const [newFolderName, setNewFolderName] = useState('');

    const currentFolder = useMemo(() => {
        return project.folders?.find(f => f.id === currentFolderId);
    }, [project.folders, currentFolderId]);

    const displayFiles = useMemo(() => {
        return (project.files || []).filter(f => f.folderId === currentFolderId);
    }, [project.files, currentFolderId]);

    const displayFolders = useMemo(() => {
        // Since we are doing a simple 1-level folder structure for now (folders are always root), 
        // we show all folders when at root, and none when inside a folder.
        // If we implemented recursive folders, we would filter by parentId.
        if (currentFolderId) return [];
        return project.folders || [];
    }, [project.folders, currentFolderId]);

    const handleFileUpload = useCallback((files: FileList) => {
        if (!files || files.length === 0) return;
        onUpload(files, currentFolderId);
    }, [onUpload, currentFolderId]);

    const handleCreateFolder = () => {
        if (!newFolderName.trim()) return;
        const newFolder: Folder = {
            id: `folder-${Date.now()}`,
            name: newFolderName,
            createdAt: new Date().toISOString(),
        };
        onUpdateProject(project.id, { folders: [...(project.folders || []), newFolder] });
        setNewFolderName('');
        setIsCreateFolderOpen(false);
    };

    const handleDeleteFolder = (folderId: string) => {
        if (window.confirm("Are you sure? All files inside will be moved to the main area.")) {
            // Remove folder
            const newFolders = (project.folders || []).filter(f => f.id !== folderId);
            
            // Move files to root (or delete them? moving is safer)
            const newFiles = (project.files || []).map(f => 
                f.folderId === folderId ? { ...f, folderId: undefined } : f
            );

            onUpdateProject(project.id, { folders: newFolders, files: newFiles });
        }
    };

    // Drag and Drop Handlers
    const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => { e.preventDefault(); e.stopPropagation(); };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault(); e.stopPropagation(); setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileUpload(e.dataTransfer.files);
            e.dataTransfer.clearData();
        }
    };
    
    const handleDeleteFile = (file: FileAttachment) => {
        if(window.confirm(`Are you sure you want to delete "${file.name}"?`)){
            onDelete(file);
        }
    }

    return (
        <div className="space-y-6">
            {/* Breadcrumb & Actions */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-400">
                    <button 
                        onClick={() => setCurrentFolderId(undefined)} 
                        className={`hover:text-blue-400 ${!currentFolderId ? 'font-bold text-white' : ''}`}
                    >
                        Files
                    </button>
                    {currentFolder && (
                        <>
                            <Icon name="chevron-double-right" className="w-3 h-3" />
                            <span className="font-bold text-white">{currentFolder.name}</span>
                        </>
                    )}
                </div>
                {!currentFolderId && (
                    <button onClick={() => setIsCreateFolderOpen(true)} className="flex items-center gap-1 text-sm text-blue-400 hover:text-blue-300">
                        <Icon name="plus" className="w-4 h-4" /> New Folder
                    </button>
                )}
            </div>

            {/* Create Folder Input */}
            {isCreateFolderOpen && (
                <div className="flex items-center gap-2 p-3 bg-[#161B22] border border-gray-700 rounded-lg">
                    <Icon name="folder" className="w-6 h-6 text-blue-400" />
                    <input 
                        autoFocus
                        type="text" 
                        value={newFolderName}
                        onChange={e => setNewFolderName(e.target.value)}
                        placeholder="Folder Name"
                        className="bg-transparent border-b border-gray-600 focus:border-blue-500 outline-none text-sm text-white px-1 py-0.5"
                        onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
                    />
                    <button onClick={handleCreateFolder} className="text-xs bg-blue-600 text-white px-2 py-1 rounded">Create</button>
                    <button onClick={() => setIsCreateFolderOpen(false)} className="text-xs text-gray-400 hover:text-white">Cancel</button>
                </div>
            )}

            {/* Drag Drop Zone */}
            <div 
                onDragEnter={handleDragEnter}
                onDragLeave={handleDragLeave}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                className={`p-8 border-2 border-dashed rounded-lg text-center cursor-pointer transition-colors ${
                    isDragging ? 'border-blue-500 bg-blue-900/20' : 'border-gray-700 hover:border-gray-600'
                }`}
            >
                <input
                    type="file"
                    multiple
                    onChange={(e) => e.target.files && handleFileUpload(e.target.files)}
                    className="hidden"
                    id="file-upload-input"
                />
                <label htmlFor="file-upload-input" className="cursor-pointer">
                    <Icon name="upload" className="w-10 h-10 mx-auto text-gray-500 mb-2" />
                    <p className="font-semibold text-gray-300">
                        {currentFolder ? `Upload to ${currentFolder.name}` : 'Drag & drop files here'}
                    </p>
                    <p className="text-sm text-gray-500">or click to browse</p>
                </label>
            </div>

            <div className="bg-[#161B22] border border-gray-800 rounded-lg overflow-hidden">
                {/* Folders List */}
                {displayFolders.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 border-b border-gray-800">
                        {displayFolders.map(folder => (
                            <div 
                                key={folder.id} 
                                className="flex items-center justify-between p-3 bg-gray-800/50 hover:bg-gray-800 rounded-lg cursor-pointer group border border-transparent hover:border-gray-700"
                                onClick={() => setCurrentFolderId(folder.id)}
                            >
                                <div className="flex items-center gap-3 truncate">
                                    <Icon name="folder" className="w-6 h-6 text-blue-400 flex-shrink-0" />
                                    <span className="text-sm font-medium text-gray-200 truncate">{folder.name}</span>
                                </div>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handleDeleteFolder(folder.id); }}
                                    className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400"
                                >
                                    <Icon name="x" className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                {/* Files List */}
                 {displayFiles.length > 0 ? (
                    <div className="divide-y divide-gray-800">
                        {displayFiles.map(file => {
                            const uploader = assignees[file.uploaderId];
                            return (
                                <div key={file.id} className="p-3 flex items-center justify-between gap-4 group hover:bg-gray-800/30 transition-colors">
                                    <div 
                                        className="flex items-center gap-4 flex-grow truncate cursor-pointer"
                                        onClick={() => setPreviewFile(file)}
                                    >
                                        {getFileIcon(file.type)}
                                        <div className="truncate">
                                            <p className="font-medium truncate text-sm text-blue-300 hover:underline">{file.name}</p>
                                            <p className="text-xs text-gray-400">
                                                Uploaded by {uploader?.name || 'Unknown'} on {new Date(file.timestamp).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4 flex-shrink-0">
                                        <span className="text-sm text-gray-500">{formatBytes(file.size)}</span>
                                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-2">
                                            <a href={file.url} download={file.name} title="Download" target="_blank" rel="noopener noreferrer" className="p-2 rounded-md hover:bg-gray-700/50" onClick={e => e.stopPropagation()}>
                                                <Icon name="download" className="w-4 h-4 text-gray-400" />
                                            </a>
                                            <button onClick={(e) => { e.stopPropagation(); handleDeleteFile(file); }} title="Delete" className="p-2 rounded-md hover:bg-red-900/50">
                                                <Icon name="trash" className="w-4 h-4 text-red-400" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <p className="p-8 text-center text-gray-500 text-sm">
                        {displayFolders.length === 0 ? "No files or folders yet." : "No files in this folder."}
                    </p>
                )}
            </div>

            {/* Preview Modal (Lightbox) */}
            {previewFile && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={() => setPreviewFile(null)}>
                    <div className="relative w-full max-w-5xl h-full max-h-[90vh] flex flex-col items-center justify-center" onClick={e => e.stopPropagation()}>
                        <div className="absolute top-0 right-0 p-4 flex gap-4">
                            <a 
                                href={previewFile.url} 
                                download={previewFile.name} 
                                className="p-2 bg-gray-800 rounded-full hover:bg-gray-700 text-white"
                                title="Download"
                            >
                                <Icon name="download" className="w-6 h-6" />
                            </a>
                            <button 
                                onClick={() => setPreviewFile(null)} 
                                className="p-2 bg-gray-800 rounded-full hover:bg-gray-700 text-white"
                                title="Close"
                            >
                                <Icon name="x" className="w-6 h-6" />
                            </button>
                        </div>
                        
                        {previewFile.type.startsWith('image/') ? (
                            <img src={previewFile.url} alt={previewFile.name} className="max-w-full max-h-full object-contain" />
                        ) : previewFile.type === 'application/pdf' ? (
                            <iframe src={previewFile.url} className="w-full h-full bg-white rounded-lg" title={previewFile.name}></iframe>
                        ) : (
                            <div className="text-center text-white">
                                <Icon name="file-text" className="w-20 h-20 mx-auto text-gray-500 mb-4" />
                                <p className="text-xl font-bold">{previewFile.name}</p>
                                <p className="text-gray-400 mt-2">Preview not available for this file type.</p>
                                <a 
                                    href={previewFile.url} 
                                    download={previewFile.name}
                                    className="mt-6 inline-block px-6 py-2 bg-blue-600 rounded-md hover:bg-blue-700 text-white font-medium"
                                >
                                    Download File
                                </a>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};