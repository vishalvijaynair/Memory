export interface NoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  colorTag?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  dueDate?: string;
  dueTime?: string;
  hasReminder?: boolean;
  createdAt: number;
}

export interface EventItem {
  id: string;
  title: string;
  location?: string;
  date: string;
  time?: string;
  notes?: string;
  createdAt: number;
}

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  description?: string;
  targetDate?: string;
  progress: number; // 0 - 100
  milestones: GoalMilestone[];
  createdAt: number;
}

export type ScreenType = 'home' | 'notes' | 'tasks' | 'events' | 'goals';
export type FormType = 'none' | 'note' | 'task' | 'event' | 'goal';
