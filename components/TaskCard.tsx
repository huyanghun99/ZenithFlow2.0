import React from 'react';
import { Task } from '../types';
import { CheckCircle, Circle, Clock, Tag, Layers } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  projectColor?: string;
  projectName?: string;
  onSelect: (task: Task) => void;
  onToggleStatus: (task: Task) => void;
  compact?: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({ task, projectColor, projectName, onSelect, onToggleStatus, compact = false }) => {
  const isDone = task.status === 'done';
  
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('taskId', task.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onClick={() => onSelect(task)}
      className={`
        group relative flex flex-col gap-2 p-3 rounded-lg border transition-all cursor-grab active:cursor-grabbing
        ${isDone 
          ? 'opacity-50 bg-neutral-50 dark:bg-neutral-900/50 border-neutral-150 dark:border-neutral-800' 
          : 'opacity-100 bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700/50 hover:border-brand-500 dark:hover:border-brand-400/50 hover:shadow-lg hover:shadow-neutral-100 dark:hover:shadow-black/20'}
        ${compact ? 'text-xs' : 'text-sm'}
      `}
      style={{ 
        borderLeftWidth: projectColor ? '4px' : '1px',
        borderLeftColor: projectColor || undefined
      }}
    >
      {/* Multi-session Indicator */}
      {(task.parentTaskId || task.recurrence !== 'none') && !compact && (
        <div className="absolute top-2 right-2 text-brand-600 dark:text-brand-500/60">
          <Layers size={14} />
        </div>
      )}

      <div className="flex items-start gap-3">
        <button 
          onClick={(e) => { e.stopPropagation(); onToggleStatus(task); }}
          className={`mt-0.5 transition-colors ${isDone ? 'text-brand-500' : 'text-neutral-400 dark:text-gray-500 hover:text-brand-600 dark:hover:text-brand-400'}`}
        >
          {isDone ? <CheckCircle size={18} className="fill-brand-500/10" /> : <Circle size={18} />}
        </button>
        
        <div className="flex-1 min-w-0">
          <h4 className={`font-bold truncate ${isDone ? 'line-through text-neutral-400 dark:text-gray-500' : 'text-neutral-800 dark:text-gray-100'}`}>
            {task.title}
          </h4>
          {!compact && projectName && (
            <div className="flex items-center gap-1 mt-0.5">
               <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: projectColor }}></span>
               <span className="text-[10px] text-neutral-500 dark:text-gray-500 font-bold uppercase tracking-tight">{projectName}</span>
            </div>
          )}
        </div>
      </div>
      
      {!compact && (
        <div className="flex flex-col gap-2 mt-1 pl-8">
           {task.progress > 0 && !isDone && (
              <div className="w-full bg-neutral-200 dark:bg-neutral-900 h-1 rounded-full overflow-hidden">
                 <div 
                   className="h-full bg-brand-500/50 transition-all" 
                   style={{ width: `${task.progress}%`, backgroundColor: projectColor || '#22C55E' }}
                 ></div>
              </div>
           )}

           <div className="flex items-center flex-wrap gap-2">
              {task.estimatedDuration > 0 && (
                <span className="flex items-center gap-1 text-[9px] font-bold text-neutral-500 dark:text-gray-400 bg-neutral-100 dark:bg-black/30 px-1.5 py-0.5 rounded">
                  <Clock size={10} /> {task.estimatedDuration}m
                </span>
              )}
              {task.context && (
                <span className="flex items-center gap-1 text-[9px] font-bold text-brand-600 dark:text-brand-300 bg-brand-500/10 px-1.5 py-0.5 rounded">
                  <Tag size={10} /> {task.context}
                </span>
              )}
              {task.recurrence && task.recurrence !== 'none' && (
                <span className="text-[9px] text-brand-600 dark:text-brand-500/60 font-bold uppercase">重复: {task.recurrence === 'daily' ? '每日' : task.recurrence === 'weekly' ? '每周' : '每月'}</span>
              )}
           </div>
        </div>
      )}
    </div>
  );
};
