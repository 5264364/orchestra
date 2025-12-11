import React, { useState, useMemo } from 'react';
import { Task, Column, Assignee, Project, Priority } from '../types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { PageHeader } from './PageHeader.tsx';
import { Icon } from './Icons.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface MyWorkPageProps {
  tasks: Task[];
  columns: { [key: string]: Column };
  assignees: { [key: string]: Assignee };
  projects: Project[];
  onTaskClick: (task: Task) => void;
}

const priorityClasses: { [key in Priority]: string } = {
  low: 'border-blue-700/50 text-blue-300',
  medium: 'border-yellow-700/50 text-yellow-300',
  high: 'border-orange-700/50 text-orange-300',
  urgent: 'border-red-700/50 text-red-300',
};

const TaskRow: React.FC<{ task: Task; project?: Project; onTaskClick: (task: Task) => void }> = ({ task, project, onTaskClick }) => {
  return (
    <div
      onClick={() => onTaskClick(task)}
      className="flex items-center justify-between p-2 rounded-md hover:bg-gray-800/50 cursor-pointer"
    >
      <div className="flex items-center gap-3">
        <Icon name="check-badge" className="w-5 h-5 text-gray-600" />
        <span className="text-sm font-medium">{task.title}</span>
      </div>
      <div className="flex items-center gap-4 text-xs text-gray-400">
        {project && <span>{project.name}</span>}
        <span className={`capitalize font-semibold px-2 py-0.5 rounded-full border ${priorityClasses[task.priority]}`}>
          {task.priority}
        </span>
        {task.dueDate && <span>{new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
      </div>
    </div>
  );
};

const AccordionSection: React.FC<{
  title: string;
  tasks: Task[];
  projectMap: Map<string, Project>;
  onTaskClick: (task: Task) => void;
}> = ({ title, tasks, projectMap, onTaskClick }) => {
  const [isOpen, setIsOpen] = useState(true);

  if (tasks.length === 0) {
    return null;
  }

  return (
    <div className="bg-[#161B22] border border-gray-800 rounded-lg">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center p-4"
      >
        <div className="flex items-center gap-2">
          <h2 className="font-bold text-lg text-white">{title}</h2>
          <span className="text-sm bg-gray-700 text-gray-300 rounded-full px-2 py-0.5">{tasks.length}</span>
        </div>
        <Icon name={isOpen ? 'x' : 'plus'} className="w-5 h-5 text-gray-400" />
      </button>
      {isOpen && (
        <div className="p-2 border-t border-gray-800">
          {tasks.map(task => (
            <TaskRow
              key={task.id}
              task={task}
              project={task.projectId ? projectMap.get(task.projectId) : undefined}
              onTaskClick={onTaskClick}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const MyWorkPage: React.FC<MyWorkPageProps> = ({ tasks, columns, projects, onTaskClick }) => {
  const { currentUser } = useAuth();
  const { t } = useLanguage();

  const projectMap = useMemo(() => new Map(projects.map(p => [p.id, p])), [projects]);

  const {
    overdueTasks,
    dueTodayTasks,
    dueThisWeekTasks,
    recentlyAssignedTasks,
    waitingForReviewTasks,
  } = useMemo(() => {
    if (!currentUser) {
      return { overdueTasks: [], dueTodayTasks: [], dueThisWeekTasks: [], recentlyAssignedTasks: [], waitingForReviewTasks: [] };
    }

    const myTasks = tasks.filter(t => t.assigneeIds.includes(currentUser.id) && !t.archived);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (6 - today.getDay())); // Assuming Sunday is 0, Saturday is 6

    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(today.getDate() - 2);

    // Fix: Cast Object.values(columns) to Column[] to ensure correct type inference for `find`.
    const reviewColumn = (Object.values(columns) as Column[]).find(c => c.title === 'In Review');
    const doneColumn = (Object.values(columns) as Column[]).find(c => c.title === 'Done');
    const reviewTaskIds = new Set(reviewColumn?.taskIds || []);
    const doneTaskIds = new Set(doneColumn?.taskIds || []);

    const overdue: Task[] = [];
    const todayTasks: Task[] = [];
    const thisWeekTasks: Task[] = [];
    const recent: Task[] = [];
    const waiting: Task[] = [];

    myTasks.forEach(task => {
      // Waiting for Review
      if (reviewTaskIds.has(task.id)) {
        waiting.push(task);
        return; // Don't show in other categories if it's waiting for review
      }
      
      // Skip if done
      if (doneTaskIds.has(task.id)) {
        return;
      }

      // Recently Assigned
      if (new Date(task.createdAt) > twoDaysAgo) {
        recent.push(task);
      }

      // Due Date Categories
      if (task.dueDate) {
        const dueDate = new Date(task.dueDate);
        dueDate.setHours(0, 0, 0, 0);

        if (dueDate < today) {
          overdue.push(task);
        } else if (dueDate.getTime() === today.getTime()) {
          todayTasks.push(task);
        } else if (dueDate > today && dueDate <= endOfWeek) {
          thisWeekTasks.push(task);
        }
      }
    });

    return {
      overdueTasks: overdue.sort((a,b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()),
      dueTodayTasks: todayTasks.sort((a,b) => a.priority.localeCompare(b.priority)),
      dueThisWeekTasks: thisWeekTasks.sort((a,b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime()),
      recentlyAssignedTasks: recent.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      waitingForReviewTasks: waiting.sort((a,b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()),
    };
  }, [tasks, currentUser, columns]);
  
  const allSections = [
    { title: t('mywork.overdue'), tasks: overdueTasks },
    { title: t('mywork.due_today'), tasks: dueTodayTasks },
    { title: t('mywork.due_week'), tasks: dueThisWeekTasks },
    { title: t('mywork.waiting_review'), tasks: waitingForReviewTasks },
    { title: t('mywork.recent'), tasks: recentlyAssignedTasks },
  ];

  return (
    <>
      <PageHeader title={t('nav.my_work')} subtitle={t('header.my_work_sub')} />
      <main className="flex-grow p-6 overflow-y-auto space-y-4">
        {allSections.map(section => (
            <AccordionSection
                key={section.title}
                title={section.title}
                tasks={section.tasks}
                projectMap={projectMap}
                onTaskClick={onTaskClick}
            />
        ))}

        {allSections.every(s => s.tasks.length === 0) && (
            <div className="text-center p-16 text-gray-500 flex flex-col items-center justify-center">
                <Icon name="check-badge" className="w-12 h-12 mb-4 text-green-500" />
                <h3 className="text-lg font-semibold text-gray-400">{t('mywork.all_caught_up')}</h3>
                <p className="mt-2 text-sm">{t('mywork.no_tasks')}</p>
            </div>
        )}
      </main>
    </>
  );
};