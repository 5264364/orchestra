import React, { useState, useEffect } from 'react';
import { Task, Column, Assignee, InboxItem, BoardFilters } from '../types.ts';
import { StatusCards } from './StatusCards.tsx';
import { DailyFocus } from './DailyFocus.tsx';
import { TasksForReview } from './TasksForReview.tsx';
import { InboxWidget } from './InboxWidget.tsx';
import { QuickNotes } from './QuickNotes.tsx';
import { PageHeader } from './PageHeader.tsx';
import { TeamLoadWidget } from './TeamLoadWidget.tsx';
import { BottlenecksWidget } from './BottlenecksWidget.tsx';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface DashboardProps {
  tasks: { [key: string]: Task };
  columns: { [key: string]: Column };
  assignees: { [key: string]: Assignee };
  inboxItems: InboxItem[];
  onTaskClick: (task: Task) => void;
  onInboxItemClick: (item: InboxItem) => void;
  onNavigateToInbox: () => void;
  onNavigateWithFilter: (filters: BoardFilters) => void;
}

type WidgetId = 'focus' | 'review' | 'inbox' | 'notes' | 'teamLoad' | 'bottlenecks';

const WIDGETS: Record<WidgetId, React.FC<any>> = {
  focus: DailyFocus,
  teamLoad: TeamLoadWidget,
  bottlenecks: BottlenecksWidget,
  review: TasksForReview,
  inbox: InboxWidget,
  notes: QuickNotes,
};

const DEFAULT_WIDGET_ORDER: WidgetId[] = ['focus', 'teamLoad', 'bottlenecks', 'review', 'inbox', 'notes'];


export const Dashboard: React.FC<DashboardProps> = (props) => {
  const [widgetOrder, setWidgetOrder] = useState<WidgetId[]>(DEFAULT_WIDGET_ORDER);
  const [draggedWidget, setDraggedWidget] = useState<WidgetId | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    try {
      const savedOrder = localStorage.getItem('dashboardWidgetOrder');
      if (savedOrder) {
        const parsedOrder = JSON.parse(savedOrder);
        // Ensure all default widgets are present if the saved order is outdated
        const allWidgets = new Set([...parsedOrder, ...DEFAULT_WIDGET_ORDER]);
        setWidgetOrder(Array.from(allWidgets));
      }
    } catch (e) {
      console.error("Failed to parse widget order from localStorage", e);
    }
  }, []);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, widgetId: WidgetId) => {
    setDraggedWidget(widgetId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', widgetId);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetWidgetId: WidgetId) => {
    e.preventDefault();
    if (!draggedWidget || draggedWidget === targetWidgetId) return;

    const draggedIndex = widgetOrder.indexOf(draggedWidget);
    const targetIndex = widgetOrder.indexOf(targetWidgetId);

    const newOrder = [...widgetOrder];
    newOrder.splice(draggedIndex, 1);
    newOrder.splice(targetIndex, 0, draggedWidget);

    setWidgetOrder(newOrder);
    localStorage.setItem('dashboardWidgetOrder', JSON.stringify(newOrder));
    setDraggedWidget(null);
  };
  
  const widgetProps = {
    tasks: Object.values(props.tasks),
    columns: props.columns,
    assignees: props.assignees,
    inboxItems: props.inboxItems,
    onTaskClick: props.onTaskClick,
    onInboxItemClick: props.onInboxItemClick,
    onNavigateToInbox: props.onNavigateToInbox,
  };

  return (
    <>
      <PageHeader title={t('nav.dashboard')} subtitle={t('header.welcome')} />
      <main className="flex-grow p-6 space-y-6 overflow-y-auto">
        <StatusCards tasks={Object.values(props.tasks)} columns={props.columns} onNavigateWithFilter={props.onNavigateWithFilter} />
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {widgetOrder.map((widgetId) => {
            const WidgetComponent = WIDGETS[widgetId];
            if (!WidgetComponent) return null; // Handle case where a widget from localStorage is no longer available
            const isDragging = draggedWidget === widgetId;

            return (
              <div
                key={widgetId}
                draggable
                onDragStart={(e) => handleDragStart(e, widgetId)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, widgetId)}
                className={`transition-opacity ${isDragging ? 'opacity-30' : 'opacity-100'}`}
              >
                <WidgetComponent {...widgetProps} />
              </div>
            );
          })}
        </div>
      </main>
    </>
  );
};
