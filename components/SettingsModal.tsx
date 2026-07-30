
import React, { useState, useEffect } from 'react';
import { AISettings } from '../types';
import { X, Save, Bot, Zap, BrainCircuit, Info, Sun, Moon } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AISettings;
  onSave: (settings: AISettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  const [localSettings, setLocalSettings] = useState<AISettings>(settings);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-2 text-brand-500">
            <BrainCircuit size={20} />
            <h3 className="text-lg font-black text-neutral-800 dark:text-white tracking-tight uppercase">Workspace Config</h3>
          </div>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-600 dark:hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto custom-scrollbar">
          {/* Theme Section */}
          <div className="space-y-4">
            <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest flex items-center gap-2">
              视觉风格 / UI Theme
            </label>
            <div className="flex bg-neutral-100 dark:bg-neutral-800 p-1.5 rounded-2xl border border-neutral-200 dark:border-neutral-700">
              <button
                onClick={() => setLocalSettings({ ...localSettings, theme: 'light' })}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black transition-all ${localSettings.theme === 'light' ? 'bg-white text-brand-600 shadow-xl' : 'text-neutral-500 hover:text-neutral-700'}`}
              >
                <Sun size={16} /> 明亮模式
              </button>
              <button
                onClick={() => setLocalSettings({ ...localSettings, theme: 'dark' })}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-black transition-all ${localSettings.theme === 'dark' || !localSettings.theme ? 'bg-white dark:bg-neutral-700 text-brand-655 dark:text-brand-300 text-brand-600 dark:text-white shadow-xl' : 'text-neutral-500 dark:hover:text-neutral-300'}`}
              >
                <Moon size={16} /> 黑暗模式
              </button>
            </div>
          </div>

          {/* Model Selection */}
          <div className="space-y-4">
            <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest flex items-center gap-2">
              <Zap size={12} /> AI 核心模型标识 / Model Name
            </label>
            <input
              type="text"
              value={localSettings.model || ''}
              onChange={(e) => setLocalSettings({ ...localSettings, model: e.target.value })}
              placeholder="请输入模型标识，例如 deepseek-chat, gpt-4o 等"
              className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-2xl px-5 py-3.5 text-sm text-neutral-800 dark:text-neutral-200 focus:border-brand-500 focus:outline-none transition-all placeholder:text-neutral-400 dark:placeholder:text-neutral-600"
            />
            <div className="space-y-2">
              <span className="text-[10px] font-bold text-neutral-400 block uppercase tracking-wider">💡 快速载入核心预设模型：</span>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'gemini-3.5-flash', name: 'Gemini 3.5 Flash' },
                  { id: 'gemini-3.5-pro', name: 'Gemini 3.5 Pro' },
                  { id: 'deepseek-chat', name: 'DeepSeek Chat' },
                  { id: 'gpt-4o', name: 'GPT-4o' },
                  { id: 'claude-3-5-sonnet', name: 'Claude 3.5' }
                ].map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setLocalSettings({ ...localSettings, model: chip.id })}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                      localSettings.model === chip.id
                        ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/30 font-black'
                        : 'bg-neutral-50 dark:bg-neutral-800/50 text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    {chip.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Provider Settings */}
          <div className="space-y-6 pt-6 border-t border-dashed border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest block">
                自定义提供商 / Custom Provider (可选)
              </label>
              <span className="text-[9px] text-neutral-400 dark:text-neutral-500 font-bold bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-md">OpenAI 兼容协议</span>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 block uppercase tracking-wider">接口代理地址 / API Base URL</span>
                <input
                  type="text"
                  value={localSettings.baseUrl || ''}
                  onChange={(e) => setLocalSettings({ ...localSettings, baseUrl: e.target.value })}
                  placeholder="例如：https://api.deepseek.com/v1 (留空则默认使用 Gemini)"
                  className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-2xl px-5 py-3.5 text-xs text-neutral-800 dark:text-neutral-200 focus:border-brand-500 focus:outline-none transition-all placeholder:text-neutral-400 dark:placeholder:text-neutral-600"
                />
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 block uppercase tracking-wider">API 授权密钥 / API Key</span>
                <input
                  type="password"
                  value={localSettings.apiKey || ''}
                  onChange={(e) => setLocalSettings({ ...localSettings, apiKey: e.target.value })}
                  placeholder="请输入您的私有 API Key (留空默认使用系统内置 Gemini 密钥)"
                  className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-2xl px-5 py-3.5 text-xs text-neutral-800 dark:text-neutral-200 focus:border-brand-500 focus:outline-none transition-all placeholder:text-neutral-400 dark:placeholder:text-neutral-600"
                />
              </div>
            </div>

            <div className="bg-brand-500/5 dark:bg-brand-500/2 p-4 rounded-2xl border border-brand-500/10 text-[11px] leading-relaxed text-neutral-500 dark:text-neutral-400">
              💡 <strong>极速配置指南</strong>：如果您希望使用 DeepSeek、通义千问、Kimi 等服务，只需将 API Key 填入，Base URL 填入对应提供商接口（如 <code>https://api.deepseek.com/v1</code>），模型标识点击或输入对应名即可无缝切换！
            </div>
          </div>

          {/* System Instructions */}
          <div className="space-y-4">
            <label className="text-[10px] font-black text-neutral-500 uppercase tracking-widest flex items-center gap-2">
              <Bot size={12} /> AI 教练预设
            </label>
            <textarea
              value={localSettings.systemInstruction || ''}
              onChange={(e) => setLocalSettings({ ...localSettings, systemInstruction: e.target.value })}
              placeholder="例如：你是一位严厉的 GTD 专家..."
              className="w-full bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-2xl px-5 py-4 text-sm text-neutral-850 dark:text-neutral-200 focus:border-brand-500 focus:outline-none transition-all min-h-[120px] resize-none"
            />
          </div>
        </div>

        <div className="px-8 py-5 bg-neutral-50 dark:bg-neutral-800/50 border-t border-neutral-100 dark:border-neutral-800 flex gap-4 justify-end items-center">
          <button
            onClick={onClose}
            className="px-4 py-2 text-[10px] font-black uppercase text-neutral-400 hover:text-neutral-600 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-8 py-3 bg-brand-500 hover:bg-brand-400 text-neutral-900 font-black uppercase text-xs rounded-xl transition-all shadow-xl shadow-brand-500/10 active:scale-95"
          >
            <Save size={16} />
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
