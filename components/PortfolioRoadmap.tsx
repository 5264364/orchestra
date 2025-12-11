
import React, { useMemo } from 'react';
import { Project, ProjectStatus } from '../types.ts';

interface PortfolioRoadmapProps {
  projects: Project[];
  onProjectClick: (projectId: string) => void;
}

const STATUS_COLORS: { [key in ProjectStatus | 'default']: string } = {
  'on-track': 'bg-green-500',
  'at-risk': 'bg-yellow-500',
  'off-track': 'bg-red-500',
  'on-hold': 'bg-gray-500',
  'completed': 'bg-blue-500',
  'default': 'bg-gray-600',
};

export const PortfolioRoadmap: React.FC<PortfolioRoadmapProps> = ({ projects, onProjectClick }) => {
  const { dates, processedProjects, gridWidth, dayWidth, minDate } = useMemo(() => {
    if (projects.length === 0) return { dates: [], processedProjects: [], gridWidth: 0, dayWidth: 40, minDate: new Date() };

    let minD = new Date();
    let maxD = new Date();
    
    // Find min and max dates across all projects and milestones
    const allDates: number[] = [];
    projects.forEach(p => {
        if (p.startDate) allDates.push(new Date(p.startDate).getTime());
        // Fallback to createdAt if no startDate, but ideally we use startDate for projects
        else if ((p as any).createdAt) allDates.push(new Date((p as any).createdAt).getTime());
        
        if (p.endDate) allDates.push(new Date(p.endDate).getTime());
        
        if (p.milestones) {
            p.milestones.forEach(m => allDates.push(new Date(m.dueDate).getTime()));
        }
    });

    if (allDates.length > 0) {
        minD = new Date(Math.min(...allDates));
        maxD = new Date(Math.max(...allDates));
    } else {
        // Default range if no dates found
        minD.setDate(minD.getDate() - 7);
        maxD.setDate(maxD.getDate() + 30);
    }

    // Add buffer
    minD.setDate(minD.getDate() - 7);
    maxD.setDate(maxD.getDate() + 14);

    // Generate date headers
    const dateArray: Date[] = [];
    const currentDate = new Date(minD);
    while (currentDate <= maxD) {
        dateArray.push(new Date(currentDate));
        currentDate.setDate(currentDate.getDate() + 1);
    }

    const dWidth = 30; // Compact width for portfolio view
    const gWidth = dateArray.length * dWidth;

    // Process Projects
    const processed = projects.map(project => {
        // Determine Start Date
        let start = project.startDate ? new Date(project.startDate) : new Date(); // Fallback
        if (!project.startDate && (project as any).createdAt) start = new Date((project as any).createdAt);

        // Determine End Date
        let end = project.endDate ? new Date(project.endDate) : new Date(start.getTime() + 1000 * 60 * 60 * 24 * 14); // Default 2 weeks if no end

        if (end < start) end = start;

        const startOffsetDays = (start.getTime() - minD.getTime()) / (1000 * 60 * 60 * 24);
        let durationDays = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
        if (durationDays < 1) durationDays = 1;

        const left = startOffsetDays * dWidth;
        const width = durationDays * dWidth;

        // Determine Status Color
        // Prefer computed status if available in _stats (enriched object passed from parent), otherwise use direct status
        const computedStatus = (project as any)._stats?.smartStatus;
        const activeStatus = (project.status === 'completed' || project.status === 'on-hold') 
            ? project.status 
            : (computedStatus || project.status);
            
        const colorClass = STATUS_COLORS[activeStatus] || STATUS_COLORS['default'];

        // Process Milestones relative to this timeline
        const projectMilestones = (project.milestones || []).map(ms => {
            const msDate = new Date(ms.dueDate);
            const msOffsetDays = (msDate.getTime() - minD.getTime()) / (1000 * 60 * 60 * 24);
            const msLeft = msOffsetDays * dWidth;
            return { ...ms, left: msLeft };
        });

        return {
            ...project,
            left,
            width,
            colorClass,
            processedMilestones: projectMilestones,
            displayStart: start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            displayEnd: end.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        };
    }).sort((a, b) => a.left - b.left); // Sort by start date

    return { dates: dateArray, processedProjects: processed, gridWidth: gWidth, dayWidth: dWidth, minDate: minD };
  }, [projects]);

  return (
    <div className="bg-[#161B22] border border-gray-800 rounded-lg overflow-hidden flex flex-col h-full relative">
        {/* Header (Dates) */}
        <div className="flex border-b border-gray-700/50 bg-[#0D1117] sticky top-0 z-20">
            <div className="w-64 flex-shrink-0 border-r border-gray-700/50 p-3 text-xs font-bold text-gray-400 bg-[#0D1117] sticky left-0 z-30 shadow-md">
                Project Name
            </div>
            <div className="flex overflow-hidden" style={{ width: `calc(100% - 16rem)` }}>
                <div className="flex" style={{ transform: 'translateX(0)' }}> {/* Container for sync scrolling if needed later */}
                    {dates.map((date, i) => {
                        const isMonthStart = date.getDate() === 1;
                        return (
                            <div key={i} className={`flex-shrink-0 border-r border-gray-800 text-[10px] text-gray-500 flex flex-col items-center justify-center bg-[#0D1117] ${isMonthStart ? 'border-l-2 border-l-gray-600' : ''}`} style={{ width: dayWidth }}>
                                {isMonthStart && <span className="font-bold text-gray-300 absolute top-0 mt-0.5">{date.toLocaleDateString(undefined, { month: 'short' })}</span>}
                                <span className="mt-4">{date.getDate()}</span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>

        {/* Body */}
        <div className="flex-grow overflow-auto custom-scrollbar">
            <div style={{ width: Math.max(gridWidth + 256, 1000) }} className="relative">
                {/* Background Grid */}
                <div className="absolute top-0 left-64 bottom-0 right-0 flex pointer-events-none">
                    {dates.map((_, i) => (
                        <div key={i} className="flex-shrink-0 border-r border-gray-800/30 h-full" style={{ width: dayWidth }}></div>
                    ))}
                </div>

                {/* Projects */}
                {processedProjects.map(project => (
                    <div key={project.id} className="flex border-b border-gray-800/50 hover:bg-gray-800/20 transition-colors h-12 items-center group relative">
                        {/* Name Column */}
                        <div 
                            className="w-64 flex-shrink-0 border-r border-gray-700/50 px-4 py-2 text-sm font-medium text-gray-200 bg-[#161B22] sticky left-0 z-10 truncate cursor-pointer hover:text-blue-400 transition-colors shadow-md h-full flex items-center"
                            onClick={() => onProjectClick(project.id)}
                        >
                            {project.name}
                        </div>

                        {/* Bar Area */}
                        <div className="relative flex-grow h-full">
                            <div 
                                className={`absolute top-3 h-6 rounded-md shadow-sm ${project.colorClass} border border-white/10 cursor-pointer hover:brightness-110 transition-all`}
                                style={{ 
                                    left: `${project.left}px`, 
                                    width: `${project.width}px` 
                                }}
                                onClick={() => onProjectClick(project.id)}
                                title={`${project.name}: ${project.displayStart} - ${project.displayEnd}`}
                            >
                                {/* Label inside bar if wide enough */}
                                {project.width > 100 && (
                                    <div className="px-2 text-[10px] text-white font-medium truncate leading-6 drop-shadow-md">
                                        {project.displayEnd}
                                    </div>
                                )}
                            </div>

                            {/* Milestones */}
                            {project.processedMilestones.map(ms => (
                                <div 
                                    key={ms.id}
                                    className="absolute top-3 w-6 h-6 flex items-center justify-center z-10 pointer-events-none"
                                    style={{ left: `${ms.left - 12}px` }} // Centered on the date
                                >
                                    <div 
                                        className={`w-3 h-3 rotate-45 border-2 shadow-sm ${ms.completed ? 'bg-yellow-400 border-yellow-200' : 'bg-[#161B22] border-yellow-400'}`}
                                        title={`${ms.title} (${new Date(ms.dueDate).toLocaleDateString()})`}
                                    ></div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
  );
};
