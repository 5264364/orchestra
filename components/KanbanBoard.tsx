import React, { useState, useEffect, useMemo } from 'react';
import { Column as ColumnType, Task, Assignee, BoardFilters } from '../types.ts';
import { Column } from './Column.tsx';
import { Icon } from './Icons.tsx';
import { BoardFilters as BoardFiltersComponent } from './BoardFilters.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';


interface KanbanBoardProps {
  columns: { [key: string]: ColumnType };
  tasks: { [key: string]: Task };
  assignees: { [key: string]: Assignee };
  columnOrder: string[];
  initialFilters?: BoardFilters | null;
  onBoardLoad: () => void;
  onDragEnd: (result: any) => void;
  onOpenAddTaskModal: (columnId: string) => void;
  onOpenTaskDetailModal: (task: Task) => void;
  onReorderColumn: (newOrder: string[]) => void;
  onDeleteColumn: (columnId: string) => void;
  onRenameColumn: (columnId: string) => void;
  onSetWipLimit: (columnId: string) => void;
  onArchiveTask: (taskId: string) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  columns,
  tasks,
  assignees,
  columnOrder,
  initialFilters,
  onBoardLoad,
  onDragEnd,
  onOpenAddTaskModal,
  onOpenTaskDetailModal,
  onReorderColumn,
  onDeleteColumn,
  onRenameColumn,
  onSetWipLimit,
  onArchiveTask,
}) => {
  const [filters, setFilters] = useState<BoardFilters>({});
  const [draggedColumnId, setDraggedColumnId] = useState<string | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    if (initialFilters) {
      setFilters(initialFilters);
      onBoardLoad(); // Clear the initial filter in App state after applying it
    }
  }, [initialFilters, onBoardLoad]);

  const activelyBlockedTaskIds = useMemo(() => {
    // Fix: Cast the result of Object.values to ensure correct type inference for `doneColumn`.
    const doneColumn = (Object.values(columns) as ColumnType[]).find(c => c.title === 'Done');
    const doneTaskIds = new Set(doneColumn ? doneColumn.taskIds : []);
    
    const blockedIds = new Set<string>();

    // Fix: Cast the result of Object.values to ensure correct type inference for `task`.
    (Object.values(tasks) as Task[]).forEach(task => {
        if (task.blockedBy && task.blockedBy.length > 0) {
            const isBlocked = task.blockedBy.some(blockingId => !doneTaskIds.has(blockingId));
            if (isBlocked) {
                blockedIds.add(task.id);
            }
        }
    });
    return blockedIds;
  }, [tasks, columns]);

  const clearFilters = () => {
    setFilters({});
  };

  const handleColumnDragStart = (e: React.DragEvent<HTMLDivElement>, columnId: string) => {
    e.dataTransfer.setData('application/orkestra-column-id', columnId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedColumnId(columnId);
  };
  
  const onDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleColumnDrop = (e: React.DragEvent<HTMLDivElement>, targetColumnId: string) => {
    e.preventDefault();
    const sourceColumnId = e.dataTransfer.getData('application/orkestra-column-id');
    setDraggedColumnId(null);
    
    if (!sourceColumnId || sourceColumnId === targetColumnId) {
        return;
    }
    
    const newColumnOrder = [...columnOrder];
    const sourceIndex = newColumnOrder.indexOf(sourceColumnId);
    const targetIndex = newColumnOrder.indexOf(targetColumnId);

    const [removed] = newColumnOrder.splice(sourceIndex, 1);
    newColumnOrder.splice(targetIndex, 0, removed);

    onReorderColumn(newColumnOrder);
  };
  
  const onTaskDragStart = (e: React.DragEvent<HTMLDivElement>, taskId: string, columnId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('application/orkestra-task-id', taskId);
    e.dataTransfer.setData('application/orkestra-source-column-id', columnId);
  };

  const handleTaskDragOver = (e: React.DragEvent<HTMLDivElement>, columnId: string) => {
    onDragOver(e);
    if (dragOverColumnId !== columnId) {
      setDragOverColumnId(columnId);
    }
  };

  const handleTaskDragLeave = () => {
    setDragOverColumnId(null);
  };

  const handleTaskDrop = (e: React.DragEvent<HTMLDivElement>, columnId: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('application/orkestra-task-id');
    const sourceColumnId = e.dataTransfer.getData('application/orkestra-source-column-id');
    setDragOverColumnId(null);
    setDraggedTaskId(null);

    const destination = {
      droppableId: columnId,
      // Fix: Cast `el` to `Element` to allow access to `getBoundingClientRect`.
      index: Array.from(e.currentTarget.children).findIndex(el => {
        const rect = (el as Element).getBoundingClientRect();
        return e.clientY < rect.top + rect.height / 2;
      })
    };
    if (destination.index === -1) {
      destination.index = columns[columnId].taskIds.length;
    }

    onDragEnd({
        draggableId: taskId,
        source: { droppableId: sourceColumnId, index: columns[sourceColumnId].taskIds.indexOf(taskId) },
        destination,
    });
  };

  const isFilteredByColumnFromDashboard = filters.columnIds && filters.columnIds.length > 0;

  return (
    <div className="flex flex-col flex-grow h-full">
      <BoardFiltersComponent 
        filters={filters}
        onFilterChange={setFilters}
        allAssignees={Object.values(assignees)}
      />
      
      {isFilteredByColumnFromDashboard && (
        <div className="px-4 py-2 bg-[#161B22] border-b border-gray-800 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 text-sm text-yellow-300">
            <Icon name="filter" className="w-4 h-4" />
            <span>
              {t('kanban.filtered_msg')}
            </span>
          </div>
          <button onClick={clearFilters} className="text-sm text-blue-400 hover:underline">
            {t('kanban.clear_filter')}
          </button>
        </div>
      )}
      <div className="flex-grow p-4 overflow-x-auto">
        <div className="flex gap-4 h-full">
          {columnOrder.map(columnId => {
            const column = columns[columnId];
            if (!column) return null;
            if (isFilteredByColumnFromDashboard && !filters.columnIds?.includes(column.id)) {
                return null;
            }
            
            let columnTasks = column.taskIds
              .map(taskId => tasks[taskId])
              .filter(Boolean)
              .filter(task => {
                  const searchMatch = !filters.searchTerm ||
                    task.title.toLowerCase().includes(filters.searchTerm.toLowerCase()) ||
                    task.id.toLowerCase().includes(filters.searchTerm.toLowerCase());

                  const assigneeMatch = !filters.assigneeIds || filters.assigneeIds.length === 0 ||
                    task.assigneeIds.some(id => filters.assigneeIds!.includes(id));
                  
                  const priorityMatch = !filters.priority || task.priority === filters.priority;
                  
                  return searchMatch && assigneeMatch && priorityMatch;
              });
            
            return (
              <div
                key={column.id}
                draggable
                onDragStart={(e) => handleColumnDragStart(e, column.id)}
                onDragOver={onDragOver}
                onDrop={(e) => handleColumnDrop(e, column.id)}
                className={`transition-opacity ${draggedColumnId === column.id ? 'opacity-30' : 'opacity-100'}`}
              >
                <Column
                  column={column}
                  tasks={columnTasks}
                  assignees={assignees}
                  onDragStart={onTaskDragStart}
                  onDragOver={(e) => handleTaskDragOver(e, column.id)}
                  onDrop={(e) => handleTaskDrop(e, column.id)}
                  onDragLeave={handleTaskDragLeave}
                  isDraggedOver={dragOverColumnId === column.id}
                  onOpenAddTaskModal={onOpenAddTaskModal}
                  onOpenTaskDetailModal={onOpenTaskDetailModal}
                  onDelete={onDeleteColumn}
                  onRename={onRenameColumn}
                  onSetWipLimit={onSetWipLimit}
                  activelyBlockedTaskIds={activelyBlockedTaskIds}
                  onArchiveTask={onArchiveTask}
                />
              </div>
            );
          })}
          <div className="w-80 flex-shrink-0">
              <button onClick={() => window.dispatchEvent(new CustomEvent('open-new-column-modal'))} className="w-full h-12 bg-[#161B22]/50 border-2 border-dashed border-gray-700 rounded-lg flex items-center justify-center text-gray-400 hover:border-blue-500 hover:text-blue-400 transition-colors">
                  <Icon name="plus" className="w-5 h-5 mr-2" />
                  {t('kanban.add_column')}
              </button>
          </div>
        </div>
      </div>
    </div>
  );
};