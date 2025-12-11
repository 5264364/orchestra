import React, { useState, useRef, useEffect } from 'react';
// Fix: Renamed imported `BoardFilters` type to `BoardFiltersType` to resolve name collision with the component.
import { BoardFilters as BoardFiltersType, Assignee, Priority } from '../types.ts';
import { Icon } from './Icons.tsx';

interface BoardFiltersProps {
  filters: BoardFiltersType;
  onFilterChange: (newFilters: BoardFiltersType) => void;
  allAssignees: Assignee[];
}

const priorities: Priority[] = ['low', 'medium', 'high', 'urgent'];
const priorityClasses = {
  low: 'bg-blue-900/50 text-blue-300 border-blue-700/50',
  medium: 'bg-yellow-900/50 text-yellow-300 border-yellow-700/50',
  high: 'bg-orange-900/50 text-orange-300 border-orange-700/50',
  urgent: 'bg-red-900/50 text-red-300 border-red-700/50',
};

export const BoardFilters: React.FC<BoardFiltersProps> = ({ filters, onFilterChange, allAssignees }) => {
  const [isAssigneeMenuOpen, setIsAssigneeMenuOpen] = useState(false);
  const assigneeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (assigneeMenuRef.current && !assigneeMenuRef.current.contains(event.target as Node)) {
        setIsAssigneeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filters, searchTerm: e.target.value });
  };
  
  const handleAssigneeToggle = (assigneeId: string) => {
    const currentAssignees = filters.assigneeIds || [];
    const newAssignees = currentAssignees.includes(assigneeId)
      ? currentAssignees.filter(id => id !== assigneeId)
      : [...currentAssignees, assigneeId];
    onFilterChange({ ...filters, assigneeIds: newAssignees });
  };

  const handlePriorityChange = (priority: Priority) => {
    onFilterChange({ ...filters, priority: filters.priority === priority ? undefined : priority });
  };
  
  const clearFilters = () => {
    onFilterChange({ columnIds: filters.columnIds }); // Keep column filter if it exists
  };

  const hasActiveFilters = filters.searchTerm || (filters.assigneeIds && filters.assigneeIds.length > 0) || filters.priority;

  return (
    <div className="p-2 border-b border-gray-800 flex-shrink-0 flex items-center justify-between gap-2 bg-[#0D1117]">
      <div className="flex items-center gap-2">
        {/* Search Input */}
        <div className="relative">
          <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="search"
            placeholder="Search tasks..."
            value={filters.searchTerm || ''}
            onChange={handleSearchChange}
            className="bg-[#161B22] border border-gray-700/50 rounded-md pl-9 pr-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none w-56"
          />
        </div>
        
        {/* Assignee Filter */}
        <div className="relative" ref={assigneeMenuRef}>
          <button onClick={() => setIsAssigneeMenuOpen(prev => !prev)} className="flex items-center gap-2 bg-[#161B22] border border-gray-700/50 px-3 py-1.5 rounded-md hover:bg-gray-800 text-sm">
            Assignees
            {(filters.assigneeIds?.length || 0) > 0 && <span className="bg-blue-600 text-white text-xs rounded-full px-2">{filters.assigneeIds?.length}</span>}
          </button>
          {isAssigneeMenuOpen && (
            <div className="absolute top-full left-0 mt-2 w-64 bg-[#1F2937] border border-gray-700 rounded-lg shadow-2xl z-20 p-2">
              <div className="max-h-60 overflow-y-auto">
                {allAssignees.map(a => (
                  <label key={a.id} className="w-full flex items-center gap-3 p-2 rounded-md text-left text-sm transition-colors cursor-pointer hover:bg-gray-700/50">
                    <input
                      type="checkbox"
                      onChange={() => handleAssigneeToggle(a.id)}
                      checked={filters.assigneeIds?.includes(a.id) || false}
                      className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-blue-600 focus:ring-blue-500"
                    />
                    <img src={a.avatar} alt={a.name} className="w-6 h-6 rounded-full" />
                    <span>{a.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Priority Filter */}
        <div className="flex items-center gap-1">
          {priorities.map(p => (
            <button
              key={p}
              onClick={() => handlePriorityChange(p)}
              title={`Filter by ${p} priority`}
              className={`capitalize text-xs font-semibold px-2 py-0.5 rounded-full border flex items-center gap-1 transition-all duration-200 ${
                filters.priority === p ? `ring-2 ring-offset-2 ring-offset-[#0D1117] ${priorityClasses[p].replace('bg-', 'ring-')}` : 'opacity-60 hover:opacity-100'
              } ${priorityClasses[p]}`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {hasActiveFilters && (
        <button onClick={clearFilters} className="text-sm text-blue-400 hover:underline px-3">Clear</button>
      )}
    </div>
  );
};