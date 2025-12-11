import React, { useState } from 'react';
import { Task } from '../types.ts';
import { Icon } from './Icons.tsx';

interface CalendarViewProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onDayClick: (date: Date, tasks: Task[]) => void;
}

const CalendarHeader: React.FC<{
  currentDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}> = ({ currentDate, onPrevMonth, onNextMonth }) => (
  <div className="flex items-center justify-between p-4 border-b border-gray-700/50">
    <button onClick={onPrevMonth} className="p-2 rounded-full hover:bg-gray-700">
      <Icon name="chevron-double-left" className="w-5 h-5" />
    </button>
    <h2 className="font-bold text-lg">
      {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
    </h2>
    <button onClick={onNextMonth} className="p-2 rounded-full hover:bg-gray-700">
      <Icon name="chevron-double-right" className="w-5 h-5" />
    </button>
  </div>
);

const CalendarDays: React.FC = () => {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <div className="grid grid-cols-7 text-center text-xs text-gray-400 border-b border-gray-700/50">
      {days.map(day => (
        <div key={day} className="py-2">{day}</div>
      ))}
    </div>
  );
};

const CalendarGrid: React.FC<{
  currentDate: Date;
  tasks: Task[];
  onDayClick: (date: Date, tasks: Task[]) => void;
}> = ({ currentDate, tasks, onDayClick }) => {
  const month = currentDate.getMonth();
  const year = currentDate.getFullYear();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const tasksByDate = React.useMemo(() => {
    const map = new Map<string, Task[]>();
    tasks.forEach(task => {
      if (task.dueDate) {
        const dateKey = new Date(task.dueDate).toDateString();
        if (!map.has(dateKey)) {
          map.set(dateKey, []);
        }
        map.get(dateKey)!.push(task);
      }
    });
    return map;
  }, [tasks]);

  const blanks = Array.from({ length: firstDayOfMonth }, (_, i) => <div key={`blank-${i}`} className="border-r border-b border-gray-800"></div>);
  
  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const date = new Date(year, month, day);
    const dateKey = date.toDateString();
    const dayTasks = tasksByDate.get(dateKey) || [];
    const isToday = new Date().toDateString() === dateKey;

    return (
      <div
        key={day}
        onClick={() => onDayClick(date, dayTasks)}
        className="border-r border-b border-gray-800 p-2 min-h-[100px] flex flex-col hover:bg-gray-800/50 cursor-pointer"
      >
        <span className={`font-bold text-sm ${isToday ? 'text-blue-400' : ''}`}>{day}</span>
        <div className="mt-1 space-y-1 overflow-y-auto">
          {dayTasks.slice(0, 3).map(task => (
            <div key={task.id} className="text-xs bg-blue-900/50 p-1 rounded truncate" title={task.title}>
              {task.title}
            </div>
          ))}
          {dayTasks.length > 3 && (
            <div className="text-xs text-gray-500 mt-1">+{dayTasks.length - 3} more</div>
          )}
        </div>
      </div>
    );
  });

  return <div className="grid grid-cols-7 flex-grow">{[...blanks, ...days]}</div>;
};

export const CalendarView: React.FC<CalendarViewProps> = ({ isOpen, onClose, tasks, onDayClick }) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  if (!isOpen) return null;

  const handlePrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0" onClick={onClose}></div>
      <div className="bg-[#161B22] border border-gray-700/50 rounded-lg shadow-2xl z-50 w-full max-w-4xl h-[80vh] flex flex-col">
        <CalendarHeader currentDate={currentDate} onPrevMonth={handlePrevMonth} onNextMonth={handleNextMonth} />
        <CalendarDays />
        <CalendarGrid currentDate={currentDate} tasks={tasks} onDayClick={onDayClick} />
      </div>
    </div>
  );
};
