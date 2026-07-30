import React from 'react';
import { X, AlertTriangle, Trash2, Info } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = '确定',
  cancelText = '取消',
  type = 'danger',
  onConfirm,
  onCancel
}) => {
  if (!isOpen) return null;

  const getIcon = () => {
    switch (type) {
      case 'danger':
        return (
          <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-2xl flex items-center justify-center border border-red-500/20 shadow-inner">
            <Trash2 size={24} />
          </div>
        );
      case 'warning':
        return (
          <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center border border-amber-500/20 shadow-inner">
            <AlertTriangle size={24} />
          </div>
        );
      case 'info':
      default:
        return (
          <div className="w-12 h-12 bg-brand-500/10 text-brand-500 rounded-2xl flex items-center justify-center border border-brand-500/20 shadow-inner">
            <Info size={24} />
          </div>
        );
    }
  };

  const getConfirmButtonClasses = () => {
    switch (type) {
      case 'danger':
        return 'bg-red-550 bg-red-500 hover:bg-red-600 focus:ring-red-500/30 text-white';
      case 'warning':
        return 'bg-amber-550 bg-amber-500 hover:bg-amber-600 focus:ring-amber-500/30 text-white';
      case 'info':
      default:
        return 'bg-brand-500 hover:bg-brand-400 focus:ring-brand-500/20 text-neutral-900';
    }
  };

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden transform transition-all scale-100 animate-in zoom-in-95 duration-200">
        
        <div className="p-6 pb-4 flex items-start gap-4">
          {getIcon()}
          
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-black text-neutral-900 dark:text-white mb-1.5 leading-tight">
              {title}
            </h3>
            <p className="text-neutral-500 dark:text-gray-400 text-xs leading-relaxed font-semibold">
              {message}
            </p>
          </div>
          
          <button 
            onClick={onCancel} 
            className="text-gray-400 hover:text-neutral-700 dark:hover:text-white transition-colors p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-4 bg-neutral-50 dark:bg-neutral-800/30 flex gap-3 justify-end border-t border-neutral-100 dark:border-neutral-800/20">
          <button
            onClick={onCancel}
            className="px-4 py-2 bg-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs font-black uppercase tracking-wider text-neutral-500 hover:text-neutral-800 dark:hover:text-white transition-colors"
          >
            {cancelText}
          </button>
          
          <button
            onClick={() => {
              onConfirm();
              onCancel();
            }}
            className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg focus:outline-none focus:ring-4 ${getConfirmButtonClasses()}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
