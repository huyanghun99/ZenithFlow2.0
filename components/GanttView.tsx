
import React, { useMemo } from 'react';
import { Task, Project } from '../types';
import { addDays, format, differenceInDays, isBefore, isAfter } from 'date-fns';

const startOfDay = (date: Date | number): Date => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

interface GanttViewProps {
  tasks: Task[];
  projects: Project[];
  onSelectTask: (task: Task) => void;
  onTaskUpdate: (id: string, updates: Partial<Task>) => void;
  startDateRange: Date;
  endDateRange: Date;
}

const WEEK_DAYS = ['日', '一', '二', '三', '四', '五', '六'];

interface ConsolidatedTask {
  id: string; 
  title: string;
  projectId?: string;
  startDate?: Date;
  endDate?: Date;
  progress: number;
  status: string;
  sessions: Task[];
}

const GanttView: React.FC<GanttViewProps> = ({ tasks, projects, onSelectTask, onTaskUpdate, startDateRange, endDateRange }) => {
  const START_DATE = startOfDay(startDateRange);
  const DAYS_TO_SHOW = Math.max(1, differenceInDays(endDateRange, startDateRange) + 1);
  const CELL_WIDTH = 64;
  const ROW_HEIGHT = 52;
  const HEADER_HEIGHT = 60;

  const consolidatedTasks = useMemo(() => {
    const groups: Record<string, Task[]> = {};
    tasks.forEach(task => {
      const key = task.parentTaskId || task.id;
      if (!groups[key]) groups[key] = [];
      groups[key].push(task);
    });

    return Object.entries(groups).map(([id, sessions]) => {
      const parentTask = sessions.find(s => s.id === id) || sessions[0];
      const validStarts = sessions.map(s => s.startDate).filter(Boolean) as Date[];
      const validEnds = sessions.map(s => s.endDate).filter(Boolean) as Date[];
      
      const start = validStarts.length > 0 ? new Date(Math.min(...validStarts.map(d => d.getTime()))) : undefined;
      const end = validEnds.length > 0 ? new Date(Math.max(...validEnds.map(d => d.getTime()))) : undefined;

      // Weighted progress calculation based on duration
      let totalDuration = 0;
      let weightedProgress = 0;
      sessions.forEach(s => {
        const d = s.estimatedDuration || 1;
        totalDuration += d;
        weightedProgress += s.progress * d;
      });
      const finalProgress = totalDuration > 0 ? weightedProgress / totalDuration : 0;

      return {
        id,
        title: parentTask.title,
        projectId: parentTask.projectId,
        startDate: start,
        endDate: end,
        progress: finalProgress,
        status: sessions.every(s => s.status === 'done') ? 'done' : 'active',
        sessions
      } as ConsolidatedTask;
    }).sort((a, b) => {
      if (!a.startDate) return 1;
      if (!b.startDate) return -1;
      return a.startDate.getTime() - b.startDate.getTime();
    });
  }, [tasks]);

  const projectGroups = useMemo(() => {
    const grouped: Record<string, ConsolidatedTask[]> = {};
    projects.forEach(p => { if (!p.isArchived) grouped[p.id] = []; });
    grouped['none'] = [];
    consolidatedTasks.forEach(t => {
      const pid = t.projectId || 'none';
      if (grouped[pid]) grouped[pid].push(t);
      else grouped['none'].push(t);
    });
    return grouped;
  }, [consolidatedTasks, projects]);

  const renderTaskRow = (task: ConsolidatedTask) => {
    const taskStart = task.startDate ? startOfDay(task.startDate) : null;
    const taskEnd = task.endDate ? startOfDay(task.endDate) : (taskStart ? addDays(taskStart, 1) : null);
    const offsetDays = taskStart ? differenceInDays(taskStart, START_DATE) : 0;
    const durationDays = (taskStart && taskEnd) ? Math.max(1, differenceInDays(taskEnd, taskStart)) : 1;
    const left = offsetDays * CELL_WIDTH;
    const width = durationDays * CELL_WIDTH;
    const isOutOfRange = taskStart && (isBefore(taskEnd!, START_DATE) || isAfter(taskStart, addDays(START_DATE, DAYS_TO_SHOW)));
    if (isOutOfRange) return null;

    const project = projects.find(p => p.id === task.projectId);
    const color = project?.color || '#64748b';

    return (
      <div key={task.id} className="flex border-b border-neutral-100 dark:border-neutral-800/30 hover:bg-neutral-50 dark:hover:bg-neutral-800/20 group transition-all" style={{ height: ROW_HEIGHT }}>
        <div 
          className="w-[280px] flex-shrink-0 border-r border-neutral-200 dark:border-neutral-800/50 px-6 flex items-center justify-between text-[11px] font-black text-neutral-500 dark:text-gray-400 group-hover:text-brand-600 dark:group-hover:text-white transition-colors cursor-pointer sticky left-0 z-10 bg-white dark:bg-neutral-900"
          onClick={() => onSelectTask(task.sessions[0])}
        >
          <span className="truncate pr-4 uppercase tracking-tighter">{task.title}</span>
          {task.sessions.length > 1 && (
            <span className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-[9px] font-black text-brand-500 border border-neutral-200 dark:border-neutral-700">
              {task.sessions.length} UNITS
            </span>
          )}
        </div>
        
        <div className="relative flex-1">
          {taskStart ? (
            <div
              className={`absolute top-3.5 h-6 rounded-lg shadow-sm transition-all flex items-center px-3 cursor-pointer overflow-hidden border border-white/10`}
              style={{ left: Math.max(0, left), width: Math.max(32, width), backgroundColor: `${color}30`, borderLeft: `4px solid ${color}`, opacity: task.status === 'done' ? 0.3 : 1 }}
              onClick={() => onSelectTask(task.sessions[0])}
            >
              <div className="absolute left-0 top-0 bottom-0 bg-white/30 dark:bg-white/10 pointer-events-none" style={{ width: `${task.progress}%` }} />
              <span className="relative z-10 text-[9px] text-neutral-800 dark:text-white font-black uppercase truncate">
                {task.status === 'done' ? '✓ COMPLETED' : `${Math.round(task.progress)}%`}
              </span>
            </div>
          ) : (
            <div className="absolute inset-y-0 left-6 flex items-center text-[10px] text-neutral-300 dark:text-neutral-700 font-black uppercase tracking-widest italic">
              Unscheduled
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 h-full overflow-auto bg-white dark:bg-neutral-900 custom-scrollbar relative select-none transition-colors">
      <div className="min-w-max">
        <div className="flex sticky top-0 z-20 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 shadow-sm" style={{ height: HEADER_HEIGHT }}>
          <div className="w-[280px] flex-shrink-0 border-r border-neutral-200 dark:border-neutral-800 p-5 font-black text-[10px] text-neutral-400 uppercase tracking-widest flex items-center sticky left-0 z-30 bg-white dark:bg-neutral-900">
            Structural Roadmap
          </div>
          <div className="flex">
            {Array.from({ length: DAYS_TO_SHOW }).map((_, i) => {
              const date = addDays(START_DATE, i);
              const isWeekend = date.getDay() === 0 || date.getDay() === 6;
              const isToday = differenceInDays(date, new Date()) === 0;
              return (
                <div key={i} className={`flex-shrink-0 border-r border-neutral-50 dark:border-neutral-800 flex flex-col items-center justify-center ${isWeekend ? 'bg-neutral-50 dark:bg-neutral-800/10' : ''}`} style={{ width: CELL_WIDTH }}>
                  <span className="text-[9px] font-black text-neutral-400 uppercase">{WEEK_DAYS[date.getDay()]}</span>
                  <span className={`text-xs font-black mt-0.5 ${isToday ? 'text-brand-600 underline decoration-2 underline-offset-4' : 'text-neutral-500 dark:text-gray-400'}`}>
                    {format(date, 'd')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative">
          {(Object.entries(projectGroups) as [string, ConsolidatedTask[]][]).map(([pid, pTasks]) => {
            const project = projects.find(p => p.id === pid);
            if (pTasks.length === 0 && pid === 'none') return null;
            return (
              <React.Fragment key={pid}>
                <div className="flex bg-neutral-50 dark:bg-neutral-800/20 border-b border-neutral-100 dark:border-neutral-800 sticky left-0 z-10" style={{ height: 44 }}>
                   <div className="w-[280px] flex-shrink-0 border-r border-neutral-200 dark:border-neutral-800 px-5 flex items-center gap-3 sticky left-0 z-20 bg-neutral-50 dark:bg-neutral-800/40">
                     <span className="w-3 h-3 rounded-md shadow-sm" style={{ backgroundColor: project?.color || '#94a3b8' }} />
                     <span className="text-[10px] font-black uppercase text-neutral-600 dark:text-gray-300 tracking-widest truncate">
                       {project?.name || 'Inbox & Others'}
                     </span>
                   </div>
                   <div className="flex-1"></div>
                </div>
                {pTasks.length === 0 ? (
                  <div className="flex border-b border-neutral-50 dark:border-neutral-800/20" style={{ height: ROW_HEIGHT }}>
                    <div className="w-[280px] px-12 flex items-center text-[9px] text-neutral-300 dark:text-neutral-700 font-black uppercase bg-white dark:bg-neutral-900 sticky left-0 z-10 border-r border-neutral-100 dark:border-neutral-800/20">
                      Empty Project
                    </div>
                  </div>
                ) : (
                  pTasks.map(renderTaskRow)
                )}
              </React.Fragment>
            );
          })}
        </div>
        
        <div className="absolute inset-0 pointer-events-none z-0" style={{ marginLeft: '280px', marginTop: HEADER_HEIGHT }}>
          <div className="flex h-full">
            {Array.from({ length: DAYS_TO_SHOW }).map((_, i) => (
              <div key={i} className="h-full border-r border-neutral-50 dark:border-neutral-800/10" style={{ width: CELL_WIDTH }}></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GanttView;
