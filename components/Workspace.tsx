
import React, { useState } from 'react';
import { Task, Project, ViewMode } from '../types';
import CalendarView from './CalendarView';
import GanttView from './GanttView';
import KanbanView from './KanbanView';
import { Calendar, BarChart2, Columns, ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { addDays, format, endOfDay } from 'date-fns';

const startOfDay = (date: Date | number): Date => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

interface WorkspaceProps {
  view: ViewMode;
  onViewChange: (view: ViewMode) => void;
  tasks: Task[];
  projects: Project[];
  onTaskUpdate: (id: string, updates: Partial<Task>) => void;
  onSelectTask: (task: Task) => void;
  onAddTask: (title: string, overrides: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onDuplicateTask: (id: string, overrides: Partial<Task>) => void;
}

const Workspace: React.FC<WorkspaceProps> = ({ 
  view, onViewChange, tasks, projects, onTaskUpdate, onSelectTask, onAddTask, onDeleteTask, onDuplicateTask 
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarMode, setCalendarMode] = useState<'day' | 'week' | 'month'>('week');
  const [filterStart, setFilterStart] = useState<string>(format(startOfDay(new Date()), 'yyyy-MM-dd'));
  const [filterEnd, setFilterEnd] = useState<string>(format(addDays(new Date(), 14), 'yyyy-MM-dd'));

  const navItems = [
    { id: 'calendar', label: '日历', icon: Calendar },
    { id: 'gantt', label: '甘特图', icon: BarChart2 },
    { id: 'kanban', label: '看板', icon: Columns },
  ];

  const updateTaskStatus = (task: Task) => {
      const newStatus = task.status === 'done' ? 'next' : 'done';
      onTaskUpdate(task.id, { status: newStatus });
  }

  const filterTasksByRange = (taskList: Task[]) => {
    if (!filterStart || !filterEnd) return taskList;
    const s = new Date(filterStart);
    const e = endOfDay(new Date(filterEnd));
    
    return taskList.filter(t => {
      if (!t.startDate) return true;
      const tStart = new Date(t.startDate);
      return tStart >= s && tStart <= e;
    });
  };

  const handleAutoFitRange = () => {
    const scheduledTasks = tasks.filter(t => t.startDate && (t.status === 'scheduled' || t.status === 'done'));
    if (scheduledTasks.length === 0) return;
    
    const dates = scheduledTasks.flatMap(t => {
      const start = new Date(t.startDate!);
      const end = t.endDate ? new Date(t.endDate) : start;
      return [start, end];
    });
    
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
    
    // Add 1 day padding left, and 2 days padding right for aesthetic spacing
    minDate.setDate(minDate.getDate() - 1);
    maxDate.setDate(maxDate.getDate() + 2);
    
    setFilterStart(format(minDate, 'yyyy-MM-dd'));
    setFilterEnd(format(maxDate, 'yyyy-MM-dd'));
  };

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-white dark:bg-neutral-900 relative">
      <div className="flex items-center gap-6 px-6 py-3 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex bg-neutral-100 dark:bg-neutral-800/40 p-1 rounded-xl border border-neutral-200 dark:border-neutral-700/30 flex-shrink-0">
          <div className="flex gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onViewChange(item.id as ViewMode)}
                  className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    isActive 
                      ? 'bg-white dark:bg-neutral-700 text-brand-600 dark:text-brand-400 shadow-sm shadow-black/5 dark:shadow-black/10' 
                      : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-gray-300 hover:bg-neutral-200/50 hover:bg-neutral-200/20 dark:hover:bg-neutral-700/20'
                  }`}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-6 w-px bg-neutral-200 dark:bg-neutral-800 flex-shrink-0" />

        <div className="flex-1 flex items-center overflow-x-auto custom-scrollbar no-scrollbar">
          {view === 'calendar' ? (
            <div className="flex items-center gap-4 ml-auto">
               <div className="flex items-center gap-2">
                 <button 
                   onClick={() => setCurrentDate(d => addDays(d, calendarMode === 'month' ? -30 : calendarMode === 'week' ? -7 : -1))}
                   className="p-1.5 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded text-neutral-400 dark:text-gray-400 hover:text-neutral-950 dark:hover:text-white"
                 >
                   <ChevronLeft size={18} />
                 </button>
                 <span className="text-sm font-bold text-neutral-900 dark:text-white min-w-[100px] text-center">
                   {format(currentDate, calendarMode === 'month' ? 'yyyy年 MM月' : 'yyyy年 MM月 dd日')}
                 </span>
                 <button 
                   onClick={() => setCurrentDate(d => addDays(d, calendarMode === 'month' ? 30 : calendarMode === 'week' ? 7 : 1))}
                   className="p-1.5 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded text-neutral-400 dark:text-gray-400 hover:text-neutral-950 dark:hover:text-white"
                 >
                   <ChevronRight size={18} />
                 </button>
               </div>

               <div className="flex bg-neutral-100 dark:bg-neutral-800/60 rounded-lg p-0.5 ml-4">
                  {(['day', 'week', 'month'] as const).map(m => (
                    <button
                      key={m}
                      onClick={() => setCalendarMode(m)}
                      className={`px-3 py-1 text-[10px] uppercase tracking-wider rounded font-bold transition-all ${calendarMode === m ? 'bg-white dark:bg-neutral-700 text-brand-600 dark:text-white shadow' : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-gray-300'}`}
                    >
                      {m === 'day' ? '日' : m === 'week' ? '周' : '月'}
                    </button>
                  ))}
               </div>
            </div>
          ) : (
            <div className="flex items-center gap-4 ml-auto">
               <span className="text-[10px] text-neutral-400 dark:text-gray-500 italic">包含无日期任务</span>
               <button 
                 onClick={handleAutoFitRange}
                 className="px-3 py-1.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800/80 dark:hover:bg-neutral-800 text-neutral-500 hover:text-brand-600 dark:hover:text-brand-400 active:scale-95 border border-neutral-200 dark:border-neutral-700/60 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 shadow"
                 title="自动调整时间范围以容纳所有已计划任务"
               >
                 自动伸缩范围
               </button>
               <div className="flex items-center gap-2 bg-neutral-100 bg-neutral-100 dark:bg-neutral-800/40 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] text-neutral-500 dark:text-gray-500 font-bold uppercase">范围</span>
                  <div className="flex items-center gap-2">
                    <input 
                      type="date" 
                      value={filterStart}
                      onClick={(e) => (e.currentTarget as any).showPicker?.()}
                      onChange={(e) => setFilterStart(e.target.value)}
                      className="bg-transparent text-xs text-neutral-800 dark:text-gray-300 border-none focus:ring-0 p-0 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]" 
                    />
                    <span className="text-neutral-400 dark:text-gray-600">至</span>
                    <input 
                      type="date" 
                      value={filterEnd}
                      onClick={(e) => (e.currentTarget as any).showPicker?.()}
                      onChange={(e) => setFilterEnd(e.target.value)}
                      className="bg-transparent text-xs text-neutral-800 dark:text-gray-300 border-none focus:ring-0 p-0 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]" 
                    />
                  </div>
               </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative">
        {view === 'calendar' && (
          <CalendarView 
            tasks={tasks} 
            projects={projects}
            onTaskUpdate={onTaskUpdate} 
            onSelectTask={onSelectTask} 
            onAddTask={onAddTask}
            onDuplicateTask={onDuplicateTask}
            externalDate={currentDate}
            externalMode={calendarMode}
          />
        )}
        {view === 'gantt' && (
          <GanttView 
            tasks={filterTasksByRange(tasks)} 
            projects={projects} 
            onSelectTask={onSelectTask}
            onTaskUpdate={onTaskUpdate}
            startDateRange={new Date(filterStart)}
            endDateRange={new Date(filterEnd)}
          />
        )}
        {view === 'kanban' && (
          <KanbanView
            tasks={filterTasksByRange(tasks)}
            projects={projects}
            onTaskUpdate={onTaskUpdate}
            onSelectTask={onSelectTask}
            onToggleStatus={updateTaskStatus}
          />
        )}
      </div>
    </main>
  );
};

export default Workspace;
