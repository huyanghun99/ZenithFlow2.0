
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { Task, Project } from '../types';
import { 
  format, addDays, endOfWeek, isSameDay, 
  eachDayOfInterval, endOfMonth, isSameMonth
} from 'date-fns';
import { Check, Circle } from 'lucide-react';

interface CalendarViewProps {
  tasks: Task[];
  projects: Project[];
  onTaskUpdate: (taskId: string, updates: Partial<Task>) => void;
  onSelectTask: (task: Task) => void;
  onAddTask: (title: string, overrides: Partial<Task>) => void;
  onDuplicateTask: (id: string, overrides: Partial<Task>) => void;
  externalDate: Date;
  externalMode: 'day' | 'week' | 'month';
}

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const SLOT_HEIGHT = 60; 
const SNAP_INTERVAL = 15; 
const WEEK_DAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

const getStartOfDay = (date: Date) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getStartOfWeek = (date: Date) => {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day === 0 ? 6 : day - 1);
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getStartOfMonth = (date: Date) => {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
};

const calculateOverlap = (tasks: Task[], day: Date) => {
  const dayTasks = tasks.filter(t => 
    t.startDate && 
    t.status === 'scheduled' && 
    isSameDay(new Date(t.startDate), day)
  ).sort((a, b) => new Date(a.startDate!).getTime() - new Date(b.startDate!).getTime());

  if (dayTasks.length === 0) return {};
  const layout: Record<string, { left: string, width: string, zIndex: number }> = {};
  const columns: Task[][] = [];
  
  dayTasks.forEach(task => {
    let placed = false;
    for (let i = 0; i < columns.length; i++) {
      const col = columns[i];
      const lastTaskInCol = col[col.length - 1];
      const lastEnd = new Date(lastTaskInCol.endDate || new Date(lastTaskInCol.startDate!).getTime() + (lastTaskInCol.estimatedDuration || 30) * 60000);
      const currentStart = new Date(task.startDate!);
      if (currentStart >= lastEnd) {
        col.push(task);
        placed = true;
        break;
      }
    }
    if (!placed) columns.push([task]);
  });

  const totalColumns = columns.length;
  columns.forEach((col, colIndex) => {
    col.forEach(task => {
      layout[task.id] = {
        left: `${(colIndex / totalColumns) * 100}%`,
        width: `${(1 / totalColumns) * 100}%`,
        zIndex: colIndex + 10
      };
    });
  });
  return layout;
};

const CalendarView: React.FC<CalendarViewProps> = ({ 
  tasks, projects, onTaskUpdate, onSelectTask, onAddTask, onDuplicateTask, externalDate, externalMode 
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const daysToShow = useMemo(() => {
    if (externalMode === 'day') return [externalDate];
    if (externalMode === 'week') {
      const start = getStartOfWeek(externalDate);
      return Array.from({ length: 7 }, (_, i) => addDays(start, i));
    }
    return [];
  }, [externalMode, externalDate]);

  useEffect(() => {
    if (scrollContainerRef.current && externalMode !== 'month') {
      scrollContainerRef.current.scrollTop = 7 * SLOT_HEIGHT;
    }
  }, [externalMode]);

  const [resizingTaskId, setResizingTaskId] = useState<string | null>(null);
  const [initialHeight, setInitialHeight] = useState(0);
  const [initialMouseY, setInitialMouseY] = useState(0);
  const [currentHeight, setCurrentHeight] = useState(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizingTaskId) return;
      const deltaY = e.clientY - initialMouseY;
      const rawHeight = initialHeight + deltaY;
      const snappedHeight = Math.max(SNAP_INTERVAL, Math.round(rawHeight / SNAP_INTERVAL) * SNAP_INTERVAL);
      setCurrentHeight(snappedHeight);
    };

    const handleMouseUp = () => {
      if (!resizingTaskId) return;
      const task = tasks.find(t => t.id === resizingTaskId);
      if (task) {
        const newDuration = currentHeight; 
        const newEndDate = new Date(new Date(task.startDate!).getTime() + newDuration * 60000);
        onTaskUpdate(task.id, { estimatedDuration: newDuration, endDate: newEndDate });
      }
      setResizingTaskId(null);
    };

    if (resizingTaskId) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizingTaskId, initialMouseY, initialHeight, currentHeight, tasks, onTaskUpdate]);

  const handleDrop = (e: React.DragEvent, day: Date, hour?: number) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;

    const task = tasks.find(t => t.id === taskId);
    let duration = task?.estimatedDuration || 60;
    let newStart: Date;

    if (externalMode === 'month') {
      newStart = getStartOfDay(day);
      newStart.setHours(9, 0, 0, 0);
    } else {
      newStart = new Date(day);
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const offsetY = e.clientY - rect.top;
      
      // Calculate absolute drop minutes of the mouse cursor from the start of the day
      const mouseAbsoluteMinutes = (hour || 0) * 60 + offsetY;
      
      // Subtract the drag starting offset inside the task card to keep the visual position aligned
      const dragOffset = Number(e.dataTransfer.getData('dragOffset') || 0);
      const targetStartMinutes = mouseAbsoluteMinutes - dragOffset;
      
      // Snap to SNAP_INTERVAL
      const snappedStartMinutes = Math.max(0, Math.min(1440 - SNAP_INTERVAL, Math.round(targetStartMinutes / SNAP_INTERVAL) * SNAP_INTERVAL));
      
      const finalHour = Math.floor(snappedStartMinutes / 60);
      const finalMinutes = snappedStartMinutes % 60;
      
      newStart.setHours(finalHour, finalMinutes, 0, 0);
    }
    
    const newEnd = new Date(newStart.getTime() + duration * 60000);
    if (e.ctrlKey || e.metaKey) {
       onDuplicateTask(taskId, { status: 'scheduled', startDate: newStart, endDate: newEnd });
    } else {
       onTaskUpdate(taskId, { status: 'scheduled', startDate: newStart, endDate: newEnd, progress: 0 });
    }
  };

  const handleQuickComplete = (e: React.MouseEvent, task: Task) => {
    e.stopPropagation();
    onTaskUpdate(task.id, { 
      status: task.status === 'done' ? 'scheduled' : 'done',
      progress: task.status === 'done' ? 0 : 100 
    });
  };

  const isTodayInView = useMemo(() => daysToShow.some(day => isSameDay(day, now)), [daysToShow, now]);
  const timelineTop = useMemo(() => ((now.getHours() * 60 + now.getMinutes()) / 1440) * 100, [now]);

  const renderTimeGrid = () => (
    <div ref={scrollContainerRef} className="flex-1 overflow-y-auto custom-scrollbar relative select-none">
      <div className="relative" style={{ height: `${24 * SLOT_HEIGHT}px` }}>
        <div className="absolute inset-0 flex flex-col">
          {HOURS.map(hour => {
            const isWorkingHour = hour >= 8 && hour <= 18;
            return (
              <div 
                key={hour} 
                className={`grid border-b border-neutral-200 dark:border-neutral-800/50 box-border ${isWorkingHour ? 'bg-neutral-100/30 dark:bg-neutral-800/5' : 'bg-neutral-50 dark:bg-black/10'}`} 
                style={{ height: `${SLOT_HEIGHT}px`, gridTemplateColumns: `50px repeat(${daysToShow.length}, 1fr)` }}
              >
                <div className={`text-right pr-2 text-[10px] border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 z-10 sticky left-0 -mt-2.5 ${isWorkingHour ? 'text-brand-500 font-black' : 'text-neutral-400 dark:text-gray-600'}`}>
                   {hour !== 0 && `${hour}:00`}
                </div>
                {daysToShow.map((day) => (
                  <div 
                    key={`${day}-${hour}`}
                    onDrop={(e) => handleDrop(e, day, hour)}
                    onDragOver={(e) => e.preventDefault()}
                    onDoubleClick={(e) => {
                      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                      const offsetY = e.clientY - rect.top;
                      const minutes = Math.floor(offsetY / SNAP_INTERVAL) * SNAP_INTERVAL;
                      const start = new Date(day);
                      start.setHours(hour, minutes, 0, 0);
                      onAddTask("新任务", { status: 'scheduled', startDate: start, endDate: new Date(start.getTime() + 30 * 60000), estimatedDuration: 30 });
                    }}
                    className="relative border-r border-neutral-100 dark:border-neutral-800/30 hover:bg-neutral-200/20 dark:hover:bg-neutral-800/10 transition-colors h-full"
                  />
                ))}
              </div>
            );
          })}
        </div>

        <div className="absolute inset-0 pointer-events-none" style={{ marginLeft: '50px' }}>
          <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${daysToShow.length}, 1fr)` }}>
             {daysToShow.map((day, i) => {
               const layout = calculateOverlap(tasks, day);
               const dayTasks = tasks.filter(t => t.startDate && (t.status === 'scheduled' || t.status === 'done') && isSameDay(new Date(t.startDate), day));
               return (
                 <div key={i} className="relative h-full">
                    {dayTasks.map(task => {
                      const project = projects.find(p => p.id === task.projectId);
                      const color = project?.color || '#22C55E';
                      const start = new Date(task.startDate!);
                      const top = ((start.getHours() * 60 + start.getMinutes()) / 1440) * 100;
                      const height = resizingTaskId === task.id ? (currentHeight / (24 * SLOT_HEIGHT)) * 100 : ((task.estimatedDuration || 60) / 1440) * 100;
                      const style = layout[task.id] || { left: '0%', width: '100%', zIndex: 10 };
                      const isDone = task.status === 'done';

                      return (
                        <div 
                          key={task.id}
                          onClick={(e) => { e.stopPropagation(); !resizingTaskId && onSelectTask(task); }}
                          className={`group absolute pointer-events-auto px-2 py-1.5 rounded-lg border-l-4 text-[10px] transition-all shadow-md ${resizingTaskId === task.id ? 'ring-2 ring-brand-500 z-[50]' : 'cursor-pointer hover:shadow-xl hover:scale-[1.01]'} ${isDone ? 'opacity-40 grayscale-[0.5]' : ''}`}
                          style={{ 
                            top: `${top}%`, height: `${height}%`, left: style.left, width: style.width, zIndex: style.zIndex, minHeight: '24px',
                            backgroundColor: `${color}15`, borderColor: color,
                            borderRight: '1px solid rgba(0,0,0,0.05)', borderBottom: '1px solid rgba(0,0,0,0.05)'
                          }}
                          draggable={!resizingTaskId}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('taskId', task.id);
                            // Store the click offset from the top of the task card so dropping preserves the grab offset
                            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                            const dragOffset = e.clientY - rect.top;
                            e.dataTransfer.setData('dragOffset', String(dragOffset));
                          }}
                        >
                           <div className="flex items-center justify-between">
                             <div className={`font-black truncate ${isDone ? 'line-through' : ''}`} style={{ color: color }}>
                               {task.title}
                             </div>
                             {/* Quick Toggle Checkbox */}
                             <button 
                               onClick={(e) => handleQuickComplete(e, task)}
                               className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-white/20"
                             >
                               {isDone ? <Check size={12} className="text-brand-600" /> : <Circle size={12} style={{ color }} />}
                             </button>
                           </div>
                           
                           {resizingTaskId !== task.id && !isDone && (
                             <div 
                               onMouseDown={(e) => { e.stopPropagation(); setResizingTaskId(task.id); setInitialMouseY(e.clientY); setInitialHeight(task.estimatedDuration || 60); setCurrentHeight(task.estimatedDuration || 60); }}
                               className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize hover:bg-black/5"
                             />
                           )}
                        </div>
                      );
                    })}
                 </div>
               );
             })}
          </div>

          {isTodayInView && (
            <div className="absolute left-0 right-0 z-[40] flex items-center pointer-events-none" style={{ top: `${timelineTop}%` }}>
              <div className="w-3 h-3 rounded-full bg-red-500 -ml-[6px] shadow-[0_0_12px_rgba(239,68,68,0.8)] border-2 border-white dark:border-neutral-900" />
              <div className="flex-1 h-px bg-red-500/80" />
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderMonthGrid = () => {
    const monthStart = getStartOfMonth(externalDate);
    const days = eachDayOfInterval({ start: getStartOfWeek(monthStart), end: endOfWeek(endOfMonth(externalDate), { weekStartsOn: 1 }) });
    return (
       <div className="flex-1 overflow-y-auto custom-scrollbar p-4 bg-neutral-50 dark:bg-neutral-900">
         <div className="grid grid-cols-7 gap-2 auto-rows-fr h-full">
           {['一', '二', '三', '四', '五', '六', '日'].map(d => <div key={d} className="text-center text-[10px] font-black text-neutral-400 py-2 uppercase tracking-widest">{d}</div>)}
           {days.map(day => {
             const isCurrentMonth = isSameMonth(day, externalDate);
             const dayTasks = tasks.filter(t => t.startDate && (t.status === 'scheduled' || t.status === 'done') && isSameDay(new Date(t.startDate), day));
             return (
               <div 
                 key={day.toISOString()}
                 onDrop={(e) => handleDrop(e, day)}
                 onDragOver={(e) => e.preventDefault()}
                 onDoubleClick={() => onAddTask("新任务", { status: 'scheduled', startDate: getStartOfDay(day), estimatedDuration: 60 })}
                 className={`min-h-[100px] border dark:border-neutral-800 rounded-2xl p-2 flex flex-col gap-1.5 transition-all shadow-sm ${isCurrentMonth ? 'bg-white dark:bg-neutral-800' : 'bg-transparent opacity-30'} hover:shadow-md hover:border-brand-500/30`}
               >
                 <div className={`text-right text-[10px] font-black ${isSameDay(day, new Date()) ? 'text-brand-600' : 'text-neutral-400'}`}>
                   {format(day, 'd')}
                 </div>
                 <div className="flex-1 overflow-y-auto no-scrollbar space-y-1">
                   {dayTasks.map(task => {
                     const project = projects.find(p => p.id === task.projectId);
                     const isDone = task.status === 'done';
                     return (
                      <div 
                        key={task.id} onClick={(e) => { e.stopPropagation(); onSelectTask(task); }} 
                        className={`text-[9px] border-l-4 px-2 py-1 rounded-md truncate cursor-pointer font-black tracking-tight ${isDone ? 'opacity-40 grayscale line-through' : 'hover:scale-105 active:scale-95 transition-transform'}`}
                        style={{ backgroundColor: project ? `${project.color}15` : 'rgba(100, 116, 139, 0.1)', borderLeftColor: project?.color || '#64748b' }}
                      >
                        {task.title}
                      </div>
                     );
                   })}
                 </div>
               </div>
             );
           })}
         </div>
       </div>
    );
  };

  return (
    <div className="flex-1 h-full flex flex-col overflow-hidden bg-white dark:bg-neutral-900 transition-colors">
      {externalMode !== 'month' && (
        <div className="flex border-b border-neutral-100 dark:border-neutral-800 bg-white dark:bg-neutral-900 sticky top-0 z-10" style={{ paddingLeft: '50px' }}>
          {daysToShow.map(day => (
            <div key={day.toString()} className="flex-1 py-3 text-center border-r border-neutral-50 dark:border-neutral-800 last:border-r-0">
              <div className="text-neutral-400 text-[9px] font-black uppercase tracking-widest">{WEEK_DAYS[day.getDay()]}</div>
              <div className={`text-sm font-black ${isSameDay(day, new Date()) ? 'text-brand-600' : 'text-neutral-600 dark:text-gray-300'}`}>{format(day, 'd')}</div>
            </div>
          ))}
        </div>
      )}
      {externalMode === 'month' ? renderMonthGrid() : renderTimeGrid()}
    </div>
  );
};

export default CalendarView;
