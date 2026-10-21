import AsyncStorage from '@react-native-async-storage/async-storage';
import { NoteItem, TaskItem, EventItem, GoalItem, AppSettings } from '../types';
import { NotificationService } from './notifications';

const STORAGE_KEYS = {
  NOTES: '@memory_notes',
  TASKS: '@memory_tasks',
  EVENTS: '@memory_events',
  GOALS: '@memory_goals',
  SETTINGS: '@memory_settings',
  LAST_NOTIF_PROMPT: '@memory_last_notif_prompt',
};

// In-memory cache for instant zero-lag access
let notesCache: NoteItem[] | null = null;
let tasksCache: TaskItem[] | null = null;
let eventsCache: EventItem[] | null = null;
let goalsCache: GoalItem[] | null = null;
let settingsCache: AppSettings | null = null;

const DEFAULT_SETTINGS: AppSettings = {
  alarmSound: 'alarm.wav',
  notificationSound: 'notification_sound.wav',
  muteUntil: null,
  muteDuration: null,
};

// Helper to filter out legacy seed items if any exist in storage
const filterSeedItems = <T extends { id: string }>(items: T[]): T[] => {
  return items.filter((item) => !item.id.startsWith('seed-'));
};

export const StorageService = {
  // Preload all storage keys in parallel on startup
  async preloadAll(): Promise<void> {
    const [, tasks, events] = await Promise.all([
      this.getNotes(),
      this.getTasks(),
      this.getEvents(),
      this.getGoals(),
      this.getSettings(),
    ]);

    // Align all scheduled notifications
    await NotificationService.syncAll(tasks, events);
  },

  // Synchronous cache getters
  getNotesSync(): NoteItem[] | null {
    return notesCache;
  },
  getTasksSync(): TaskItem[] | null {
    return tasksCache;
  },
  getEventsSync(): EventItem[] | null {
    return eventsCache;
  },
  getGoalsSync(): GoalItem[] | null {
    return goalsCache;
  },

  getSettingsSync(): AppSettings {
    return settingsCache || DEFAULT_SETTINGS;
  },

  // Clear all data (reset app storage)
  async clearAll(): Promise<void> {
    notesCache = [];
    tasksCache = [];
    eventsCache = [];
    goalsCache = [];
    settingsCache = DEFAULT_SETTINGS;
    await Promise.all([
      AsyncStorage.removeItem(STORAGE_KEYS.NOTES),
      AsyncStorage.removeItem(STORAGE_KEYS.TASKS),
      AsyncStorage.removeItem(STORAGE_KEYS.EVENTS),
      AsyncStorage.removeItem(STORAGE_KEYS.GOALS),
      AsyncStorage.removeItem(STORAGE_KEYS.SETTINGS),
      AsyncStorage.removeItem(STORAGE_KEYS.LAST_NOTIF_PROMPT),
    ]);
  },

  // SETTINGS
  async getSettings(): Promise<AppSettings> {
    if (settingsCache !== null) {
      return settingsCache;
    }
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) {
        settingsCache = { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
        return settingsCache!;
      }
      settingsCache = DEFAULT_SETTINGS;
      return DEFAULT_SETTINGS;
    } catch (e) {
      console.error('Failed to get settings', e);
      settingsCache = DEFAULT_SETTINGS;
      return DEFAULT_SETTINGS;
    }
  },

  async updateSettings(updates: Partial<AppSettings>): Promise<AppSettings> {
    try {
      const current = await this.getSettings();
      const nextSettings = { ...current, ...updates };
      settingsCache = nextSettings;
      await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(nextSettings));
      return nextSettings;
    } catch (e) {
      console.error('Failed to update settings', e);
      return settingsCache || DEFAULT_SETTINGS;
    }
  },

  // NOTES
  async getNotes(): Promise<NoteItem[]> {
    if (notesCache !== null) {
      return notesCache;
    }
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.NOTES);
      if (data) {
        const parsed: NoteItem[] = JSON.parse(data);
        const cleaned = filterSeedItems(parsed);
        notesCache = cleaned;
        return cleaned;
      }
      notesCache = [];
      return [];
    } catch (e) {
      console.error('Failed to get notes', e);
      notesCache = [];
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
      notesCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to save note', e);
      return notesCache || [];
    }
  },

  async deleteNote(id: string): Promise<NoteItem[]> {
    try {
      const current = await this.getNotes();
      const updated = current.filter((n) => n.id !== id);
      notesCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to delete note', e);
      return notesCache || [];
    }
  },

  // TASKS
  async getTasks(): Promise<TaskItem[]> {
    if (tasksCache !== null) {
      return tasksCache;
    }
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.TASKS);
      if (data) {
        const parsed: TaskItem[] = JSON.parse(data);
        const cleaned = filterSeedItems(parsed);
        tasksCache = cleaned;
        return cleaned;
      }
      tasksCache = [];
      return [];
    } catch (e) {
      console.error('Failed to get tasks', e);
      tasksCache = [];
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
      tasksCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(updated));

      // Schedule or update notification alert
      NotificationService.scheduleTask(task);

      return updated;
    } catch (e) {
      console.error('Failed to save task', e);
      return tasksCache || [];
    }
  },

  async toggleTask(id: string): Promise<TaskItem[]> {
    try {
      const current = await this.getTasks();
      let toggledTask: TaskItem | undefined;
      const updated = current.map((t) => {
        if (t.id === id) {
          toggledTask = { ...t, completed: !t.completed };
          return toggledTask;
        }
        return t;
      });
      tasksCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(updated));

      if (toggledTask) {
        if (toggledTask.completed) {
          NotificationService.cancel(`task-${id}`);
        } else {
          NotificationService.scheduleTask(toggledTask);
        }
      }

      return updated;
    } catch (e) {
      console.error('Failed to toggle task', e);
      return tasksCache || [];
    }
  },

  async deleteTask(id: string): Promise<TaskItem[]> {
    try {
      const current = await this.getTasks();
      const updated = current.filter((t) => t.id !== id);
      tasksCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(updated));

      // Cancel any active notification
      NotificationService.cancel(`task-${id}`);

      return updated;
    } catch (e) {
      console.error('Failed to delete task', e);
      return tasksCache || [];
    }
  },

  // EVENTS
  async getEvents(): Promise<EventItem[]> {
    if (eventsCache !== null) {
      return eventsCache;
    }
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.EVENTS);
      if (data) {
        const parsed: EventItem[] = JSON.parse(data);
        const cleaned = filterSeedItems(parsed);
        eventsCache = cleaned;
        return cleaned;
      }
      eventsCache = [];
      return [];
    } catch (e) {
      console.error('Failed to get events', e);
      eventsCache = [];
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
      eventsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));

      // Schedule or update notification alert
      NotificationService.scheduleEvent(event);

      return updated;
    } catch (e) {
      console.error('Failed to save event', e);
      return eventsCache || [];
    }
  },

  async deleteEvent(id: string): Promise<EventItem[]> {
    try {
      const current = await this.getEvents();
      const updated = current.filter((ev) => ev.id !== id);
      eventsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));

      // Cancel any active notification
      NotificationService.cancel(`event-${id}`);

      return updated;
    } catch (e) {
      console.error('Failed to delete event', e);
      return eventsCache || [];
    }
  },

  // GOALS
  async getGoals(): Promise<GoalItem[]> {
    if (goalsCache !== null) {
      return goalsCache;
    }
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.GOALS);
      if (data) {
        const parsed: GoalItem[] = JSON.parse(data);
        const cleaned = filterSeedItems(parsed);
        goalsCache = cleaned;
        return cleaned;
      }
      goalsCache = [];
      return [];
    } catch (e) {
      console.error('Failed to get goals', e);
      goalsCache = [];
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
      goalsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to save goal', e);
      return goalsCache || [];
    }
  },

  async updateGoalProgress(id: string, progress: number): Promise<GoalItem[]> {
    try {
      const current = await this.getGoals();
      const updated = current.map((g) =>
        g.id === id ? { ...g, progress: Math.min(100, Math.max(0, progress)) } : g
      );
      goalsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to update goal progress', e);
      return goalsCache || [];
    }
  },

  async deleteGoal(id: string): Promise<GoalItem[]> {
    try {
      const current = await this.getGoals();
      const updated = current.filter((g) => g.id !== id);
      goalsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to delete goal', e);
      return goalsCache || [];
    }
  },

  // NOTIFICATION PERMISSION PROMPT TIMING
  async getLastNotificationPromptTime(): Promise<number | null> {
    try {
      const val = await AsyncStorage.getItem(STORAGE_KEYS.LAST_NOTIF_PROMPT);
      return val ? parseInt(val, 10) : null;
    } catch {
      return null;
    }
  },

  async setLastNotificationPromptTime(timestamp: number): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_NOTIF_PROMPT, timestamp.toString());
    } catch {
      /* ignore */
    }
  },
};
