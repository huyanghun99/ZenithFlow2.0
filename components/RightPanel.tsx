
import React, { useState, useEffect, useMemo } from 'react';
import { Task, Project, AISettings, RecurrenceType } from '../types';
import { suggestTaskBreakdown, prioritizeTasks } from '../services/geminiService';
import { Play, Pause, Square, Sparkles, Check, Clock, Bot, Calendar, LayoutGrid, PlusCircle, Repeat, History, Briefcase, ExternalLink, Trash2, ArrowRight } from 'lucide-react';
import { format, addDays, addMonths, addWeeks } from 'date-fns';

interface RightPanelProps {
  task: Task | null;
  tasks: Task[];
  projects: Project[];
  onUpdateTask: (id: string, updates: Partial<Task>) => void;
  onAddTask: (title: string, overrides: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onAddSubtasks: (tasks: Partial<Task>[]) => void;
  aiSettings: AISettings;
  onSelectTask?: (task: Task | null) => void;
}

const DescriptionView = ({ text, onClick }: { text: string, onClick: () => void }) => {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);

  return (
    <div 
      onClick={onClick} 
      className="w-full mt-1 bg-neutral-100 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-200/50 dark:hover:bg-neutral-800 rounded-xl text-sm text-neutral-800 dark:text-gray-300 px-4 py-3 min-h-[120px] whitespace-pre-wrap break-words cursor-text transition-all duration-300"
    >
      {parts.length > 1 ? parts.map((part, i) => {
        if (part.match(urlRegex)) {
          return (
            <a 
              key={i} 
              href={part} 
              target="_blank" 
              rel="noopener noreferrer" 
              onClick={(e) => e.stopPropagation()} 
              className="text-brand-600 dark:text-brand-400 hover:underline hover:text-brand-500 dark:hover:text-brand-300 inline-flex items-center gap-0.5"
            >
              {part} <ExternalLink size={10} />
            </a>
          );
        }
        return part;
      }) : (text || <span className="text-neutral-400 dark:text-gray-600 italic font-medium">添加笔记、链接或说明...</span>)}
    </div>
  );
};

const RightPanel: React.FC<RightPanelProps> = ({ task, tasks, projects, onUpdateTask, onAddTask, onDeleteTask, onAddSubtasks, aiSettings, onSelectTask }) => {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [isEditingDesc, setIsEditingDesc] = useState(false);

  useEffect(() => {
    setIsEditingDesc(false);
  }, [task?.id]);

  const allSessions = useMemo(() => {
    if (!task) return [];
    const parentId = task.parentTaskId || task.id;
    const related = tasks.filter(t => t.id === parentId || t.parentTaskId === parentId);
    
    return [...related].sort((a, b) => {
      const dateA = a.startDate ? new Date(a.startDate).getTime() : 0;
      const dateB = b.startDate ? new Date(b.startDate).getTime() : 0;
      if (dateA !== dateB) return dateA - dateB;
      
      const createA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const createB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return createA - createB;
    });
  }, [task, tasks]);

  const handleAddSession = () => {
    if (!task) return;
    const parentId = task.parentTaskId || task.id;
    const nextStart = task.startDate ? addDays(new Date(task.startDate), 1) : new Date();
    const nextEnd = task.endDate ? addDays(new Date(task.endDate), 1) : undefined;

    onAddTask(task.title, {
      projectId: task.projectId,
      context: task.context,
      parentTaskId: parentId,
      status: 'scheduled',
      startDate: nextStart,
      endDate: nextEnd,
      estimatedDuration: task.estimatedDuration,
      tags: task.tags
    });
  };

  const handleAIBreakdown = async () => {
    if (!task) return;
    setAiLoading(true);
    const subtasks = await suggestTaskBreakdown(task.title, aiSettings);
    if (subtasks.length > 0) {
      const newTasks = subtasks.map(title => ({
        title,
        status: 'next' as const,
        projectId: task.projectId,
        context: task.context,
        parentTaskId: task.id
      }));
      onAddSubtasks(newTasks);
    }
    setAiLoading(false);
  };

  const handleTimeChange = (field: 'startDate' | 'endDate', timeString: string) => {
    if (!task || !timeString) return;
    const [hours, minutes] = timeString.split(':').map(Number);
    const baseDate = task[field] ? new Date(task[field]!) : new Date();
    const newDate = new Date(baseDate);
    newDate.setHours(hours, minutes, 0, 0);
    onUpdateTask(task.id, { [field]: newDate });
  };

  return (
    <aside className="w-[320px] bg-white dark:bg-neutral-900 border-l border-neutral-200 dark:border-neutral-800 flex flex-col h-full shadow-2xl relative z-10">
      <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/50 dark:bg-neutral-800/20">
        <div className="flex items-center gap-2">
          <Clock size={14} className="text-brand-500" />
          <span className="text-xs font-black uppercase tracking-widest text-neutral-800 dark:text-neutral-200">
            {task ? "任务详情 / Task Detail" : "专注实验室 / Focus Lab"}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {!task ? (
          <div className="p-8 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mb-4 text-brand-500/50 border border-neutral-200 dark:border-neutral-700 shadow-inner">
               <Bot size={32} />
            </div>
            <h3 className="text-lg font-black text-neutral-800 dark:text-white mb-2 uppercase tracking-tight">专注实验室</h3>
            <p className="text-neutral-450 dark:text-gray-500 text-xs font-bold uppercase tracking-widest mb-8">Focus Laboratory</p>
            
            <button 
              onClick={async () => {
                setAiLoading(true);
                const advice = await prioritizeTasks(tasks, aiSettings);
                setAiSuggestion(advice);
                setAiLoading(false);
              }}
              disabled={aiLoading}
              className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-brand-600 dark:text-brand-400 rounded-xl transition-all text-xs font-black uppercase tracking-widest border border-neutral-200 dark:border-neutral-700 group shadow-lg"
            >
              {aiLoading ? <span className="animate-spin italic">Analysing...</span> : <><Sparkles size={16} className="group-hover:scale-125 transition-transform" /> 分析当日重心</>}
            </button>
            {aiSuggestion && (
               <div className="mt-8 p-5 bg-brand-500/5 rounded-2xl border border-brand-500/10 text-left w-full shadow-inner animate-in fade-in slide-in-from-bottom-2 duration-300">
                 <div className="flex items-center gap-2 mb-3">
                    <Sparkles size={14} className="text-brand-600 dark:text-brand-400" />
                    <h4 className="text-brand-700 dark:text-brand-300 text-[10px] uppercase tracking-widest font-black">AI 智能教练建议</h4>
                 </div>
                 <div className="text-neutral-700 dark:text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">{aiSuggestion}</div>
               </div>
            )}
          </div>
        ) : (
          <div className="p-6 space-y-8">
            <div className="group">
              <label className="text-[10px] font-black text-neutral-500 dark:text-gray-600 uppercase tracking-widest mb-1.5 block">核心任务标题</label>
              <input 
                value={task.title}
                onChange={(e) => onUpdateTask(task.id, { title: e.target.value })}
                className="w-full bg-transparent text-xl font-black text-neutral-900 dark:text-white border-none focus:ring-0 p-0 placeholder-neutral-300 dark:placeholder-neutral-850 dark:placeholder-neutral-800 transition-all hover:translate-x-1 focus:translate-x-1"
                placeholder="任务名称..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-black text-neutral-500 dark:text-gray-600 uppercase tracking-widest mb-1.5 flex items-center gap-2"><Clock size={10} /> 状态管理</label>
                <select 
                  value={task.status}
                  onChange={(e) => onUpdateTask(task.id, { status: e.target.value as any })}
                  className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-[11px] font-bold text-neutral-800 dark:text-gray-300 px-3 py-2.5 cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-600 focus:border-brand-500/50 appearance-none"
                >
                  <option value="inbox">📥 收件箱</option>
                  <option value="next">⚡ 下一步行动</option>
                  <option value="scheduled">📅 日程安排</option>
                  <option value="waiting">⏳ 等待中</option>
                  <option value="someday">💡 将来/也许</option>
                  <option value="done">✅ 已完成</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-neutral-505 dark:text-gray-600 uppercase tracking-widest mb-1.5 flex items-center gap-2"><Repeat size={10} /> 循环周期</label>
                <select 
                  value={task.recurrence || 'none'}
                  onChange={(e) => onUpdateTask(task.id, { recurrence: e.target.value as RecurrenceType })}
                  className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-[11px] font-bold text-neutral-800 dark:text-gray-300 px-3 py-2.5 cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-600 focus:border-brand-500/50 appearance-none"
                >
                  <option value="none">不重复</option>
                  <option value="daily">每日循环</option>
                  <option value="weekly">每周循环</option>
                  <option value="monthly">每月循环</option>
                </select>
              </div>
            </div>

            {task.recurrence && task.recurrence !== 'none' && (
              <div className="p-4 bg-brand-500/5 rounded-2xl border border-brand-500/10 space-y-3 shadow-inner">
                <div className="text-[10.5px] font-black text-brand-600 dark:text-brand-400 uppercase tracking-widest flex items-center gap-2">
                  <Repeat size={12} className="text-brand-500" /> 循环周期起止日期设置
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[9px] font-bold text-neutral-450 dark:text-gray-500 block mb-1">开始日期 (含自此起)</label>
                    <input 
                      type="date"
                      value={task.startDate ? format(new Date(task.startDate), 'yyyy-MM-dd') : ''}
                      onChange={(e) => {
                        const dateVal = e.target.value;
                        if (!dateVal) return;
                        const parsedDate = new Date(dateVal);
                        
                        let baseTime = '09:00';
                        if (task.startDate) {
                          baseTime = format(new Date(task.startDate), 'HH:mm');
                        }
                        const [hours, mins] = baseTime.split(':').map(Number);
                        parsedDate.setHours(hours, mins, 0, 0);
                        
                        let updatedEndDate = task.endDate;
                        if (task.startDate && task.endDate) {
                          const duration = new Date(task.endDate).getTime() - new Date(task.startDate).getTime();
                          updatedEndDate = new Date(parsedDate.getTime() + duration);
                        } else {
                          updatedEndDate = new Date(parsedDate.getTime() + 30 * 60 * 1000);
                        }

                        onUpdateTask(task.id, { 
                          startDate: parsedDate,
                          endDate: updatedEndDate
                        });
                      }}
                      className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-250 dark:border-neutral-800 rounded-xl text-xs font-bold text-neutral-800 dark:text-gray-300 px-3 py-2 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
                    />
                  </div>
                  
                  <div>
                    <label className="text-[9px] font-bold text-neutral-450 dark:text-gray-500 block mb-1">结束日期 (含至此止)</label>
                    <input 
                      type="date"
                      value={task.recurrenceEndDate ? format(new Date(task.recurrenceEndDate), 'yyyy-MM-dd') : ''}
                      onChange={(e) => {
                        const dateVal = e.target.value;
                        if (!dateVal) return;
                        const parsedDate = new Date(dateVal);
                        parsedDate.setHours(23, 59, 59, 999);
                        onUpdateTask(task.id, { recurrenceEndDate: parsedDate });
                      }}
                      className="w-full bg-neutral-100 dark:bg-neutral-900 border border-neutral-250 dark:border-neutral-800 rounded-xl text-xs font-bold text-neutral-800 dark:text-gray-300 px-3 py-2 cursor-pointer [color-scheme:light] dark:[color-scheme:dark]"
                    />
                  </div>
                </div>
                <div className="text-[9px] text-neutral-400 dark:text-gray-500 leading-normal">
                  设置周期范围后，系统会即时自动为您预生成所有相关的日程/时间块。
                </div>
              </div>
            )}

            <div>
              <label className="text-[10px] font-black text-neutral-500 dark:text-gray-600 uppercase tracking-widest mb-1.5 flex items-center gap-2"><Briefcase size={10} /> 所属项目</label>
              <select 
                value={task.projectId || ''}
                onChange={(e) => onUpdateTask(task.id, { projectId: e.target.value || undefined })}
                className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-[11px] font-bold text-neutral-800 dark:text-gray-300 px-4 py-2.5 cursor-pointer hover:border-neutral-300 dark:hover:border-neutral-600 focus:border-brand-500/50"
              >
                <option value="">(无项目)</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="bg-neutral-100 d-bg-neutral bg-neutral-50 dark:bg-neutral-800/30 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800/80 shadow-inner">
               <div className="flex justify-between items-center mb-4">
                  <label className="text-[10px] font-black text-neutral-500 dark:text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <History size={14} className="text-brand-500" /> 分段执行计划 (Sessions)
                  </label>
                  <button 
                    onClick={handleAddSession}
                    className="w-7 h-7 flex items-center justify-center bg-brand-500/10 text-brand-500 hover:bg-brand-500 hover:text-neutral-900 rounded-lg transition-all shadow-sm"
                    title="增加一个执行块"
                  >
                    <PlusCircle size={16} />
                  </button>
               </div>
               
               <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                  {allSessions.map((s, idx) => {
                    const isSelected = s.id === task.id;
                    const isParent = !s.parentTaskId;
                    return (
                      <div 
                        key={s.id} 
                        onClick={() => onSelectTask?.(s)}
                        className={`px-3 py-2.5 rounded-xl text-[10px] flex justify-between items-center transition-all duration-300 cursor-pointer ${
                          isSelected 
                            ? 'bg-brand-500/15 border border-brand-500/35 text-brand-700 dark:text-brand-400 font-extrabold shadow-sm filter saturate-120' 
                            : 'bg-white dark:bg-neutral-900/50 border border-neutral-150 dark:border-neutral-800/40 text-neutral-500 dark:text-gray-400 hover:border-brand-500/30 dark:hover:border-brand-500/40 hover:bg-neutral-50 dark:hover:bg-neutral-800/30 hover:scale-[1.01]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {isSelected ? (
                            <div className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse shrink-0" />
                          ) : (
                            <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${s.status === 'done' ? 'bg-neutral-400 dark:bg-neutral-600' : 'bg-brand-500/30'}`} />
                          )}
                          <span className={`uppercase font-bold tracking-tight ${isSelected ? 'text-brand-800 dark:text-brand-300' : ''}`}>
                            {isParent ? `🔥 原始主任务` : `⏰ 行动分段 ${idx + 1}`}
                            {s.status === 'done' && ' (已完成)'}
                          </span>
                        </div>
                        <span className="font-mono tracking-tighter opacity-90">{s.startDate ? format(new Date(s.startDate), 'MM/dd HH:mm') : '--/--'}</span>
                      </div>
                    );
                  })}
                  {allSessions.length === 0 && (
                    <div className="py-4 text-center border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl">
                      <p className="text-[10px] text-neutral-400 dark:text-gray-750 font-black uppercase tracking-widest">单次任务</p>
                    </div>
                  )}
               </div>
            </div>

            <div>
              <label className="text-[10px] font-black text-neutral-500 dark:text-gray-600 uppercase tracking-widest mb-1.5 flex items-center gap-2"><Calendar size={10} /> 执行时段 (Timebox)</label>
              <div className="flex items-center gap-3">
                <input 
                  type="time"
                  value={task.startDate ? format(new Date(task.startDate), 'HH:mm') : ''}
                  onClick={(e) => (e.currentTarget as any).showPicker?.()}
                  onChange={(e) => handleTimeChange('startDate', e.target.value)}
                  className="flex-1 bg-neutral-55 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-black text-neutral-850 dark:text-gray-300 px-4 py-3 cursor-pointer [color-scheme:light] dark:[color-scheme:dark] text-center focus:border-brand-500/50"
                />
                <ArrowRight size={14} className="text-neutral-405 dark:text-neutral-700 shrink-0" />
                <input 
                  type="time"
                  value={task.endDate ? format(new Date(task.endDate), 'HH:mm') : ''}
                  onClick={(e) => (e.currentTarget as any).showPicker?.()}
                  onChange={(e) => handleTimeChange('endDate', e.target.value)}
                  className="flex-1 bg-neutral-55 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl text-xs font-black text-neutral-850 dark:text-gray-300 px-4 py-3 cursor-pointer [color-scheme:light] dark:[color-scheme:dark] text-center focus:border-brand-500/50"
                />
              </div>
              {task.startDate && (
                <div className="mt-3 flex items-center justify-center gap-2 py-1.5 bg-neutral-50 dark:bg-neutral-800/20 rounded-lg border border-neutral-200 dark:border-neutral-800/40">
                   <span className="text-[9px] font-black text-neutral-500 dark:text-gray-600 uppercase tracking-widest">选定日期:</span>
                   <span className="text-[10px] font-black text-brand-600 dark:text-brand-400 font-mono tracking-tighter">{format(new Date(task.startDate), 'yyyy年 MM月 dd日')}</span>
                </div>
              )}
            </div>

            <div>
              <label className="text-[10px] font-black text-neutral-500 dark:text-gray-600 uppercase tracking-widest mb-1.5 block">备注与细节</label>
              {isEditingDesc ? (
                <textarea 
                  autoFocus
                  value={task.description || ''} 
                  onBlur={() => setIsEditingDesc(false)}
                  onChange={(e) => onUpdateTask(task.id, { description: e.target.value })} 
                  placeholder="详情..." 
                  rows={8} 
                  className="w-full mt-1 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-brand-500/50 rounded-2xl text-sm text-neutral-800 dark:text-gray-200 px-4 py-3 resize-none focus:outline-none focus:ring-4 focus:ring-brand-500/5 transition-all shadow-inner" 
                />
              ) : (
                <DescriptionView 
                  text={task.description || ''} 
                  onClick={() => setIsEditingDesc(true)} 
                />
              )}
            </div>

            <div className="pt-8 space-y-4">
               <div className="p-4 bg-neutral-50 dark:bg-neutral-800/30 rounded-2xl border border-neutral-200 dark:border-neutral-800/80">
                 <h4 className="flex items-center gap-2 text-brand-600 dark:text-brand-400 font-black text-[10px] uppercase tracking-widest mb-4"><Sparkles size={14} /> AI 任务拆解引擎</h4>
                 <button 
                  onClick={handleAIBreakdown} 
                  disabled={aiLoading} 
                  className="w-full flex items-center justify-center gap-3 py-3 px-5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-705 dark:text-gray-300 rounded-xl text-xs font-black uppercase tracking-widest transition-all border border-neutral-200 dark:border-neutral-700 active:scale-95 shadow-lg group disabled:opacity-50"
                 >
                   {aiLoading ? <span className="animate-pulse">正在生成...</span> : <><Bot size={16} className="text-brand-600 dark:text-brand-500 group-hover:scale-110" /> 智能分解为子任务</>}
                 </button>
               </div>
               
               {/* Fixed: Delete Task button with high visibility */}
               <button 
                onClick={() => onDeleteTask(task.id)}
                className="w-full flex items-center justify-center gap-3 py-4 px-6 bg-red-500/5 hover:bg-red-500/15 text-red-500 border border-red-500/20 rounded-2xl text-xs font-black uppercase tracking-widest transition-all hover:border-red-500/40 active:scale-95 group shadow-lg"
               >
                 <Trash2 size={16} className="group-hover:rotate-12 transition-transform" />
                 永久删除此任务
               </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default RightPanel;
