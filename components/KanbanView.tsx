import React, { useState, useEffect } from 'react';
import { Task, TaskStatus, Project } from '../types';
import { TaskCard } from './TaskCard';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface KanbanViewProps {
  tasks: Task[];
  projects: Project[];
  onTaskUpdate: (id: string, updates: Partial<Task>) => void;
  onSelectTask: (task: Task) => void;
  onToggleStatus: (task: Task) => void;
}

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'inbox', label: '收件箱' },
  { id: 'next', label: '下一步行动' },
  { id: 'scheduled', label: '日程' },
  { id: 'waiting', label: '等待' },
  { id: 'someday', label: '将来/也许' },
  { id: 'done', label: '已完成' }
];

const KanbanView: React.FC<KanbanViewProps> = ({ tasks, projects, onTaskUpdate, onSelectTask, onToggleStatus }) => {
  // Local state for collapsed columns. We initialize it from localStorage if available.
  const [collapsedCols, setCollapsedCols] = useState<Set<TaskStatus>>(() => {
    const saved = localStorage.getItem('zenithflow_kanban_collapsed');
    // Default: waiting, someday, and done are collapsed by default to prioritize active work areas
    return saved ? new Set(JSON.parse(saved)) : new Set(['waiting', 'someday', 'done'] as TaskStatus[]);
  });

  useEffect(() => {
    localStorage.setItem('zenithflow_kanban_collapsed', JSON.stringify(Array.from(collapsedCols)));
  }, [collapsedCols]);

  const toggleCollapse = (status: TaskStatus) => {
    setCollapsedCols(prev => {
      const next = new Set(prev);
      if (next.has(status)) next.delete(status);
      else next.add(status);
      return next;
    });
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;
    onTaskUpdate(taskId, { status });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // Calculate total tasks to determine "load" for collapsed bars
  const maxTasksInCol = Math.max(...COLUMNS.map(col => tasks.filter(t => t.status === col.id).length), 1);

  return (
    <div className="flex-1 h-full overflow-x-auto overflow-y-hidden bg-white dark:bg-neutral-900 custom-scrollbar p-6">
      <div className="flex gap-4 h-full min-w-max">
        {COLUMNS.map(col => {
          const columnTasks = tasks.filter(t => t.status === col.id);
          const isCollapsed = collapsedCols.has(col.id);
          const taskCount = columnTasks.length;
          // Load percentage for the visual bar (height based on max tasks in any column)
          const loadPercent = Math.min(100, (taskCount / maxTasksInCol) * 100);

          if (isCollapsed) {
            return (
              <div 
                key={col.id}
                onDrop={(e) => handleDrop(e, col.id)}
                onDragOver={handleDragOver}
                className="w-14 flex flex-col bg-neutral-50 dark:bg-neutral-800/20 rounded-xl border border-neutral-200 dark:border-neutral-800/60 h-full shadow-inner relative group transition-all duration-300 hover:bg-neutral-100 dark:hover:bg-neutral-800/40"
              >
                {/* Header for Collapsed */}
                <div className="pt-4 pb-2 flex flex-col items-center gap-4 z-10">
                  <button 
                    onClick={() => toggleCollapse(col.id)}
                    className="p-1 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-md text-neutral-500 hover:text-neutral-950 dark:hover:text-white transition-colors"
                    title="展开列"
                  >
                    <ChevronRight size={16} />
                  </button>
                  <div className="text-[9px] bg-neutral-200 dark:bg-neutral-800 px-1.5 py-0.5 rounded-full text-brand-600 dark:text-brand-400 font-black border border-neutral-300 dark:border-neutral-700 shadow-sm">
                    {taskCount}
                  </div>
                </div>

                {/* Load Indicator (Vertical "Progress Bar") - Now Top Aligned */}
                <div className="absolute top-24 bottom-10 left-4 right-4 bg-neutral-100 dark:bg-neutral-900/50 rounded-full overflow-hidden border border-neutral-200 dark:border-neutral-800/50">
                   <div 
                     className="absolute top-0 left-0 right-0 bg-gradient-to-b from-brand-500 to-brand-300 transition-all duration-700 ease-out shadow-[0_0_10px_rgba(34,197,94,0.3)]"
                     style={{ height: `${loadPercent}%` }}
                   ></div>
                </div>

                {/* Vertical Title */}
                <div className="flex-1 flex flex-col items-center justify-center pointer-events-none z-10">
                  <h3 className="text-[10px] font-black text-neutral-500 dark:text-gray-500 uppercase tracking-widest [writing-mode:vertical-lr] rotate-180 whitespace-nowrap">
                    {col.label}
                  </h3>
                </div>
                
                {/* Drop Zone Visual Hint */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 bg-brand-500/5 pointer-events-none transition-opacity rounded-xl border-2 border-dashed border-brand-500/10"></div>
              </div>
            );
          }

          return (
            <div 
              key={col.id}
              onDrop={(e) => handleDrop(e, col.id)}
              onDragOver={handleDragOver}
              className="w-72 flex flex-col bg-neutral-50/50 dark:bg-neutral-800/20 rounded-xl border border-neutral-200 dark:border-neutral-800/60 h-full shadow-inner transition-all duration-300"
            >
              <div className="p-3 border-b border-neutral-200 dark:border-neutral-800/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => toggleCollapse(col.id)}
                    className="p-1 hover:bg-neutral-250 dark:hover:bg-neutral-800 rounded-md text-neutral-500 hover:text-neutral-950 dark:hover:text-white transition-colors"
                    title="收起列"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-[10px] font-black text-neutral-500 dark:text-gray-400 uppercase tracking-widest">{col.label}</span>
                </div>
                <span className="text-[9px] bg-neutral-200 dark:bg-neutral-800 px-2 py-0.5 rounded-full text-neutral-500 dark:text-gray-500 font-bold border border-neutral-300 dark:border-neutral-700/50">
                  {taskCount}
                </span>
              </div>
              
              <div className="flex-1 p-3 space-y-3 overflow-y-auto custom-scrollbar bg-neutral-50/30 dark:bg-neutral-900/10">
                {columnTasks.map(task => {
                  const project = projects.find(p => p.id === task.projectId);
                  return (
                    <TaskCard 
                      key={task.id} 
                      task={task} 
                      projectColor={project?.color}
                      projectName={project?.name}
                      onSelect={onSelectTask} 
                      onToggleStatus={onToggleStatus} 
                    />
                  );
                })}
                {columnTasks.length === 0 && (
                  <div className="h-24 border-2 border-dashed border-neutral-200 dark:border-neutral-800/50 rounded-xl flex items-center justify-center text-[10px] text-neutral-400 dark:text-neutral-700 font-bold uppercase tracking-widest bg-neutral-100 dark:bg-neutral-900/5">
                    空空如也
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default KanbanView;