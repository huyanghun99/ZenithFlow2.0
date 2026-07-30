import { Task, Project } from './types';
import { addHours } from 'date-fns';

const today = new Date();
today.setHours(0, 0, 0, 0);

export const INITIAL_PROJECTS: Project[] = [
  { id: 'p1', name: 'Website Refactor', color: '#22C55E', tasks: ['t2', 't3'] },
  { id: 'p2', name: 'Marketing Campaign', color: '#A3E635', tasks: [] },
  { id: 'p3', name: 'Personal', color: '#60A5FA', tasks: [] }
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 't1',
    title: 'Process Email Inbox',
    status: 'next',
    context: '@computer',
    estimatedDuration: 30,
    progress: 0,
    isAllDay: false,
    createdAt: new Date(),
    tags: []
  },
  {
    id: 't2',
    title: 'Design System Update',
    description: 'Update color palette and typography in Figma',
    status: 'scheduled',
    projectId: 'p1',
    startDate: addHours(today, 10),
    endDate: addHours(today, 12),
    estimatedDuration: 120,
    progress: 40,
    isAllDay: false,
    createdAt: new Date(),
    tags: ['design']
  },
  {
    id: 't3',
    title: 'Implement React Components',
    status: 'waiting',
    projectId: 'p1',
    estimatedDuration: 180,
    progress: 0,
    isAllDay: false,
    createdAt: new Date(),
    tags: ['dev'],
    dependencies: ['t2']
  },
  {
    id: 't4',
    title: 'Weekly Review',
    status: 'scheduled',
    startDate: addHours(today, 16),
    endDate: addHours(today, 17),
    estimatedDuration: 60,
    progress: 0,
    isAllDay: false,
    createdAt: new Date(),
    tags: ['gtd']
  }
];