
import React, { useState, useEffect } from 'react';
import { Task, Project, ViewMode, AISettings } from './types';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Workspace from './components/Workspace';
import RightPanel from './components/RightPanel';
import ConfirmModal from './components/ConfirmModal';
import { INITIAL_TASKS, INITIAL_PROJECTS } from './constants';
import { dbService } from './services/db';
import { Loader2, Database, AlertCircle, RefreshCw, HardDrive } from 'lucide-react';
import { addDays, addWeeks, addMonths } from 'date-fns';

const generateId = () => crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString() + Math.random());

const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [aiSettings, setAiSettings] = useState<AISettings>({ 
    model: 'gemini-3-flash-preview', 
    temperature: 1, 
    theme: 'dark' 
  });
  const [isLoading, setIsLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [view, setView] = useState<ViewMode>('calendar');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const init = async () => {
    setIsLoading(true);
    setInitError(null);
    try {
      await dbService.init();
      // Even if fallback is used, we proceed here without throwing
      const storedTasks = await dbService.getTasks();
      const storedProjects = await dbService.getProjects();
      const storedSettings = await dbService.getSettings();
      
      const mergedSettings = { ...aiSettings, ...storedSettings };
      setAiSettings(mergedSettings);
      
      // Sync theme with DOM
      if (mergedSettings.theme === 'light') {
        document.documentElement.classList.remove('dark');
      } else {
        document.documentElement.classList.add('dark');
      }

      if (storedTasks.length === 0 && storedProjects.length === 0) {
        // If empty (new DB or fresh LocalStorage), seed defaults
        for (const p of INITIAL_PROJECTS) await dbService.saveProject(p);
        for (const t of INITIAL_TASKS) await dbService.saveTask(t);
        setTasks(INITIAL_TASKS);
        setProjects(INITIAL_PROJECTS);
      } else {
        setTasks(storedTasks);
        setProjects(storedProjects);
      }
    } catch (error: any) {
      console.error("Database initialization failed", error);
      // Only reach here if both SQLite AND Fallback failed (unlikely)
      setInitError(error?.message || "存储引擎初始化失败，请尝试刷新。");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    init();
  }, []);

  const triggerSaveIndicator = () => {
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 800);
  };

  const addTask = async (title: string, overrides: Partial<Task> = {}) => {
    const newTask: Task = {
      id: generateId(),
      title: title || '新任务',
      status: 'inbox',
      estimatedDuration: 30,
      progress: 0,
      isAllDay: false,
      createdAt: new Date(),
      tags: [],
      ...overrides
    };
    const updatedTasks = [newTask, ...tasks];
    setTasks(updatedTasks);
    await dbService.saveTask(newTask);
    triggerSaveIndicator();
    return newTask;
  };

  const generateRecurrenceSeries = (
    parentTask: Task,
    recurrence: string,
    startDate: Date,
    recurrenceEndDate: Date
  ): Task[] => {
    if (!recurrence || recurrence === 'none') return [];
    const series: Task[] = [];
    let currentStart = new Date(startDate);
    
    let duration = 0;
    if (parentTask.endDate && parentTask.startDate) {
      duration = new Date(parentTask.endDate).getTime() - new Date(parentTask.startDate).getTime();
    } else {
      duration = (parentTask.estimatedDuration || 30) * 60 * 1000;
    }

    // Generate instances up to 100 max to keep application fluid
    for (let count = 0; count < 100; count++) {
      if (recurrence === 'daily') {
        currentStart = addDays(currentStart, 1);
      } else if (recurrence === 'weekly') {
        currentStart = addWeeks(currentStart, 1);
      } else if (recurrence === 'monthly') {
        currentStart = addMonths(currentStart, 1);
      } else {
        break;
      }

      // Midnight check to see if currentStart exceeds recurrenceEndDate
      const checkStart = new Date(currentStart);
      checkStart.setHours(0, 0, 0, 0);
      const checkEnd = new Date(recurrenceEndDate);
      checkEnd.setHours(23, 59, 59, 999);
      
      if (checkStart.getTime() > checkEnd.getTime()) {
        break;
      }

      const nextEnd = new Date(currentStart.getTime() + duration);

      const instance: Task = {
        id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `task_${Math.random().toString(36).substring(2, 9)}_${Date.now()}`,
        title: parentTask.title,
        description: parentTask.description,
        status: 'scheduled',
        projectId: parentTask.projectId,
        context: parentTask.context,
        startDate: new Date(currentStart),
        endDate: nextEnd,
        estimatedDuration: parentTask.estimatedDuration,
        isAllDay: parentTask.isAllDay,
        parentTaskId: parentTask.id,
        recurrence: 'none',
        createdAt: new Date(),
        tags: parentTask.tags || []
      };
      
      series.push(instance);
    }
    return series;
  };

  const updateTask = async (id: string, updates: Partial<Task>) => {
    const originalTask = tasks.find(t => t.id === id);
    if (!originalTask) return;

    const updatedParentTask = { ...originalTask, ...updates };

    let nextTasks = tasks.map(t => t.id === id ? updatedParentTask : t);
    const isParent = !updatedParentTask.parentTaskId;

    if (isParent) {
      const recurrenceChanged = updates.recurrence !== undefined || 
                                 updates.startDate !== undefined || 
                                 updates.endDate !== undefined ||
                                 updates.recurrenceEndDate !== undefined ||
                                 updates.title !== undefined ||
                                 updates.description !== undefined ||
                                 updates.projectId !== undefined ||
                                 updates.context !== undefined ||
                                 updates.estimatedDuration !== undefined ||
                                 updates.tags !== undefined;

      if (recurrenceChanged) {
        // Find and delete previous child tasks
        const childTasksToDelete = tasks.filter(t => t.parentTaskId === id);
        const childIdsToDelete = childTasksToDelete.map(t => t.id);

        nextTasks = nextTasks.filter(t => !childIdsToDelete.includes(t.id));

        for (const cid of childIdsToDelete) {
          await dbService.deleteTask(cid);
        }

        // Auto pre-generate series if setting has recurrence and dates
        if (updatedParentTask.recurrence && updatedParentTask.recurrence !== 'none' && updatedParentTask.startDate && updatedParentTask.recurrenceEndDate) {
          const newSeries = generateRecurrenceSeries(
            updatedParentTask,
            updatedParentTask.recurrence,
            updatedParentTask.startDate,
            updatedParentTask.recurrenceEndDate
          );

          nextTasks = [...nextTasks, ...newSeries];

          for (const nt of newSeries) {
            await dbService.saveTask(nt);
          }
        }
      }
    }

    setTasks(nextTasks);

    const matchSelected = nextTasks.find(t => t.id === selectedTask?.id);
    setSelectedTask(matchSelected || null);

    await dbService.saveTask(updatedParentTask);
    triggerSaveIndicator();
  };

  const deleteTask = async (id: string) => {
    const taskToDelete = tasks.find(t => t.id === id);
    if (!taskToDelete) return;

    const isChild = !!taskToDelete.parentTaskId;
    const promptMessage = isChild 
      ? '确定要永久删除当前选中的这一个循环/时间块实例吗？' 
      : '确定要永久删除此主任务及其所有循环/关联时间块吗？';

    setConfirmConfig({
      isOpen: true,
      title: '确认删除任务',
      message: promptMessage,
      confirmText: '确认删除',
      cancelText: '取消',
      type: 'danger',
      onConfirm: async () => {
        let relatedIds: string[] = [];
        if (isChild) {
          relatedIds = [id];
        } else {
          relatedIds = tasks
            .filter(t => t.parentTaskId === id || t.id === id)
            .map(t => t.id);
        }
        
        setTasks(prev => prev.filter(t => !relatedIds.includes(t.id)));
        if (selectedTask && relatedIds.includes(selectedTask.id)) setSelectedTask(null);
        
        for (const rid of relatedIds) {
          await dbService.deleteTask(rid);
        }
        triggerSaveIndicator();
      }
    });
  };

  const toggleTaskStatus = async (task: Task) => {
    const isBecomingDone = task.status !== 'done';
    const newStatus = isBecomingDone ? 'done' : 'next';
    
    await updateTask(task.id, { 
      status: newStatus, 
      progress: isBecomingDone ? 100 : 0 
    });
  };

  const addProject = async (name: string, color: string) => {
    const newProject: Project = {
      id: generateId(),
      name,
      color,
      tasks: [],
      isArchived: false
    };
    setProjects(prev => [...prev, newProject]);
    await dbService.saveProject(newProject);
    triggerSaveIndicator();
  };

  const updateProject = async (id: string, updates: Partial<Project>) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    const current = projects.find(p => p.id === id);
    if (current) {
      await dbService.saveProject({ ...current, ...updates });
      triggerSaveIndicator();
    }
  };

  const deleteProject = async (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: '确认删除项目',
      message: '确定要永久删除此项目吗？相关任务将变为未分类。',
      confirmText: '确认删除',
      cancelText: '取消',
      type: 'danger',
      onConfirm: async () => {
        setProjects(prev => prev.filter(p => p.id !== id));
        setTasks(prev => prev.map(t => t.projectId === id ? { ...t, projectId: undefined } : t));
        await dbService.deleteProject(id);
        triggerSaveIndicator();
      }
    });
  };

  const addSubtasks = async (subtaskTemplates: Partial<Task>[]) => {
    const createdTasks: Task[] = [];
    for (const template of subtaskTemplates) {
      const newTask: Task = {
        id: generateId(),
        title: template.title || '新子任务',
        status: template.status || 'next',
        estimatedDuration: 30,
        progress: 0,
        isAllDay: false,
        createdAt: new Date(),
        tags: [],
        ...template
      };
      createdTasks.push(newTask);
      await dbService.saveTask(newTask);
    }
    setTasks(prev => [...createdTasks, ...prev]);
    triggerSaveIndicator();
  };

  const handleUpdateSettings = async (s: AISettings) => {
    setAiSettings(s);
    if (s.theme === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    await dbService.saveSettings(s);
    triggerSaveIndicator();
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-white dark:bg-neutral-900 text-brand-500">
        <Loader2 className="animate-spin mb-4" size={48} />
        <div className="font-mono text-sm uppercase tracking-widest text-neutral-400">
          Loading Data Engine...
        </div>
      </div>
    );
  }

  if (initError) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-white dark:bg-neutral-900 px-6">
        <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-500 mb-6 border border-red-500/20">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-xl font-black text-neutral-900 dark:text-white mb-2 uppercase tracking-tight">初始化失败</h2>
        <p className="text-neutral-500 dark:text-neutral-400 text-sm text-center max-w-md mb-8 leading-relaxed font-medium">
          {initError}
        </p>
        <button 
          onClick={() => window.location.reload()}
          className="flex items-center gap-3 px-8 py-3 bg-neutral-900 dark:bg-brand-500 hover:opacity-90 text-white dark:text-neutral-900 font-black uppercase text-xs rounded-xl transition-all shadow-xl active:scale-95"
        >
          <RefreshCw size={16} />
          刷新页面
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-full bg-white dark:bg-neutral-900 text-neutral-900 dark:text-gray-300 overflow-hidden font-sans relative">
      {isSaving && (
        <div className="absolute top-4 right-4 z-[9999] bg-brand-500/10 border border-brand-500/30 text-brand-600 dark:text-brand-400 px-3 py-1 rounded-full text-[10px] font-bold uppercase flex items-center gap-2 backdrop-blur-md shadow-lg">
           <HardDrive size={12} />
           <span>数据已保存</span>
        </div>
      )}
      <Header 
        onAddTask={addTask} 
        aiSettings={aiSettings} 
        onUpdateSettings={handleUpdateSettings} 
      />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar 
          tasks={tasks} projects={projects} 
          onAddTask={addTask} onSelectTask={setSelectedTask} 
          onToggleStatus={toggleTaskStatus} 
          onAddProject={addProject} onUpdateProject={updateProject} onDeleteProject={deleteProject} 
        />
        <Workspace 
          view={view} onViewChange={setView} 
          tasks={tasks} projects={projects} 
          onTaskUpdate={updateTask} onSelectTask={setSelectedTask} 
          onAddTask={addTask} 
          onDeleteTask={deleteTask}
          onDuplicateTask={async (id, ov) => { 
            const original = tasks.find(t => t.id === id); 
            if (!original) return; 
            const copy = { ...original, id: generateId(), title: `${original.title} (副本)`, createdAt: new Date(), ...ov }; 
            setTasks([...tasks, copy]); 
            await dbService.saveTask(copy); 
            triggerSaveIndicator(); 
            return copy; 
          }} 
        />
        <RightPanel 
          task={selectedTask} tasks={tasks} projects={projects} 
          onUpdateTask={updateTask} onAddTask={addTask} 
          onDeleteTask={deleteTask}
          onAddSubtasks={addSubtasks} aiSettings={aiSettings} 
          onSelectTask={setSelectedTask}
        />
      </div>
      <ConfirmModal
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        confirmText={confirmConfig.confirmText}
        cancelText={confirmConfig.cancelText}
        type={confirmConfig.type}
        onConfirm={confirmConfig.onConfirm}
        onCancel={() => setConfirmConfig(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};

export default App;
