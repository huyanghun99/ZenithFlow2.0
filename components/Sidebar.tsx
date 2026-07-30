import React, { useState } from 'react';
import { Task, TaskStatus, Project } from '../types';
import { TaskCard } from './TaskCard';
import { Inbox, Layers, Archive, Calendar as CalendarIcon, Zap, FolderPlus, Trash2, Edit2, Archive as ArchiveIcon, Plus } from 'lucide-react';
import ProjectModal from './ProjectModal';

interface SidebarProps {
  tasks: Task[];
  projects: Project[];
  onAddTask: (title: string) => void;
  onSelectTask: (task: Task) => void;
  onToggleStatus: (task: Task) => void;
  onAddProject: (name: string, color: string) => void;
  onUpdateProject: (id: string, updates: Partial<Project>) => void;
  onDeleteProject: (id: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  tasks, projects, onAddTask, onSelectTask, onToggleStatus,
  onAddProject, onUpdateProject, onDeleteProject
}) => {
  const [filter, setFilter] = useState<TaskStatus | 'all' | string>('inbox');
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  
  // Project Modal State
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const handleQuickAdd = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && quickTaskTitle.trim()) {
      onAddTask(quickTaskTitle.trim());
      setQuickTaskTitle('');
    }
  };

  const handleOpenCreateProject = () => {
    setEditingProject(null);
    setIsProjectModalOpen(true);
  };

  const handleOpenEditProject = (p: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProject(p);
    setIsProjectModalOpen(true);
  };

  const handleSaveProject = (name: string, color: string) => {
    if (editingProject) {
      onUpdateProject(editingProject.id, { name, color });
    } else {
      onAddProject(name, color);
    }
  };

  const handleArchiveProject = (p: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateProject(p.id, { isArchived: !p.isArchived });
  };

  const filteredTasks = tasks.filter(t => {
    if (filter.startsWith('p_')) {
      return t.projectId === filter.substring(2) && t.status !== 'done';
    }
    if (filter === 'all') return t.status !== 'done';
    if (filter === 'inbox') return t.status === 'inbox';
    if (filter === 'next') return t.status === 'next';
    if (filter === 'waiting') return t.status === 'waiting';
    if (filter === 'someday') return t.status === 'someday';
    return t.status === filter;
  });

  const activeProjects = projects.filter(p => !p.isArchived);
  const archivedProjects = projects.filter(p => p.isArchived);

  const NavItem = ({ icon: Icon, label, value, count, active }: any) => (
    <button
      onClick={() => setFilter(value)}
      className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors ${
        active 
          ? 'bg-neutral-200 dark:bg-neutral-800 text-brand-600 dark:text-brand-300 font-bold' 
          : 'text-neutral-600 dark:text-gray-400 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-205/50 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50'
      }`}
    >
      <div className="flex items-center gap-2">
        <Icon size={16} />
        <span className="truncate">{label}</span>
      </div>
      {count > 0 && <span className="text-xs bg-neutral-200 dark:bg-neutral-900 px-1.5 py-0.5 rounded-full text-neutral-500 dark:text-gray-500 font-bold">{count}</span>}
    </button>
  );

  return (
    <aside className="w-[280px] flex flex-col h-full border-r border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 flex-shrink-0">
      <ProjectModal 
        isOpen={isProjectModalOpen}
        project={editingProject}
        onClose={() => setIsProjectModalOpen(false)}
        onSave={handleSaveProject}
      />

      {/* Sidebar Quick Add */}
      <div className="p-4 border-b border-neutral-200 dark:border-neutral-800">
        <div className="relative">
          <Plus size={14} className="absolute left-3 top-2.5 text-neutral-400 dark:text-gray-500" />
          <input
            type="text"
            value={quickTaskTitle}
            onChange={(e) => setQuickTaskTitle(e.target.value)}
            onKeyDown={handleQuickAdd}
            placeholder="快速收集任务..."
            className="w-full bg-white dark:bg-neutral-800 text-neutral-805 dark:text-gray-200 text-xs rounded-lg pl-9 pr-3 py-2 border border-neutral-200 dark:border-neutral-700/50 focus:border-brand-500/50 focus:outline-none transition-all placeholder-neutral-400 dark:placeholder-gray-650 shadow-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col pt-2">
        {/* Standard Lists */}
        <nav className="p-2 space-y-1">
          <NavItem icon={Inbox} label="收件箱" value="inbox" count={tasks.filter(t => t.status === 'inbox').length} active={filter === 'inbox'} />
          <NavItem icon={Zap} label="下一步行动" value="next" count={tasks.filter(t => t.status === 'next').length} active={filter === 'next'} />
          <NavItem icon={CalendarIcon} label="日程" value="scheduled" count={tasks.filter(t => t.status === 'scheduled').length} active={filter === 'scheduled'} />
          <NavItem icon={Layers} label="等待" value="waiting" count={tasks.filter(t => t.status === 'waiting').length} active={filter === 'waiting'} />
          <NavItem icon={Archive} label="将来/也许" value="someday" count={tasks.filter(t => t.status === 'someday').length} active={filter === 'someday'} />
        </nav>

        {/* Projects Section */}
        <div className="mt-4 px-2">
          <div className="flex items-center justify-between px-2 mb-2">
             <span className="text-xs font-semibold text-neutral-550 dark:text-gray-500 uppercase tracking-wider">项目</span>
             <button onClick={handleOpenCreateProject} className="text-neutral-500 hover:text-brand-500 dark:hover:text-brand-400 p-1 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded transition-colors" title="新建项目">
                <FolderPlus size={14} />
             </button>
          </div>
          
          <div className="space-y-0.5">
            {activeProjects.map(p => (
              <div 
                key={p.id}
                onClick={() => setFilter(`p_${p.id}`)}
                className={`group flex items-center justify-between px-3 py-1.5 rounded-md text-sm cursor-pointer transition-colors ${
                  filter === `p_${p.id}` 
                    ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold' 
                    : 'text-neutral-600 dark:text-gray-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50'
                }`}
              >
                 <div className="flex items-center gap-2 truncate">
                   <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: p.color }}></span>
                   <span className="truncate">{p.name}</span>
                 </div>
                 
                 <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                   <button onClick={(e) => handleOpenEditProject(p, e)} className="p-1 hover:text-brand-500 dark:hover:text-brand-300" title="编辑"><Edit2 size={12} /></button>
                   <button onClick={(e) => handleArchiveProject(p, e)} className="p-1 hover:text-amber-505 dark:hover:text-amber-300" title="归档"><ArchiveIcon size={12} /></button>
                   <button onClick={(e) => { e.stopPropagation(); onDeleteProject(p.id); }} className="p-1 hover:text-red-500 dark:hover:text-red-400" title="删除"><Trash2 size={12} /></button>
                 </div>
              </div>
            ))}
          </div>

          <button 
            onClick={() => setShowArchivedProjects(!showArchivedProjects)}
            className="w-full text-left px-3 py-2 mt-2 text-xs text-neutral-500 dark:text-gray-600 hover:text-neutral-700 dark:hover:text-gray-400 flex items-center gap-2"
          >
             {showArchivedProjects ? '隐藏已归档' : '显示已归档'}
          </button>

          {showArchivedProjects && (
            <div className="space-y-0.5 mt-1 opacity-60">
               {archivedProjects.map(p => (
                 <div key={p.id} className="flex items-center justify-between px-3 py-1.5 text-sm text-neutral-500 dark:text-gray-500">
                    <span className="truncate line-through">{p.name}</span>
                    <button onClick={(e) => handleArchiveProject(p, e)} className="p-1 hover:text-brand-505 dark:hover:text-amber-300" title="取消归档"><ArchiveIcon size={12} /></button>
                 </div>
               ))}
            </div>
          )}
        </div>
      </div>

      <div className="p-2 border-t border-neutral-200 dark:border-neutral-800 h-1/3 min-h-[150px] overflow-y-auto custom-scrollbar flex flex-col">
        <h3 className="text-xs font-semibold text-neutral-500 dark:text-gray-500 uppercase tracking-wider px-2 py-1 mb-1 sticky top-0 bg-neutral-50/90 dark:bg-neutral-900/90 backdrop-blur-sm z-10">
          {filter.startsWith('p_') ? projects.find(p => `p_${p.id}` === filter)?.name || '项目任务' : 
           filter === 'all' ? '所有活动任务' : 
           filter === 'inbox' ? '收件箱' :
           filter === 'next' ? '行动' :
           filter === 'scheduled' ? '日程' :
           filter === 'waiting' ? '等待' : '将来'}
        </h3>
        <div className="flex-1 space-y-2">
          {filteredTasks.length === 0 && (
            <div className="text-center py-4 text-neutral-400 dark:text-gray-600 text-xs italic">
              空空如也
            </div>
          )}
          {filteredTasks.map(task => {
            const project = projects.find(p => p.id === task.projectId);
            return (
              <TaskCard 
                key={task.id} 
                task={task} 
                projectColor={project?.color}
                projectName={project?.name}
                onSelect={onSelectTask} 
                onToggleStatus={onToggleStatus} 
                compact
              />
            );
          })}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
