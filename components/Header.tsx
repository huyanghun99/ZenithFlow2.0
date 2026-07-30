
import React, { useRef, useState, useEffect } from 'react';
import { dbService } from '../services/db';
import { Download, Upload, Database as DBIcon, Settings, User, LogOut, ChevronDown, ShieldCheck, Play, Pause, RotateCcw, Timer } from 'lucide-react';
import SettingsModal from './SettingsModal';
import { AISettings } from '../types';

interface HeaderProps {
  onAddTask: (title: string) => void;
  aiSettings: AISettings;
  onUpdateSettings: (settings: AISettings) => void;
}

const Header: React.FC<HeaderProps> = ({ aiSettings, onUpdateSettings }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Pomodoro states
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isTimerOpen, setIsTimerOpen] = useState(false);
  const [presetDuration, setPresetDuration] = useState(25 * 60);

  const playTimerDoneSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); 
      oscillator.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.15);
      
      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.3);
    } catch (e) {
      console.warn("Failed to play notification audio:", e);
    }
  };

  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((time) => time - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      playTimerDoneSound();
      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (Notification.permission === 'granted') {
          new Notification("⏱️ 番茄钟时间到！", {
            body: "放松一下，喝杯水，准备下一次专注吧！",
          });
        } else if (Notification.permission !== 'denied') {
          Notification.requestPermission();
        }
      }
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const toggleTimer = () => setIsActive(!isActive);
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(presetDuration);
  };

  const selectPreset = (minutes: number) => {
    setIsActive(false);
    const secs = minutes * 60;
    setPresetDuration(secs);
    setTimeLeft(secs);
  };

  const adjustTime = (minutes: number) => {
    setTimeLeft((prev) => {
      const newVal = prev + minutes * 60;
      return newVal > 0 ? newVal : 5;
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleExport = () => {
    dbService.exportDatabaseFile();
    setIsMenuOpen(false);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
    setIsMenuOpen(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (confirm('导入新数据库将覆盖当前所有数据并刷新页面。建议先导出当前备份。确定继续吗？')) {
        await dbService.importDatabaseFile(file);
      }
    }
  };

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 z-50">
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={aiSettings}
        onSave={onUpdateSettings}
      />

      {/* Left: Branding */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-brand-400 flex items-center justify-center shadow-lg shadow-brand-500/20">
          <DBIcon size={18} className="text-neutral-900" />
        </div>
        <div>
          <h1 className="text-lg font-black tracking-tighter text-neutral-900 dark:text-white uppercase italic leading-none">ZenithFlow</h1>
          <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold tracking-widest uppercase mt-0.5">Workspace</p>
        </div>
      </div>

      {/* Center: Clean Space */}
      <div className="flex-1"></div>

      {/* Right: User Menu with DB Management */}
      <div className="flex items-center gap-4">
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={handleFileChange} 
          accept=".sqlite,.db" 
          className="hidden" 
        />
        
        {/* Pomodoro Timer button & absolute popup */}
        <div className="relative">
          <button 
            onClick={() => setIsTimerOpen(!isTimerOpen)}
            className={`flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full border transition-all duration-300 active:scale-95 ${
              isActive 
                ? 'bg-red-500/10 text-red-600 text-red-600 dark:text-red-400 border-red-500/30' 
                : isTimerOpen 
                  ? 'border-brand-500 bg-white dark:bg-neutral-800 ring-4 ring-brand-500/10 text-brand-600 dark:text-brand-400 shadow-xl' 
                  : 'bg-neutral-50 dark:bg-neutral-800/50 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300'
            }`}
          >
            <Timer size={14} className={isActive ? "text-red-500 animate-pulse" : "text-neutral-500"} />
            <span className="font-mono text-xs font-black tracking-tight leading-none pt-0.5">{formatTime(timeLeft)}</span>
          </button>

          {isTimerOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsTimerOpen(false)}></div>
              <div className="absolute right-0 mt-3 w-72 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-5 z-20 animate-in fade-in zoom-in-95 duration-200">
                <div className="flex flex-col items-center">
                  <div className="flex items-center justify-between w-full mb-3 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                    <span className="text-[10px] font-black text-neutral-500 dark:text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Timer size={12} className="text-red-500" /> 专注番茄钟 / Focus Timer
                    </span>
                  </div>

                  <div className="relative w-32 h-32 flex items-center justify-center mb-4 mt-2">
                    <svg className="absolute w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                       <circle cx="60" cy="60" r="54" className="stroke-neutral-100 dark:stroke-neutral-800" strokeWidth="5.5" fill="none" />
                       <circle 
                          cx="60" cy="60" r="54" stroke="#DC2626" strokeWidth="5.5" fill="none" 
                          strokeDasharray={339}
                          strokeDashoffset={339 - (339 * timeLeft) / presetDuration}
                          className="transition-all duration-1000 ease-linear"
                          strokeLinecap="round"
                       />
                    </svg>
                    <div className="text-2xl font-mono font-black text-neutral-900 dark:text-white z-10 drop-shadow-[0_0_10px_rgba(255,255,255,0.15)]">
                      {formatTime(timeLeft)}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mb-4">
                    <button 
                      onClick={toggleTimer} 
                      className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${
                        isActive 
                          ? 'bg-amber-500 hover:bg-amber-400 text-white hover:scale-105 active:scale-95 shadow-amber-500/20' 
                          : 'bg-red-500 hover:bg-red-400 text-white shadow-red-500/20 hover:scale-105 active:scale-95'
                      }`}
                    >
                      {isActive ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
                    </button>
                    <button 
                      onClick={resetTimer} 
                      className="w-11 h-11 rounded-full bg-neutral-100 dark:bg-neutral-800 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all flex items-center justify-center hover:scale-105 active:scale-95 border border-neutral-200 dark:border-neutral-700"
                    >
                      <RotateCcw size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 w-full mb-3.5">
                    {[
                      { mins: 25, label: '专注 25m' },
                      { mins: 5, label: '短息 5m' },
                      { mins: 15, label: '长息 15m' },
                    ].map((preset) => (
                      <button
                        key={preset.mins}
                        onClick={() => selectPreset(preset.mins)}
                        className={`py-1.5 px-1 rounded-xl text-[10px] font-black border transition-all ${
                          presetDuration === preset.mins * 60
                            ? 'bg-red-500/15 text-red-650 dark:text-red-400 border-red-500/40 font-extrabold shadow-sm'
                            : 'bg-neutral-50 dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2 w-full">
                    <button
                      onClick={() => adjustTime(-1)}
                      className="flex-1 py-1.5 px-2 border rounded-xl text-[9px] font-bold text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 active:scale-95 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all"
                    >
                      -1 分钟
                    </button>
                    <button
                      onClick={() => adjustTime(1)}
                      className="flex-1 py-1.5 px-2 border rounded-xl text-[9px] font-bold text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 active:scale-95 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all"
                    >
                      +1 分钟
                    </button>
                    <button
                      onClick={() => adjustTime(5)}
                      className="flex-1 py-1.5 px-2 border rounded-xl text-[9px] font-bold text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 active:scale-95 hover:border-neutral-300 dark:hover:border-neutral-700 transition-all"
                    >
                      +5 分钟
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="relative">
          <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className={`flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-neutral-50 dark:bg-neutral-800/50 border transition-all duration-300 ${isMenuOpen ? 'border-brand-500 bg-white dark:bg-neutral-800 ring-4 ring-brand-500/10 shadow-xl' : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-500 hover:bg-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800'}`}
          >
            <div className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-700 flex items-center justify-center overflow-hidden border border-neutral-200 dark:border-neutral-600">
              <User size={16} className={isMenuOpen ? 'text-brand-400' : 'text-gray-400'} />
            </div>
            <div className="flex flex-col items-start mr-1">
              <span className="text-[10px] font-black text-neutral-700 dark:text-gray-300 uppercase leading-tight">Admin</span>
              <span className="text-[9px] text-gray-400 dark:text-gray-500 font-bold uppercase leading-tight">Local IDB</span>
            </div>
            <ChevronDown size={14} className={`text-gray-500 transition-transform duration-300 ${isMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {isMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsMenuOpen(false)}></div>
              <div className="absolute right-0 mt-3 w-64 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] py-2 z-20 animate-in fade-in zoom-in-95 duration-200">
                <div className="px-4 py-3 border-b border-neutral-100 dark:border-neutral-800 mb-1 flex items-center gap-3">
                   <div className="p-2 bg-brand-500/10 rounded-lg">
                      <ShieldCheck size={18} className="text-brand-500" />
                   </div>
                   <div>
                     <p className="text-xs font-black text-neutral-950 dark:text-white uppercase">本地数据引擎</p>
                     <p className="text-[10px] text-gray-500 font-bold">SQLite v3 (IndexedDB 备份)</p>
                   </div>
                </div>
                
                <div className="px-4 py-2 mt-2 text-[9px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-widest">系统设置</div>
                <button 
                  onClick={() => { setIsSettingsOpen(true); setIsMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-neutral-600 dark:text-gray-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors text-left"
                >
                  <Settings size={14} className="text-gray-550 dark:text-gray-500" />
                  <span>AI 智能助理配置</span>
                </button>

                <div className="h-px bg-neutral-100 dark:bg-neutral-800 my-2 mx-2"></div>
                
                <div className="px-4 py-3 text-[9px] font-black text-gray-400 dark:text-gray-600 uppercase tracking-widest">数据库备份/恢复</div>
                <button 
                  onClick={handleExport}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-neutral-600 dark:text-gray-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors text-left"
                >
                  <Download size={14} className="text-blue-500 dark:text-blue-400" />
                  <span>导出数据库备份 (.sqlite)</span>
                </button>

                <button 
                  onClick={handleImportClick}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-neutral-600 dark:text-gray-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors text-left"
                >
                  <Upload size={14} className="text-amber-500 dark:text-amber-400" />
                  <span>从文件恢复数据 (.sqlite)</span>
                </button>

                <div className="h-px bg-neutral-100 dark:bg-neutral-800 my-2 mx-2"></div>
                
                <button className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-red-500 hover:bg-red-500/5 transition-colors text-left">
                  <LogOut size={14} />
                  <span>退出系统</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
