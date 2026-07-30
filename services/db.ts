
import initSqlJs from 'sql.js';
import { Task, Project, AISettings } from '../types';

let db: any = null;
let useFallback = false;

const DB_NAME = 'ZenithFlow_Persistent_Storage';
const STORE_NAME = 'sqlite_blobs';
const DB_KEY = 'zenith_main_sqlite';

// --- IndexedDB Helpers (For SQLite Backup) ---
const getIDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const saveToIDB = async (data: Uint8Array) => {
  try {
    const idb = await getIDB();
    const tx = idb.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(data, DB_KEY);
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => {
        idb.close();
        resolve(true);
      };
      tx.onerror = () => reject(tx.error);
    });
  } catch (e) {
    console.warn("Failed to save to IndexedDB", e);
  }
};

const loadFromIDB = async (): Promise<Uint8Array | null> => {
  try {
    const idb = await getIDB();
    const tx = idb.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).get(DB_KEY);
    return new Promise((resolve, reject) => {
      request.onsuccess = () => {
        idb.close();
        resolve(request.result || null);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    console.warn("Failed to load from IndexedDB", e);
    return null;
  }
};

// --- LocalStorage Helpers (Fallback Mode) ---
const LS_KEYS = {
  TASKS: 'zenith_tasks',
  PROJECTS: 'zenith_projects',
  SETTINGS: 'zenith_settings'
};

const ls = {
  get: <T>(key: string, defaultVal: T): T => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultVal;
    } catch {
      return defaultVal;
    }
  },
  set: (key: string, val: any) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      console.error("LocalStorage save failed", e);
    }
  }
};

export const dbService = {
  async init() {
    console.log("Initializing Database Service...");
    
    // Safety timeout: If SQLite takes too long (e.g. 3s), switch to fallback
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("SQLite init timeout")), 3000)
    );

    const initSqlitePromise = async () => {
      const wasmUrl = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.12.0/sql-wasm.wasm';
      const response = await fetch(wasmUrl);
      if (!response.ok) throw new Error("WASM fetch failed");
      const wasmBinary = await response.arrayBuffer();

      const initFn = typeof initSqlJs === 'function' ? initSqlJs : (initSqlJs as any).default;
      const SQL = await initFn({ wasmBinary });
      
      const savedData = await loadFromIDB();
      if (savedData) {
        try {
          db = new SQL.Database(savedData);
        } catch {
          db = new SQL.Database();
          this.createSchema();
        }
      } else {
        db = new SQL.Database();
        this.createSchema();
      }
      this.runMigrations();
    };

    try {
      await Promise.race([initSqlitePromise(), timeoutPromise]);
      console.log("SQLite initialized successfully");
    } catch (e) {
      console.warn("SQLite engine failed or timed out. Switching to LocalStorage fallback.", e);
      useFallback = true;
      // No schema creation needed for LocalStorage, uses JSON structure directly
    }
  },

  createSchema() {
    if (!db) return;
    db.run(`
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT,
        color TEXT,
        isArchived INTEGER DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT,
        description TEXT,
        status TEXT,
        context TEXT,
        projectId TEXT,
        startDate TEXT,
        endDate TEXT,
        dependencies TEXT,
        progress REAL,
        estimatedDuration INTEGER,
        isAllDay INTEGER,
        parentTaskId TEXT,
        recurrence TEXT,
        recurrenceEndDate TEXT,
        createdAt TEXT,
        tags TEXT
      );
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);
  },

  runMigrations() {
    if (!db) return;
    try {
      db.run("ALTER TABLE tasks ADD COLUMN parentTaskId TEXT;");
    } catch {}
    try {
      db.run("ALTER TABLE tasks ADD COLUMN recurrence TEXT;");
    } catch {}
    try {
      db.run("ALTER TABLE tasks ADD COLUMN recurrenceEndDate TEXT;");
    } catch {}
    try {
      db.run("CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);");
    } catch {}
  },

  async save() {
    if (useFallback) return; // LocalStorage saves immediately on operation
    if (!db) return;
    try {
      const data = db.export();
      await saveToIDB(data);
    } catch (e) {
      console.error("DB Export failed", e);
    }
  },

  exportDatabaseFile() {
    if (useFallback) {
      alert("当前处于轻量模式（LocalStorage），不支持导出 SQLite 数据库文件。");
      return;
    }
    if (!db) return;
    const data = db.export();
    const blob = new Blob([data], { type: 'application/x-sqlite3' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ZenithFlow_Backup_${new Date().toISOString().split('T')[0]}.sqlite`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async importDatabaseFile(file: File): Promise<void> {
    if (useFallback) {
       alert("当前环境不支持加载 SQLite 数据库。");
       return;
    }
    try {
      const buffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(buffer);
      
      const wasmUrl = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.12.0/sql-wasm.wasm';
      const wasmBinary = await fetch(wasmUrl).then(res => res.arrayBuffer());
      
      const initFn = typeof initSqlJs === 'function' ? initSqlJs : (initSqlJs as any).default;
      const SQL = await initFn({ wasmBinary });
      
      db = new SQL.Database(uint8Array);
      await this.save();
      window.location.reload();
    } catch (e) {
      alert(`导入失败: ${e instanceof Error ? e.message : String(e)}`);
    }
  },

  async getSettings(): Promise<AISettings> {
    const defaultSettings: AISettings = { model: 'gemini-3-flash-preview', temperature: 1, theme: 'dark' };
    
    if (useFallback) {
      return ls.get(LS_KEYS.SETTINGS, defaultSettings);
    }

    if (!db) return defaultSettings;
    try {
      const res = db.exec("SELECT value FROM settings WHERE key = 'ai_settings'");
      if (res.length === 0) return defaultSettings;
      return JSON.parse(res[0].values[0][0]);
    } catch {
      return defaultSettings;
    }
  },

  async saveSettings(settings: AISettings) {
    if (useFallback) {
      ls.set(LS_KEYS.SETTINGS, settings);
      return;
    }
    if (!db) return;
    db.run("INSERT OR REPLACE INTO settings (key, value) VALUES ('ai_settings', ?)", [JSON.stringify(settings)]);
    await this.save();
  },

  async getProjects(): Promise<Project[]> {
    if (useFallback) {
      return ls.get(LS_KEYS.PROJECTS, []);
    }
    if (!db) return [];
    try {
      const res = db.exec("SELECT * FROM projects");
      if (res.length === 0) return [];
      const columns = res[0].columns;
      return res[0].values.map((row: any[]) => {
        const p: any = {};
        columns.forEach((col: string, i: number) => {
          p[col] = col === 'isArchived' ? !!row[i] : row[i];
        });
        return p as Project;
      });
    } catch {
      return [];
    }
  },

  async saveProject(p: Project) {
    if (useFallback) {
      const projects = ls.get<Project[]>(LS_KEYS.PROJECTS, []);
      const idx = projects.findIndex(item => item.id === p.id);
      if (idx >= 0) projects[idx] = p;
      else projects.push(p);
      ls.set(LS_KEYS.PROJECTS, projects);
      return;
    }
    if (!db) return;
    db.run(
      "INSERT OR REPLACE INTO projects (id, name, color, isArchived) VALUES (?, ?, ?, ?)",
      [p.id, p.name, p.color, p.isArchived ? 1 : 0]
    );
    await this.save();
  },

  async deleteProject(id: string) {
    if (useFallback) {
      const projects = ls.get<Project[]>(LS_KEYS.PROJECTS, []);
      const tasks = ls.get<Task[]>(LS_KEYS.TASKS, []);
      ls.set(LS_KEYS.PROJECTS, projects.filter(p => p.id !== id));
      ls.set(LS_KEYS.TASKS, tasks.map(t => t.projectId === id ? { ...t, projectId: undefined } : t));
      return;
    }
    if (!db) return;
    db.run("DELETE FROM projects WHERE id = ?", [id]);
    db.run("UPDATE tasks SET projectId = NULL WHERE projectId = ?", [id]);
    await this.save();
  },

  async getTasks(): Promise<Task[]> {
    if (useFallback) {
      const tasks = ls.get<any[]>(LS_KEYS.TASKS, []);
      // Revive dates
      return tasks.map(t => ({
        ...t,
        startDate: t.startDate ? new Date(t.startDate) : undefined,
        endDate: t.endDate ? new Date(t.endDate) : undefined,
        recurrenceEndDate: t.recurrenceEndDate ? new Date(t.recurrenceEndDate) : undefined,
        createdAt: new Date(t.createdAt)
      }));
    }
    if (!db) return [];
    try {
      const res = db.exec("SELECT * FROM tasks");
      if (res.length === 0) return [];
      const columns = res[0].columns;
      return res[0].values.map((row: any[]) => {
        const t: any = {};
        columns.forEach((col: string, i: number) => {
          let val = row[i];
          if (col === 'startDate' || col === 'endDate' || col === 'recurrenceEndDate' || col === 'createdAt') {
            val = val ? new Date(val) : undefined;
          } else if (col === 'isAllDay') {
            val = !!val;
          } else if (col === 'dependencies' || col === 'tags') {
            val = val ? JSON.parse(val) : [];
          }
          t[col] = val;
        });
        return t as Task;
      });
    } catch {
      return [];
    }
  },

  async saveTask(t: Task) {
    if (useFallback) {
      const tasks = ls.get<Task[]>(LS_KEYS.TASKS, []);
      const idx = tasks.findIndex(item => item.id === t.id);
      if (idx >= 0) tasks[idx] = t;
      else tasks.push(t);
      ls.set(LS_KEYS.TASKS, tasks);
      return;
    }
    if (!db) return;
    db.run(
      `INSERT OR REPLACE INTO tasks 
      (id, title, description, status, context, projectId, startDate, endDate, dependencies, progress, estimatedDuration, isAllDay, parentTaskId, recurrence, recurrenceEndDate, createdAt, tags) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        t.id, 
        t.title, 
        t.description || null, 
        t.status, 
        t.context || null, 
        t.projectId || null, 
        t.startDate?.toISOString() || null, 
        t.endDate?.toISOString() || null, 
        JSON.stringify(t.dependencies || []), 
        t.progress, 
        t.estimatedDuration, 
        t.isAllDay ? 1 : 0, 
        t.parentTaskId || null,
        t.recurrence || 'none',
        t.recurrenceEndDate?.toISOString() || null,
        t.createdAt.toISOString(), 
        JSON.stringify(t.tags || [])
      ]
    );
    await this.save();
  },

  async deleteTask(id: string) {
    if (useFallback) {
      const tasks = ls.get<Task[]>(LS_KEYS.TASKS, []);
      ls.set(LS_KEYS.TASKS, tasks.filter(t => t.id !== id));
      return;
    }
    if (!db) return;
    db.run("DELETE FROM tasks WHERE id = ?", [id]);
    await this.save();
  }
};
