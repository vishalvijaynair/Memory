export interface NoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  colorTag?: string;
}

export type RepeatOption = 'None' | 'Daily' | 'Weekly' | 'Monthly';

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  dueDate?: string;
  dueTime?: string;
  hasReminder?: boolean;
  repeat?: RepeatOption;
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

export interface GoalItem {
  id: string;
  title: string;
  description?: string;
  targetDate?: string;
  createdAt: number;
}

export { SCREENS, Routes, FORMS } from '../constants/screens';
export type { ScreenType, FormType } from '../constants/screens';

export type ReminderCategory = 'overdue' | 'today' | 'upcoming';

export interface ReminderItem {
  id: string;
  sourceId: string;
  type: 'task' | 'event' | 'goal';
  title: string;
  subtitle: string;
  dateStr?: string;
  timeStr?: string;
  category: ReminderCategory;
  completed?: boolean;
}
