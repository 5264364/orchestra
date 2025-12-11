import React, { useState, useRef, useEffect } from 'react';
import { Task, Column, TaskGroupKey, TaskColumnKey, Priority, CustomView, TasksPageFilters, DateRangeFilter } from '../types.ts';
import { Icon } from './Icons.tsx';


interface TasksToolbarProps {
    filters: TasksPageFilters;
    onFiltersChange: (filters: TasksPageFilters) => void;
    groupBy: TaskGroupKey[];
    onGroupByChange: (groupBy: TaskGroupKey[]) => void;
    density: 'compact' | 'comfortable';
    onDensityChange: (density: 'compact' | 'comfortable') => void;
    visibleColumns: Set<TaskColumnKey>;
    onColumnVisibilityChange: (key: TaskColumnKey) => void;
    selectedTaskIds: Set<string>;
    onBulkUpdate: (taskIds: string[], updates: Partial<Omit<Task, 'id'>>, newColumnId?: string) => void;
    onBulkArchive: (taskIds: string[]) => void;
    columns: { [key: string]: Column };
    columnOrder: string[];
    activeView: CustomView | null;
    isViewModified: boolean;
    savedViews: CustomView[];
    onLoadView: (view: CustomView | null) => void;
    onDeleteView: (viewId: string) => void;
    onSaveViewClick: () => void;
    onExport: () => void;
    onImport: () => void;
    // Fix: Add allColumns prop to break circular dependency.
    allColumns: { key: TaskColumnKey; label: string }[];
}

const DropdownMenu: React.FC<{ button: React.ReactNode; children: React.ReactNode; widthClass?: string; }> = ({ button, children, widthClass = 'w-64' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (ref.current && !ref.current.contains(event.target as Node)) setIsOpen(false);
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [ref]);

    return (
        <div className="relative" ref={ref}>
            <div onClick={() => setIsOpen(p => !p)}>{button}</div>
            {isOpen && (
                <div className={`absolute top-full left-0 mt-2 ${widthClass} bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl z-20`}>
                    {children}
                </div>
            )}
        </div>
    );
};

const priorities: Priority[] = ['low', 'medium', 'high', 'urgent'];

export const TasksToolbar: React.FC<TasksToolbarProps> = ({
    filters, onFiltersChange, groupBy, onGroupByChange, density, onDensityChange,
    visibleColumns, onColumnVisibilityChange, selectedTaskIds, onBulkUpdate, onBulkArchive,
    columns, columnOrder, activeView, isViewModified, savedViews, onLoadView, onDeleteView,
    onSaveViewClick, onExport, onImport, allColumns
}) => {
    const handleAddGroupBy = () => {
        const availableGroups: TaskGroupKey[] = ['project', 'assignee', 'priority', 'status'];
        const firstAvailable = availableGroups.find(g => !groupBy.includes(g));
        if (firstAvailable) {
            onGroupByChange([...groupBy, firstAvailable]);
        }
    };
    const handleRemoveGroupBy = (index: number) => {
        onGroupByChange(groupBy.filter((_, i) => i !== index));
    };
    const handleUpdateGroupBy = (index: number, value: TaskGroupKey) => {
        const newGroupBy = [...groupBy];
        newGroupBy[index] = value;
        onGroupByChange(newGroupBy);
    };

    const activeFilterCount = (filters.priorities?.length || 0) + (filters.dateRange && filters.dateRange !== 'all' ? 1 : 0);

    return (
        <div className="px-4 py-2 border-b border-gray-800 flex-shrink-0 flex items-center justify-between gap-4 flex-wrap bg-[#161B22]">
            {selectedTaskIds.size > 0 ? (
                <div className="flex items-center gap-4 w-full">
                    <span className="text-sm font-bold">{selectedTaskIds.size} selected</span>
                    <div className="h-6 border-l border-gray-700"></div>
                    <select
                        onChange={e => {
                            onBulkUpdate(Array.from(selectedTaskIds), {}, e.target.value);
                        }}
                        className="bg-[#0D1117] border border-gray-700/50 rounded-md pl-3 pr-8 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        value=""
                    >
                        <option value="" disabled>Change status...</option>
                        {columnOrder.map(colId => columns[colId] && <option key={colId} value={colId}>{columns[colId].title}</option>)}
                    </select>
                    <button onClick={() => onBulkArchive(Array.from(selectedTaskIds))} className="flex items-center gap-2 text-sm text-gray-300 hover:text-white"><Icon name="archive" className="w-4 h-4" /> Archive</button>
                </div>
            ) : (
                <>
                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Views */}
                        <DropdownMenu button={
                            <button className="flex items-center gap-2 bg-transparent border border-gray-700/50 px-3 py-1.5 rounded-md hover:bg-gray-800 text-sm">
                                <Icon name="filter" className="w-4 h-4"/>
                                <span>{activeView ? activeView.name : 'Unsaved View'}{isViewModified && '*'}</span>
                                <Icon name="dots-horizontal" className="w-4 h-4"/>
                            </button>
                        }>
                            <div className="p-2">
                                {savedViews.map(view => (
                                    <div key={view.id} className="group flex items-center justify-between p-2 rounded-md hover:bg-gray-700/50">
                                        <button onClick={() => onLoadView(view)} className="text-sm text-left flex-grow">{view.name}</button>
                                        <button onClick={() => onDeleteView(view.id)} className="opacity-0 group-hover:opacity-100 text-red-400"><Icon name="trash" className="w-4 h-4"/></button>
                                    </div>
                                ))}
                                {savedViews.length > 0 && <div className="border-t border-gray-600 my-1"></div>}
                                <button onClick={onSaveViewClick} className="w-full text-left p-2 text-sm rounded-md hover:bg-gray-700/50">{activeView ? 'Save changes' : 'Save as new view'}</button>
                            </div>
                        </DropdownMenu>

                        {/* Search */}
                        <div className="relative">
                            <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                            <input
                                type="search" placeholder="Search..." value={filters.searchTerm || ''}
                                onChange={(e) => onFiltersChange({ ...filters, searchTerm: e.target.value })}
                                className="bg-[#0D1117] border border-gray-700/50 rounded-md pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-48"
                            />
                        </div>

                        {/* Combined Filters */}
                        <DropdownMenu button={
                           <button className="flex items-center gap-2 bg-transparent border border-gray-700/50 px-3 py-1.5 rounded-md hover:bg-gray-800 text-sm">
                                <Icon name="filter" className="w-4 h-4"/>
                                <span>Filters</span>
                                {activeFilterCount > 0 && <span className="bg-blue-600 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">{activeFilterCount}</span>}
                           </button>
                        }>
                            <div className="p-4 space-y-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-400 mb-2">Priority</label>
                                    {priorities.map(p => (
                                        <label key={p} className="w-full flex items-center gap-3 py-1 rounded-md text-left text-sm transition-colors cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={filters.priorities?.includes(p)}
                                                onChange={() => {
                                                    const current = filters.priorities || [];
                                                    const newPriorities = current.includes(p) ? current.filter(pr => pr !== p) : [...current, p];
                                                    onFiltersChange({...filters, priorities: newPriorities});
                                                }}
                                                className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="capitalize">{p}</span>
                                        </label>
                                    ))}
                                </div>
                                 <div className="border-t border-gray-700/50"></div>
                                <div>
                                    <label htmlFor="date-filter-dropdown" className="block text-xs font-medium text-gray-400 mb-2">Due Date</label>
                                    <select
                                        id="date-filter-dropdown"
                                        value={filters.dateRange || 'all'}
                                        onChange={e => onFiltersChange({...filters, dateRange: e.target.value as DateRangeFilter})}
                                        className="w-full bg-[#0D1117] border border-gray-700/50 rounded-md pl-3 pr-8 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                                    >
                                        <option value="all">Any time</option>
                                        <option value="overdue">Overdue</option>
                                        <option value="this_week">This week</option>
                                        <option value="no_date">No due date</option>
                                    </select>
                                </div>
                            </div>
                        </DropdownMenu>

                    </div>

                    <div className="flex items-center gap-2">
                        {/* Group By */}
                        <div className="flex items-center gap-1">
                            {groupBy.map((level, index) => (
                                <div key={index} className="flex items-center gap-1 bg-gray-800/50 border border-gray-700 rounded-md">
                                    <select
                                        value={level}
                                        onChange={e => handleUpdateGroupBy(index, e.target.value as TaskGroupKey)}
                                        className="bg-transparent pl-2 pr-6 py-1 text-xs focus:outline-none appearance-none"
                                    >
                                        <option value="project">Project</option>
                                        <option value="assignee">Assignee</option>
                                        <option value="priority">Priority</option>
                                        <option value="status">Status</option>
                                    </select>
                                    <button onClick={() => handleRemoveGroupBy(index)} className="pr-1 text-gray-500 hover:text-white">
                                      <Icon name="x" className="w-3 h-3"/>
                                    </button>
                                </div>
                            ))}
                            {groupBy.length < 2 && <button onClick={handleAddGroupBy} className="text-xs text-gray-400 hover:text-white">+ Group</button>}
                        </div>

                        {/* Columns */}
                        <DropdownMenu button={
                            <button title="Show/Hide Columns" className="flex items-center gap-2 bg-transparent border border-gray-700/50 p-2 rounded-md hover:bg-gray-800 text-sm">
                                <Icon name="layout-grid" className="w-4 h-4" />
                            </button>
                        }>
                            <div className="p-2">
                                {allColumns.map(col => (
                                    <label key={col.key} className="w-full flex items-center gap-3 p-2 rounded-md text-left text-sm transition-colors cursor-pointer hover:bg-gray-700/50">
                                        <input
                                            type="checkbox"
                                            checked={visibleColumns.has(col.key)}
                                            onChange={() => onColumnVisibilityChange(col.key)}
                                            className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span>{col.label}</span>
                                    </label>
                                ))}
                            </div>
                        </DropdownMenu>

                        {/* Density */}
                        <div className="flex items-center border border-gray-700/50 rounded-md">
                            <button title="Comfortable View" onClick={() => onDensityChange('comfortable')} className={`px-2 py-1 text-xs rounded-l-md ${density === 'comfortable' ? 'bg-blue-600 text-white' : 'hover:bg-gray-800'}`}>Comfortable</button>
                            <button title="Compact View" onClick={() => onDensityChange('compact')} className={`px-2 py-1 text-xs rounded-r-md ${density === 'compact' ? 'bg-blue-600 text-white' : 'hover:bg-gray-800'}`}>Compact</button>
                        </div>
                        
                        {/* Import/Export */}
                        <button onClick={onImport} title="Import CSV" className="flex items-center gap-2 bg-transparent border border-gray-700/50 p-2 rounded-md hover:bg-gray-800 text-sm">
                            <Icon name="upload" className="w-4 h-4" />
                        </button>
                        <button onClick={onExport} title="Export to CSV" className="flex items-center gap-2 bg-transparent border border-gray-700/50 p-2 rounded-md hover:bg-gray-800 text-sm">
                            <Icon name="archive" className="w-4 h-4" />
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};