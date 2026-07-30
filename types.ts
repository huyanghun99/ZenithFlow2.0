
export type TaskStatus = 'inbox' | 'next' | 'waiting' | 'scheduled' | 'done' | 'someday';

export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  
  // GTD Context
  context?: string; // e.g., @computer, @phone
  
  // Project Management (Gantt)
  projectId?: string;
  startDate?: Date; 
  endDate?: Date;
  dependencies?: string[]; // 前置任务ID
  progress: number; // 0-100
  
  // Timeboxing (Calendar)
  estimatedDuration: number; // minutes
  actualDuration?: number; // minutes
  isAllDay: boolean;

  // Multi-session & Recurrence
  parentTaskId?: string; // Links sessions of the same big task
  recurrence?: RecurrenceType;
  recurrenceEndDate?: Date; // End date of repeating cycle
  
  // Meta
  createdAt: Date;
  tags: string[];
}

export interface Project {
  id: string;
  name: string;
  color: string; // Hex code
  tasks: string[]; // Task IDs
  isArchived?: boolean;
}

export type ViewMode = 'calendar' | 'gantt' | 'kanban';

export interface AISettings {
  model: string;
  apiKey?: string;
  baseUrl?: string;
  systemInstruction?: string;
  temperature?: number;
  theme?: 'dark' | 'light';
}
