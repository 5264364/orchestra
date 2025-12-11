
import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Task, Column, Milestone } from '../types.ts';
import { Icon } from './Icons.tsx';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface ProjectGanttChartProps {
  tasks: Task[];
  taskToColumnMap: Map<string, Column>;
  milestones?: Milestone[];
  onUpdateTask: (taskId: string, updates: Partial<Task>) => void;
}

const COLUMN_COLORS: { [key: string]: string } = {
  'To Do': 'bg-blue-600',
  'In Progress': 'bg-yellow-500',
  'In Review': 'bg-purple-500',
  'Done': 'bg-green-500',
  'default': 'bg-gray-600'
};

interface EditPopupState {
    taskId: string;
    taskTitle: string;
    startDate: string;
    dueDate: string;
    x: number;
    y: number;
}

export const ProjectGanttChart: React.FC<ProjectGanttChartProps> = ({ tasks, taskToColumnMap, milestones = [], onUpdateTask }) => {
  const [dragState, setDragState] = useState<{ taskId: string, startX: number, initialLeft: number, originalStart: Date, originalEnd: Date } | null>(null);
  const [taskOverrides, setTaskOverrides] = useState<{ [id: string]: { left: number } }>({});
  const [editPopup, setEditPopup] = useState<EditPopupState | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  
  // Ref to track if movement happened to distinguish click from drag
  const hasMovedRef = useRef(false);

  const { dates, processedTasks, processedMilestones, gridWidth, dayWidth, minDate } = useMemo(() => {
    if (tasks.length === 0 && milestones.length === 0) return { dates: [], processedTasks: [], processedMilestones: [], gridWidth: 0, dayWidth: 40, minDate: new Date() };

    // 1. Determine Date Range
    let minD = new Date();
    let maxD = new Date();
    
    // Initialize with first task/milestone or today
    const allDates: number[] = [];
    tasks.forEach(t => {
        allDates.push(new Date(t.createdAt).getTime());
        if(t.dueDate) allDates.push(new Date(t.dueDate).getTime());
    });
    milestones.forEach(m => {
        allDates.push(new Date(m.dueDate).getTime());
    });
    
    if (allDates.length > 0) {
        minD = new Date(Math.min(...allDates));
        maxD = new Date(Math.max(...allDates));
    }

    // Add buffer days
    minD.setDate(minD.getDate() - 2);
    maxD.setDate(maxD.getDate() + 10); // More buffer at end

    // 2. Generate Date Headers
    const dateArray: Date[] = [];
    const currentDate = new Date(minD);
    while (currentDate <= maxD) {
        dateArray.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
    }

    const dWidth = 40; // Pixels per day
    const gWidth = dateArray.length * dWidth;

    // 3. Process Tasks for Positioning
    const processed = tasks.map(task => {
        const start = new Date(task.createdAt);
        let end = task.dueDate ? new Date(task.dueDate) : new Date(start);
        
        // Ensure end is after start
        if (end < start) end = start;

        // Calculate offset days from minDate
        const startOffsetDays = (start.getTime() - minD.getTime()) / (1000 * 60 * 60 * 24);
        let durationDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
        
        // Minimum width of 1 day visually
        if (durationDays < 1) durationDays = 1;

        const left = startOffsetDays * dWidth;
        const width = durationDays * dWidth;
        
        const columnTitle = taskToColumnMap.get(task.id)?.title || 'default';
        const colorClass = COLUMN_COLORS[columnTitle] || COLUMN_COLORS['default'];

        return {
            ...task,
            left,
            width,
            colorClass,
            displayStart: start.toLocaleDateString(undefined, { month: 'short', day: 'numeric'}),
            displayEnd: end.toLocaleDateString(undefined, { month: 'short', day: 'numeric'}),
            rawStart: start,
            rawEnd: end
        };
    }).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    // 4. Process Milestones
    const procMilestones = milestones.map(ms => {
        const date = new Date(ms.dueDate);
        const offsetDays = (date.getTime() - minD.getTime()) / (1000 * 60 * 60 * 24);
        const left = offsetDays * dWidth;
        return {
            ...ms,
            left,
            displayDate: date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
        };
    }).sort((a,b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    return { dates: dateArray, processedTasks: processed, processedMilestones: procMilestones, gridWidth: gWidth, dayWidth: dWidth, minDate: minD };
  }, [tasks, taskToColumnMap, milestones]);

  // Handle Drag Start
  const handleMouseDown = (e: React.MouseEvent, task: any) => {
      e.stopPropagation();
      setDragState({
          taskId: task.id,
          startX: e.clientX,
          initialLeft: task.left,
          originalStart: task.rawStart,
          originalEnd: task.rawEnd
      });
      hasMovedRef.current = false;
  };

  // Handle Global Mouse Move/Up
  useEffect(() => {
      const handleMouseMove = (e: MouseEvent) => {
          if (!dragState) return;
          
          const diff = e.clientX - dragState.startX;
          // Threshold to detect movement vs click
          if (Math.abs(diff) > 5) {
              hasMovedRef.current = true;
          }

          setTaskOverrides(prev => ({
              ...prev,
              [dragState.taskId]: { left: dragState.initialLeft + diff }
          }));
      };

      const handleMouseUp = (e: MouseEvent) => {
          if (!dragState) return;

          if (!hasMovedRef.current) {
              // It was a click, not a drag
              const task = tasks.find(t => t.id === dragState.taskId);
              if (task) {
                  const rect = (e.target as HTMLElement).getBoundingClientRect();
                  setEditPopup({
                      taskId: task.id,
                      taskTitle: task.title,
                      startDate: task.createdAt.split('T')[0],
                      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
                      x: rect.left,
                      y: rect.bottom + 10 // Position below the bar
                  });
              }
          } else {
              // It was a drag, calculate new dates
              const diff = e.clientX - dragState.startX;
              const daysDiff = Math.round(diff / dayWidth);
              
              if (daysDiff !== 0) {
                  const newStart = new Date(dragState.originalStart);
                  newStart.setDate(newStart.getDate() + daysDiff);
                  
                  const newEnd = new Date(dragState.originalEnd);
                  newEnd.setDate(newEnd.getDate() + daysDiff);

                  onUpdateTask(dragState.taskId, {
                      // Using createdAt as Start Date for visual consistency
                      createdAt: newStart.toISOString(),
                      dueDate: newEnd.toISOString()
                  });
              }
          }

          setDragState(null);
          setTaskOverrides({});
          hasMovedRef.current = false;
      };

      if (dragState) {
          window.addEventListener('mousemove', handleMouseMove);
          window.addEventListener('mouseup', handleMouseUp);
      }

      return () => {
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);
      };
  }, [dragState, dayWidth, onUpdateTask, tasks]);

  const handleSavePopup = () => {
      if (!editPopup) return;
      onUpdateTask(editPopup.taskId, {
          createdAt: new Date(editPopup.startDate).toISOString(),
          dueDate: editPopup.dueDate ? new Date(editPopup.dueDate).toISOString() : null
      });
      setEditPopup(null);
  };

  const handleExportTimeline = () => {
      const headers = ['Task ID', 'Task Name', 'Start Date', 'End Date', 'Duration (Days)', 'Status', 'Priority', 'Is Milestone'];
      
      const taskRows = processedTasks.map(t => {
          const duration = Math.max(1, Math.ceil((new Date(t.rawEnd).getTime() - new Date(t.rawStart).getTime()) / (1000 * 60 * 60 * 24)));
          const status = taskToColumnMap.get(t.id)?.title || 'Unknown';
          
          return [
              t.id,
              `"${t.title.replace(/"/g, '""')}"`,
              t.rawStart.toISOString().split('T')[0],
              t.rawEnd.toISOString().split('T')[0],
              duration,
              status,
              t.priority,
              'No'
          ].join(',');
      });

      const milestoneRows = processedMilestones.map(m => {
          const date = new Date(m.dueDate).toISOString().split('T')[0];
          return [
              m.id,
              `"${m.title.replace(/"/g, '""')}"`,
              date,
              date,
              0,
              m.completed ? 'Completed' : 'Pending',
              'High',
              'Yes'
          ].join(',');
      });

      const csvContent = [headers.join(','), ...taskRows, ...milestoneRows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `project_timeline_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleExportPDF = async () => {
      if (!containerRef.current) return;
      setIsExporting(true);

      try {
          // Temporary style changes to ensure the full chart is captured if possible
          // Note: Capturing large scrollable areas perfectly with html2canvas can be tricky.
          // This captures the visible state or the full container depending on html2canvas behavior with overflow.
          // Often setting windowWidth/windowHeight helps.
          
          const canvas = await html2canvas(containerRef.current, {
              scale: 2,
              useCORS: true,
              logging: false,
              backgroundColor: '#161B22'
          });

          const imgData = canvas.toDataURL('image/png');
          
          // Use landscape orientation for Gantt charts
          const pdf = new jsPDF({
              orientation: 'landscape',
              unit: 'px',
              format: [canvas.width, canvas.height] // Create a page exactly the size of the image
          });

          pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
          pdf.save(`gantt_chart_${new Date().toISOString().split('T')[0]}.pdf`);
      } catch (error) {
          console.error("PDF Export failed:", error);
          alert("Failed to export PDF.");
      } finally {
          setIsExporting(false);
      }
  };

  if (tasks.length === 0 && milestones.length === 0) {
      return <div className="p-8 text-center text-gray-500">No tasks or milestones to display in timeline.</div>;
  }

  return (
    <div className="bg-[#161B22] border border-gray-800 rounded-lg overflow-hidden flex flex-col h-[600px] relative" ref={containerRef}>
        <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-[#0D1117]">
            <div className="flex items-center gap-4">
                <h3 className="text-lg font-bold">Timeline (Gantt)</h3>
                <div className="flex gap-2">
                    <button onClick={handleExportTimeline} className="text-xs flex items-center gap-1 bg-gray-800 hover:bg-gray-700 text-gray-300 px-2 py-1 rounded-md border border-gray-700 transition-colors">
                        <Icon name="download" className="w-3 h-3" />
                        Export CSV
                    </button>
                    <button onClick={handleExportPDF} disabled={isExporting} className="text-xs flex items-center gap-1 bg-gray-800 hover:bg-gray-700 text-gray-300 px-2 py-1 rounded-md border border-gray-700 transition-colors disabled:opacity-50">
                        <Icon name="file-text" className="w-3 h-3" />
                        {isExporting ? 'Exporting...' : 'Export PDF'}
                    </button>
                </div>
            </div>
            <div className="flex gap-4 text-xs">
                {Object.entries(COLUMN_COLORS).map(([status, color]) => (
                    status !== 'default' && (
                        <div key={status} className="flex items-center gap-1">
                            <div className={`w-3 h-3 rounded-full ${color}`}></div>
                            <span className="text-gray-400">{status}</span>
                        </div>
                    )
                ))}
            </div>
        </div>
        
        <div className="flex-grow overflow-auto relative custom-scrollbar select-none" ref={scrollContainerRef}>
            <div style={{ width: `${Math.max(gridWidth, 800)}px` }} className="relative min-h-full">
                {/* Header Row */}
                <div className="flex border-b border-gray-700/50 sticky top-0 bg-[#161B22] z-10 h-10">
                    <div className="w-48 flex-shrink-0 border-r border-gray-700/50 p-2 text-xs font-semibold text-gray-400 bg-[#161B22] sticky left-0 z-20 shadow-md">
                        Item Name
                    </div>
                    <div className="flex flex-grow">
                        {dates.map((date, i) => (
                            <div key={i} className="flex-shrink-0 w-[40px] border-r border-gray-800 text-[10px] text-gray-500 flex items-center justify-center bg-[#161B22]">
                                {date.getDate()}
                                <br/>
                                {date.toLocaleDateString(undefined, { month: 'short' })}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Grid Body */}
                <div className="relative">
                    {/* Vertical Grid Lines Background */}
                    <div className="absolute inset-0 flex pl-48 pointer-events-none">
                        {dates.map((_, i) => (
                            <div key={i} className="flex-shrink-0 w-[40px] border-r border-gray-800/30 h-full"></div>
                        ))}
                    </div>

                    {/* Milestones Row */}
                    {processedMilestones.length > 0 && (
                        <div className="flex border-b border-gray-700/50 bg-[#161B22]/50 h-10 items-center">
                            <div className="w-48 flex-shrink-0 border-r border-gray-700/50 px-2 py-1 text-xs font-bold text-yellow-400 bg-[#161B22] sticky left-0 z-10 truncate flex items-center h-full shadow-md">
                                Milestones
                            </div>
                            <div className="flex-grow relative h-full">
                                {processedMilestones.map(ms => (
                                    <div 
                                        key={ms.id}
                                        className="absolute top-2 w-6 h-6 flex items-center justify-center cursor-pointer group"
                                        style={{ left: `${ms.left + 7}px` }} 
                                        title={`${ms.title}: ${ms.displayDate}`}
                                    >
                                        <div className={`w-3 h-3 rotate-45 border-2 ${ms.completed ? 'bg-yellow-400 border-yellow-200' : 'bg-[#161B22] border-yellow-400'}`}></div>
                                        <div className="absolute top-[-25px] left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-30 pointer-events-none">
                                            {ms.title}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Tasks */}
                    {processedTasks.map(task => {
                        const override = taskOverrides[task.id];
                        const displayLeft = override ? override.left : task.left;
                        const isBeingDragged = !!override;

                        return (
                            <div key={task.id} className="flex border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors group h-10 items-center">
                                {/* Sticky Left Column */}
                                <div className="w-48 flex-shrink-0 border-r border-gray-700/50 px-2 py-1 text-xs text-gray-300 bg-[#161B22] sticky left-0 z-10 truncate flex items-center h-full shadow-md">
                                    {task.title}
                                </div>
                                
                                {/* Bar Area */}
                                <div className="flex-grow relative h-full">
                                    <div 
                                        className={`absolute top-2 h-6 rounded-md shadow-sm ${task.colorClass} border border-white/10 transition-all cursor-grab active:cursor-grabbing ${isBeingDragged ? 'brightness-125 z-20 shadow-lg' : 'group-hover:brightness-110'}`}
                                        style={{ 
                                            left: `${displayLeft}px`, 
                                            width: `${task.width}px`,
                                            transition: isBeingDragged ? 'none' : 'left 0.3s ease, width 0.3s ease'
                                        }}
                                        title={`${task.title}: ${task.displayStart} - ${task.displayEnd}\nDrag to reschedule, Click to edit.`}
                                        onMouseDown={(e) => handleMouseDown(e, task)}
                                    >
                                        {task.width > 60 && (
                                            <div className="px-2 text-[10px] text-white font-medium truncate leading-6 drop-shadow-md pointer-events-none">
                                                {task.title}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>

        {/* Edit Date Popup */}
        {editPopup && (
            <>
                <div className="fixed inset-0 z-40" onClick={() => setEditPopup(null)}></div>
                <div 
                    className="absolute z-50 bg-[#1F2937] border border-gray-600 rounded-lg shadow-2xl p-4 w-64"
                    style={{ top: Math.min(editPopup.y, 400), left: Math.min(editPopup.x, 600) }} // Simple boundary check
                >
                    <div className="flex justify-between items-start mb-3">
                        <h4 className="text-sm font-bold text-white truncate w-48" title={editPopup.taskTitle}>{editPopup.taskTitle}</h4>
                        <button onClick={() => setEditPopup(null)} className="text-gray-400 hover:text-white"><Icon name="x" className="w-4 h-4"/></button>
                    </div>
                    <div className="space-y-3">
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Start Date</label>
                            <input 
                                type="date" 
                                value={editPopup.startDate}
                                onChange={e => setEditPopup({...editPopup, startDate: e.target.value})}
                                className="w-full bg-[#0D1117] border border-gray-600 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-500"
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Due Date</label>
                            <input 
                                type="date" 
                                value={editPopup.dueDate}
                                onChange={e => setEditPopup({...editPopup, dueDate: e.target.value})}
                                className="w-full bg-[#0D1117] border border-gray-600 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-500"
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button onClick={() => setEditPopup(null)} className="text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-gray-300">Cancel</button>
                            <button onClick={handleSavePopup} className="text-xs px-3 py-1.5 bg-blue-600 hover:bg-blue-500 rounded text-white font-medium">Save</button>
                        </div>
                    </div>
                </div>
            </>
        )}
    </div>
  );
};
