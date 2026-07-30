import React, { useState, useEffect } from 'react';
import { Project } from '../types';
import { X, Check } from 'lucide-react';

interface ProjectModalProps {
  project?: Project | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, color: string) => void;
}

const PRESET_COLORS = [
  '#22C55E', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', 
  '#EC4899', '#F43F5E', '#F59E0B', '#EAB308', '#71717A'
];

const ProjectModal: React.FC<ProjectModalProps> = ({ project, isOpen, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState(PRESET_COLORS[0]);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setColor(project.color);
    } else {
      setName('');
      setColor(PRESET_COLORS[0]);
    }
  }, [project, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (name.trim()) {
      onSave(name.trim(), color);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h3 className="text-lg font-bold text-neutral-900 dark:text-white">
            {project ? '编辑项目' : '新建项目'}
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-neutral-800 dark:hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-xs font-semibold text-neutral-500 dark:text-gray-500 uppercase tracking-wider mb-2">项目名称</label>
            <input
              autoFocus
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入项目名称..."
              className="w-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl px-4 py-3 text-neutral-800 dark:text-white focus:border-brand-500 focus:outline-none transition-all"
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-500 dark:text-gray-500 uppercase tracking-wider mb-3">标志颜色</label>
            <div className="flex flex-wrap gap-3">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full transition-all transform hover:scale-110 flex items-center justify-center ${
                    color === c ? 'ring-2 ring-neutral-400 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-neutral-900' : ''
                  }`}
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check size={14} className="text-white" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-neutral-50 dark:bg-neutral-800/30 flex gap-3 justify-end border-t border-neutral-100 dark:border-neutral-800/20">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-white transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={!name.trim()}
            className="px-6 py-2 bg-brand-500 hover:bg-brand-400 disabled:opacity-50 disabled:cursor-not-allowed text-neutral-900 font-bold rounded-xl transition-all shadow-lg shadow-brand-500/20"
          >
            保存项目
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectModal;