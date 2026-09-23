import AsyncStorage from '@react-native-async-storage/async-storage';
import { NoteItem, TaskItem, EventItem, GoalItem } from '../types';

const STORAGE_KEYS = {
  NOTES: '@memory_notes',
  TASKS: '@memory_tasks',
  EVENTS: '@memory_events',
  GOALS: '@memory_goals',
};

// Initial Seed Data if empty so the user sees beautiful examples immediately
const SEED_NOTES: NoteItem[] = [
  {
    id: 'seed-note-1',
    title: 'Project Memory Ideas',
    content: 'Remember what matters. Manage your time. Keep it offline-first and simple with 3D aesthetic cards.',
    createdAt: Date.now() - 3600000 * 4,
    updatedAt: Date.now() - 3600000 * 4,
  },
];

const SEED_TASKS: TaskItem[] = [
  {
    id: 'seed-task-1',
    title: 'Buy groceries for dinner',
    description: 'Milk, bread, tomatoes, fresh basil',
    completed: false,
    dueDate: 'Today at 6:00 PM',
    hasReminder: true,
    createdAt: Date.now() - 3600000 * 2,
  },
  {
    id: 'seed-task-2',
    title: 'Review weekly goals',
    completed: true,
    createdAt: Date.now() - 3600000 * 8,
  },
];

const SEED_EVENTS: EventItem[] = [
  {
    id: 'seed-event-1',
    title: 'Family Dinner',
    location: 'Downtown Bistro',
    date: 'Tomorrow',
    time: '7:30 PM',
    notes: 'Table booked for 4 people',
    createdAt: Date.now() - 3600000 * 5,
  },
];

const SEED_GOALS: GoalItem[] = [
  {
    id: 'seed-goal-1',
    title: 'Run a 10K Marathon',
    description: 'Train consistently 3 times a week',
    targetDate: 'Dec 2026',
    progress: 45,
    milestones: [
      { id: 'm1', title: 'Run 3km without stopping', completed: true },
      { id: 'm2', title: 'Complete 5km under 30 mins', completed: true },
      { id: 'm3', title: 'Complete 8km trial run', completed: false },
    ],
    createdAt: Date.now() - 3600000 * 12,
  },
];

export const StorageService = {
  // NOTES
  async getNotes(): Promise<NoteItem[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.NOTES);
      if (data) {
        return JSON.parse(data);
      }
      await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(SEED_NOTES));
      return SEED_NOTES;
    } catch (e) {
      console.error('Failed to get notes', e);
      return [];
    }
  },

  async saveNote(note: NoteItem): Promise<NoteItem[]> {
    try {
      const current = await this.getNotes();
      const existingIndex = current.findIndex((n) => n.id === note.id);
      let updated: NoteItem[];
      if (existingIndex >= 0) {
        updated = [...current];
        updated[existingIndex] = note;
      } else {
        updated = [note, ...current];
      }
      await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to save note', e);
      return [];
    }
  },

  async deleteNote(id: string): Promise<NoteItem[]> {
    try {
      const current = await this.getNotes();
      const updated = current.filter((n) => n.id !== id);
      await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to delete note', e);
      return [];
    }
  },

  // TASKS
  async getTasks(): Promise<TaskItem[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.TASKS);
      if (data) {
        return JSON.parse(data);
      }
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(SEED_TASKS));
      return SEED_TASKS;
    } catch (e) {
      console.error('Failed to get tasks', e);
      return [];
    }
  },

  async saveTask(task: TaskItem): Promise<TaskItem[]> {
    try {
      const current = await this.getTasks();
      const existingIndex = current.findIndex((t) => t.id === task.id);
      let updated: TaskItem[];
      if (existingIndex >= 0) {
        updated = [...current];
        updated[existingIndex] = task;
      } else {
        updated = [task, ...current];
      }
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to save task', e);
      return [];
    }
  },

  async toggleTask(id: string): Promise<TaskItem[]> {
    try {
      const current = await this.getTasks();
      const updated = current.map((t) =>
        t.id === id ? { ...t, completed: !t.completed } : t
      );
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to toggle task', e);
      return [];
    }
  },

  async deleteTask(id: string): Promise<TaskItem[]> {
    try {
      const current = await this.getTasks();
      const updated = current.filter((t) => t.id !== id);
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to delete task', e);
      return [];
    }
  },

  // EVENTS
  async getEvents(): Promise<EventItem[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.EVENTS);
      if (data) {
        return JSON.parse(data);
      }
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(SEED_EVENTS));
      return SEED_EVENTS;
    } catch (e) {
      console.error('Failed to get events', e);
      return [];
    }
  },

  async saveEvent(event: EventItem): Promise<EventItem[]> {
    try {
      const current = await this.getEvents();
      const existingIndex = current.findIndex((ev) => ev.id === event.id);
      let updated: EventItem[];
      if (existingIndex >= 0) {
        updated = [...current];
        updated[existingIndex] = event;
      } else {
        updated = [event, ...current];
      }
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to save event', e);
      return [];
    }
  },

  async deleteEvent(id: string): Promise<EventItem[]> {
    try {
      const current = await this.getEvents();
      const updated = current.filter((ev) => ev.id !== id);
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to delete event', e);
      return [];
    }
  },

  // GOALS
  async getGoals(): Promise<GoalItem[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.GOALS);
      if (data) {
        return JSON.parse(data);
      }
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(SEED_GOALS));
      return SEED_GOALS;
    } catch (e) {
      console.error('Failed to get goals', e);
      return [];
    }
  },

  async saveGoal(goal: GoalItem): Promise<GoalItem[]> {
    try {
      const current = await this.getGoals();
      const existingIndex = current.findIndex((g) => g.id === goal.id);
      let updated: GoalItem[];
      if (existingIndex >= 0) {
        updated = [...current];
        updated[existingIndex] = goal;
      } else {
        updated = [goal, ...current];
      }
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to save goal', e);
      return [];
    }
  },

  async updateGoalProgress(id: string, progress: number): Promise<GoalItem[]> {
    try {
      const current = await this.getGoals();
      const updated = current.map((g) =>
        g.id === id ? { ...g, progress: Math.min(100, Math.max(0, progress)) } : g
      );
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to update goal progress', e);
      return [];
    }
  },

  async deleteGoal(id: string): Promise<GoalItem[]> {
    try {
      const current = await this.getGoals();
      const updated = current.filter((g) => g.id !== id);
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to delete goal', e);
      return [];
    }
  },
};
