
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Task, Project, Assignee, Column } from '../types.ts';
import { Icon } from './Icons.tsx';

interface GlobalSearchProps {
  tasks: { [key: string]: Task };
  projects: Project[];
  assignees: { [key: string]: Assignee };
  columns: { [key: string]: Column };
  onTaskClick: (task: Task) => void;
  onProjectClick: (projectId: string) => void;
  onMemberClick: (member: Assignee) => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({ 
    tasks, projects, assignees, columns,
    onTaskClick, onProjectClick, onMemberClick 
}) => {
    const [query, setQuery] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    // Keyboard shortcut (Cmd+K / Ctrl+K)
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                inputRef.current?.focus();
                setIsOpen(true);
            }
            if (e.key === 'Escape') {
                setIsOpen(false);
                inputRef.current?.blur();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Click outside to close
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const results = useMemo(() => {
        if (!query.trim()) return [];
        const lowerQuery = query.toLowerCase();

        // Safe check for tasks object and cast to Task[]
        const taskList = tasks ? (Object.values(tasks) as Task[]) : [];
        const foundTasks = taskList.filter(t => 
            !t.archived && (t.title.toLowerCase().includes(lowerQuery) || t.id.toLowerCase().includes(lowerQuery))
        ).slice(0, 5).map(t => ({ type: 'task' as const, data: t }));

        // Safe check for projects array
        const projectList = Array.isArray(projects) ? projects : [];
        const foundProjects = projectList.filter(p => 
            p.name.toLowerCase().includes(lowerQuery) || (p.tags && p.tags.some(tag => tag.toLowerCase().includes(lowerQuery)))
        ).slice(0, 3).map(p => ({ type: 'project' as const, data: p }));

        // Safe check for assignees object and cast to Assignee[]
        const assigneeList = assignees ? (Object.values(assignees) as Assignee[]) : [];
        const foundPeople = assigneeList.filter(a => 
            a.name.toLowerCase().includes(lowerQuery)
        ).slice(0, 3).map(a => ({ type: 'person' as const, data: a }));

        return [...foundProjects, ...foundTasks, ...foundPeople];
    }, [query, tasks, projects, assignees]);

    const handleSelect = (index: number) => {
        const item = results[index];
        if (!item) return;

        if (item.type === 'task') onTaskClick(item.data as Task);
        if (item.type === 'project') onProjectClick((item.data as Project).id);
        if (item.type === 'person') onMemberClick(item.data as Assignee);
        
        setIsOpen(false);
        setQuery('');
    };

    const handleInputKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev + 1) % results.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev - 1 + results.length) % results.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            handleSelect(selectedIndex);
        }
    };

    // Reset selection when results change
    useEffect(() => {
        setSelectedIndex(0);
    }, [results.length]);

    return (
        <div className="relative" ref={containerRef}>
            <div className="relative group">
                <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 group-focus-within:text-blue-400" />
                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setIsOpen(true); }}
                    onFocus={() => setIsOpen(true)}
                    onKeyDown={handleInputKeyDown}
                    placeholder="Search"
                    className="bg-[#161B22] border border-gray-700/50 rounded-md pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-32 md:w-64 text-gray-300 placeholder-gray-600 transition-all focus:w-48 md:focus:w-80"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 pointer-events-none">
                    <kbd className="hidden md:inline-block border border-gray-700 rounded px-1.5 text-[10px] text-gray-500 bg-gray-800">⌘K</kbd>
                </div>
            </div>

            {isOpen && query.trim() && (
                <div className="absolute top-full left-0 mt-2 w-72 md:w-96 bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl z-50 overflow-hidden">
                    {results.length > 0 ? (
                        <ul className="py-2">
                            {results.map((item, index) => {
                                const isSelected = index === selectedIndex;
                                return (
                                    <li 
                                        key={`${item.type}-${(item.data as any).id}`}
                                        onClick={() => handleSelect(index)}
                                        onMouseEnter={() => setSelectedIndex(index)}
                                        className={`px-4 py-2.5 cursor-pointer flex items-center gap-3 ${isSelected ? 'bg-blue-600/20' : 'hover:bg-gray-700/50'}`}
                                    >
                                        <div className={`p-2 rounded-md flex-shrink-0 ${
                                            item.type === 'task' ? 'bg-blue-900/30 text-blue-400' :
                                            item.type === 'project' ? 'bg-green-900/30 text-green-400' :
                                            'bg-purple-900/30 text-purple-400'
                                        }`}>
                                            <Icon name={
                                                item.type === 'task' ? 'check-badge' :
                                                item.type === 'project' ? 'projects' : 'user'
                                            } className="w-4 h-4" />
                                        </div>
                                        <div className="flex-grow min-w-0">
                                            <div className="flex justify-between items-center">
                                                <p className={`text-sm font-medium truncate ${isSelected ? 'text-blue-300' : 'text-gray-200'}`}>
                                                    {(item.data as any).title || (item.data as any).name}
                                                </p>
                                                <span className="text-[10px] uppercase text-gray-500 font-semibold tracking-wider ml-2">{item.type}</span>
                                            </div>
                                            {item.type === 'task' && (
                                                <p className="text-xs text-gray-500 truncate">
                                                    {(item.data as Task).id} • {columns && columns[((Object.values(columns) as Column[]).find(c => c.taskIds.includes((item.data as Task).id))?.id || '')]?.title || 'No Status'}
                                                </p>
                                            )}
                                            {item.type === 'project' && (
                                                <p className="text-xs text-gray-500 truncate">
                                                    {(item.data as Project).status.replace('-', ' ')}
                                                </p>
                                            )}
                                            {item.type === 'person' && (
                                                <p className="text-xs text-gray-500 truncate">
                                                    {(item.data as Assignee).role}
                                                </p>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <div className="p-8 text-center text-gray-500">
                            <Icon name="search" className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No results found for "{query}"</p>
                        </div>
                    )}
                    <div className="bg-[#161B22] border-t border-gray-700 px-3 py-1.5 flex justify-between items-center text-[10px] text-gray-500 hidden md:flex">
                        <span><span className="font-bold">↑↓</span> to navigate</span>
                        <span><span className="font-bold">Enter</span> to select</span>
                        <span><span className="font-bold">Esc</span> to close</span>
                    </div>
                </div>
            )}
        </div>
    );
};
