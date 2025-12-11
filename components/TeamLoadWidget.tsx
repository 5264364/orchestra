import React, { useMemo } from 'react';
import { Task, Assignee, Complexity } from '../types.ts';
import { Icon } from './Icons.tsx';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface TeamLoadWidgetProps {
  tasks: Task[];
  assignees: { [key:string]: Assignee };
}

export const TeamLoadWidget: React.FC<TeamLoadWidgetProps> = ({ tasks, assignees }) => {
  const workloadData = useMemo(() => {
    const priorityWeights = { urgent: 4, high: 3, medium: 2, low: 1 };
    const complexityWeights: { [key in Complexity]: number } = { low: 1, medium: 1.5, high: 2 };
    const allAssignees = Object.values(assignees);

    return allAssignees.map((member: Assignee) => {
      const activeTasks = tasks.filter(task => task.assigneeIds.includes(member.id) && !task.archived);
      
      const workloadScore = activeTasks.reduce((score, task) => {
        const baseEffort = (task.storyPoints || 1) * (complexityWeights[task.complexity || 'low']);
        const timePressure = (task.estimatedHours || 0) * 0.25; // Hours have a smaller weight than abstract points
        const urgencyPressure = (priorityWeights[task.priority] || 1) * 0.5; // Halved priority impact
        const dependencyLoad = task.blocking?.length || 0; // Mental load for blocking others
        
        return score + baseEffort + timePressure + urgencyPressure + dependencyLoad;
      }, 0);

      return {
        name: member.name.split(' ')[0], // Use first name for brevity
        workload: Math.round(workloadScore), // Round to nearest integer for cleaner display
      };
    }).sort((a, b) => b.workload - a.workload);

  }, [tasks, assignees]);

  return (
    <div className="bg-[#161B22] border border-gray-800 rounded-lg p-5 h-full flex flex-col min-h-[300px]">
      <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
        <Icon name="team" className="w-5 h-5 text-green-400" />
        Team Load
      </h3>
      <div className="flex-grow">
        {workloadData.length > 0 ? (
           <ResponsiveContainer width="100%" height="100%">
            <BarChart data={workloadData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#9CA3AF" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                cursor={{ fill: '#374151', opacity: 0.5 }}
                contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #4B5563', borderRadius: '0.5rem' }}
                labelStyle={{ color: '#D1D5DB' }}
              />
              <Bar dataKey="workload" fill="#3B82F6" barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500">
             <p className="text-sm">No assignee data available.</p>
          </div>
        )}
      </div>
    </div>
  );
};