import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  NoteItem,
  TaskItem,
  EventItem,
  GoalItem,
  AppSettings,
  Space,
  VaultSettings,
} from '../types';
import { NotificationService } from './notifications';
import { ItemsSyncService } from './firebase/itemsSyncService';
import { AuthService } from './firebase/authService';

const STORAGE_KEYS = {
  NOTES: '@memory_notes',
  TASKS: '@memory_tasks',
  EVENTS: '@memory_events',
  GOALS: '@memory_goals',
  SETTINGS: '@memory_settings',
  LAST_NOTIF_PROMPT: '@memory_last_notif_prompt',
  SPACES: '@memory_spaces',
  ACTIVE_SPACE_ID: '@memory_active_space_id',
  VAULT_SETTINGS: '@memory_vault_settings',
};

export const DEFAULT_PERSONAL_SPACE: Space = {
  id: 'personal',
  name: 'Personal Space',
  type: 'personal',
  icon: '🔒',
  color: '#4ADE80',
  description: 'Private memory vault secured with PIN',
  createdAt: 1700000000000,
};

export const DEFAULT_SPACES: Space[] = [
  DEFAULT_PERSONAL_SPACE,
  {
    id: 'circle_family',
    name: 'Family Circle',
    type: 'shared',
    icon: '👨‍👩‍👧',
    color: '#60A5FA',
    description: 'Shared family memories, milestones & notes',
    inviteCode: 'FAM-2026',
    members: [
      { id: 'user_local', name: 'You', isOwner: true, avatarColor: '#4ADE80' },
      { id: 'member_mom', name: 'Mom', isOwner: false, avatarColor: '#F472B6' },
      { id: 'member_dad', name: 'Dad', isOwner: false, avatarColor: '#60A5FA' },
    ],
    createdAt: 1700000001000,
  },
  {
    id: 'circle_friends',
    name: 'Close Friends',
    type: 'shared',
    icon: '👥',
    color: '#F59E0B',
    description: 'Hangouts, trip goals & shared wishlists',
    inviteCode: 'FRN-7812',
    members: [
      { id: 'user_local', name: 'You', isOwner: true, avatarColor: '#4ADE80' },
      { id: 'member_alex', name: 'Alex', isOwner: false, avatarColor: '#A78BFA' },
    ],
    createdAt: 1700000002000,
  },
];

export const DEFAULT_VAULT_SETTINGS: VaultSettings = {
  isPinSet: false,
  autoLockMinutes: 1,
};

// Simple fast salted hash function for 4-digit PIN verification in local storage
function hashPin(pin: string, salt: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  const str = `${salt}_#MEM#_${pin}_vault`;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

// In-memory cache for instant zero-lag access
let notesCache: NoteItem[] | null = null;
let tasksCache: TaskItem[] | null = null;
let eventsCache: EventItem[] | null = null;
let goalsCache: GoalItem[] | null = null;
let settingsCache: AppSettings | null = null;
let spacesCache: Space[] | null = null;
let activeSpaceIdCache: string = 'personal';
let vaultSettingsCache: VaultSettings | null = null;
let isVaultUnlockedInMemory: boolean = false;
let lastUnlockedTimestamp: number = 0;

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

const ensureSpaceId = <T extends { spaceId?: string }>(item: T): T => {
  if (!item.spaceId) {
    return { ...item, spaceId: 'personal' };
  }
  return item;
};

export const StorageService = {
  // Listeners for real-time reactivity
  listeners: new Set<() => void>(),

  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  },

  notifyListeners(): void {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (err) {
        console.error('Storage listener error:', err);
      }
    });
  },

  async mergeRemoteItems(
    spaceId: string,
    payload: { notes?: NoteItem[]; tasks?: TaskItem[]; events?: EventItem[]; goals?: GoalItem[] }
  ): Promise<void> {
    if (spaceId === 'personal') return;

    if (payload.notes) {
      const current = await this.getNotes();
      const otherNotes = current.filter((n) => (n.spaceId || 'personal') !== spaceId);
      const updated = [...payload.notes, ...otherNotes];
      notesCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(updated));
    }

    if (payload.tasks) {
      const current = await this.getTasks();
      const otherTasks = current.filter((t) => (t.spaceId || 'personal') !== spaceId);
      const updated = [...payload.tasks, ...otherTasks];
      tasksCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(updated));
    }

    if (payload.events) {
      const current = await this.getEvents();
      const otherEvents = current.filter((e) => (e.spaceId || 'personal') !== spaceId);
      const updated = [...payload.events, ...otherEvents];
      eventsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));
    }

    if (payload.goals) {
      const current = await this.getGoals();
      const otherGoals = current.filter((g) => (g.spaceId || 'personal') !== spaceId);
      const updated = [...payload.goals, ...otherGoals];
      goalsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(updated));
    }

    this.notifyListeners();
  },

  // Preload all storage keys in parallel on startup
  async preloadAll(): Promise<void> {
    const [, tasks, events] = await Promise.all([
      this.getNotes(),
      this.getTasks(),
      this.getEvents(),
      this.getGoals(),
      this.getSettings(),
      this.getSpaces(),
      this.getActiveSpaceId(),
      this.getVaultSettings(),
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
  getSpacesSync(): Space[] {
    return spacesCache || DEFAULT_SPACES;
  },
  getActiveSpaceIdSync(): string {
    return activeSpaceIdCache || 'personal';
  },
  getVaultSettingsSync(): VaultSettings {
    return vaultSettingsCache || DEFAULT_VAULT_SETTINGS;
  },
  isVaultUnlockedSync(): boolean {
    const settings = this.getVaultSettingsSync();
    if (!settings.isPinSet) {
      return true; // No PIN configured = unlocked
    }
    // Check auto lock expiration
    if (settings.autoLockMinutes > 0 && lastUnlockedTimestamp > 0) {
      const elapsed = Date.now() - lastUnlockedTimestamp;
      if (elapsed > settings.autoLockMinutes * 60 * 1000) {
        isVaultUnlockedInMemory = false;
      }
    }
    return isVaultUnlockedInMemory;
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
        const cleaned = filterSeedItems(parsed).map(ensureSpaceId);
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
      this.notifyListeners();

      if (note.spaceId && note.spaceId !== 'personal') {
        AuthService.getCurrentUser().then((user) => {
          if (user) {
            ItemsSyncService.syncSaveItem(note.spaceId!, 'notes', note, user);
          }
        });
      }

      return updated;
    } catch (e) {
      console.error('Failed to save note', e);
      return notesCache || [];
    }
  },

  async deleteNote(id: string): Promise<NoteItem[]> {
    try {
      const current = await this.getNotes();
      const itemToDelete = current.find((n) => n.id === id);
      const updated = current.filter((n) => n.id !== id);
      notesCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(updated));
      this.notifyListeners();

      if (itemToDelete?.spaceId && itemToDelete.spaceId !== 'personal') {
        ItemsSyncService.syncDeleteItem(itemToDelete.spaceId, 'notes', id);
      }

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
        const cleaned = filterSeedItems(parsed).map(ensureSpaceId);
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
      this.notifyListeners();

      // Schedule or update notification alert
      NotificationService.scheduleTask(task);

      if (task.spaceId && task.spaceId !== 'personal') {
        AuthService.getCurrentUser().then((user) => {
          if (user) {
            ItemsSyncService.syncSaveItem(task.spaceId!, 'tasks', task, user);
          }
        });
      }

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
      this.notifyListeners();

      if (toggledTask) {
        if (toggledTask.completed) {
          NotificationService.cancel(`task-${id}`);
        } else {
          NotificationService.scheduleTask(toggledTask);
        }

        if (toggledTask.spaceId && toggledTask.spaceId !== 'personal') {
          AuthService.getCurrentUser().then((user) => {
            if (user) {
              ItemsSyncService.syncSaveItem(toggledTask!.spaceId!, 'tasks', toggledTask!, user);
            }
          });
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
      const itemToDelete = current.find((t) => t.id === id);
      const updated = current.filter((t) => t.id !== id);
      tasksCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(updated));
      this.notifyListeners();

      // Cancel any active notification
      NotificationService.cancel(`task-${id}`);

      if (itemToDelete?.spaceId && itemToDelete.spaceId !== 'personal') {
        ItemsSyncService.syncDeleteItem(itemToDelete.spaceId, 'tasks', id);
      }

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
        const cleaned = filterSeedItems(parsed).map(ensureSpaceId);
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
      this.notifyListeners();

      // Schedule or update notification alert
      NotificationService.scheduleEvent(event);

      if (event.spaceId && event.spaceId !== 'personal') {
        AuthService.getCurrentUser().then((user) => {
          if (user) {
            ItemsSyncService.syncSaveItem(event.spaceId!, 'events', event, user);
          }
        });
      }

      return updated;
    } catch (e) {
      console.error('Failed to save event', e);
      return eventsCache || [];
    }
  },

  async deleteEvent(id: string): Promise<EventItem[]> {
    try {
      const current = await this.getEvents();
      const itemToDelete = current.find((ev) => ev.id === id);
      const updated = current.filter((ev) => ev.id !== id);
      eventsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(updated));
      this.notifyListeners();

      // Cancel any active notification
      NotificationService.cancel(`event-${id}`);

      if (itemToDelete?.spaceId && itemToDelete.spaceId !== 'personal') {
        ItemsSyncService.syncDeleteItem(itemToDelete.spaceId, 'events', id);
      }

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
        const cleaned = filterSeedItems(parsed).map(ensureSpaceId);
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
      this.notifyListeners();

      if (goal.spaceId && goal.spaceId !== 'personal') {
        AuthService.getCurrentUser().then((user) => {
          if (user) {
            ItemsSyncService.syncSaveItem(goal.spaceId!, 'goals', goal, user);
          }
        });
      }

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
      this.notifyListeners();

      const targetGoal = updated.find((g) => g.id === id);
      if (targetGoal?.spaceId && targetGoal.spaceId !== 'personal') {
        AuthService.getCurrentUser().then((user) => {
          if (user) {
            ItemsSyncService.syncSaveItem(targetGoal.spaceId!, 'goals', targetGoal, user);
          }
        });
      }

      return updated;
    } catch (e) {
      console.error('Failed to update goal progress', e);
      return goalsCache || [];
    }
  },

  async deleteGoal(id: string): Promise<GoalItem[]> {
    try {
      const current = await this.getGoals();
      const itemToDelete = current.find((g) => g.id === id);
      const updated = current.filter((g) => g.id !== id);
      goalsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(updated));
      this.notifyListeners();

      if (itemToDelete?.spaceId && itemToDelete.spaceId !== 'personal') {
        ItemsSyncService.syncDeleteItem(itemToDelete.spaceId, 'goals', id);
      }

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

  // SPACES MANAGEMENT
  async getSpaces(): Promise<Space[]> {
    if (spacesCache !== null) {
      return spacesCache;
    }
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SPACES);
      if (data) {
        const parsed: Space[] = JSON.parse(data);
        const hasPersonal = parsed.some((s) => s.id === 'personal');
        const list = hasPersonal ? parsed : [DEFAULT_PERSONAL_SPACE, ...parsed];
        spacesCache = list;
        return list;
      }
      spacesCache = DEFAULT_SPACES;
      await AsyncStorage.setItem(STORAGE_KEYS.SPACES, JSON.stringify(DEFAULT_SPACES));
      return DEFAULT_SPACES;
    } catch (e) {
      console.error('Failed to get spaces', e);
      spacesCache = DEFAULT_SPACES;
      return DEFAULT_SPACES;
    }
  },

  async saveSpaces(spaces: Space[]): Promise<Space[]> {
    try {
      spacesCache = spaces;
      await AsyncStorage.setItem(STORAGE_KEYS.SPACES, JSON.stringify(spaces));
      return spaces;
    } catch (e) {
      console.error('Failed to save spaces', e);
      return spacesCache || DEFAULT_SPACES;
    }
  },

  async createSpace(spaceData: {
    name: string;
    icon: string;
    color: string;
    description?: string;
  }): Promise<Space> {
    const spaces = await this.getSpaces();
    const id = `circle_${Date.now()}`;
    const codeRand = Math.floor(1000 + Math.random() * 9000);
    const inviteCode = `${spaceData.name.replace(/[^a-zA-Z]/g, '').substring(0, 3).toUpperCase() || 'CIR'}-${codeRand}`;
    const newSpace: Space = {
      id,
      name: spaceData.name,
      type: 'shared',
      icon: spaceData.icon,
      color: spaceData.color,
      description: spaceData.description,
      inviteCode,
      members: [
        { id: 'user_local', name: 'You', isOwner: true, avatarColor: spaceData.color },
      ],
      createdAt: Date.now(),
    };
    const updated = [...spaces, newSpace];
    await this.saveSpaces(updated);
    return newSpace;
  },

  async joinSpaceWithCode(code: string): Promise<Space | null> {
    const cleanCode = code.trim().toUpperCase();
    const spaces = await this.getSpaces();
    const existing = spaces.find((s) => s.inviteCode === cleanCode);
    if (existing) {
      return existing;
    }
    // Simulate joining a shared circle from invite code
    const newCircle: Space = {
      id: `circle_${Date.now()}`,
      name: `Circle ${cleanCode}`,
      type: 'shared',
      icon: '🤝',
      color: '#38BDF8',
      description: `Joined via code ${cleanCode}`,
      inviteCode: cleanCode,
      members: [
        { id: 'member_inviter', name: 'Partner', isOwner: true, avatarColor: '#F472B6' },
        { id: 'user_local', name: 'You', isOwner: false, avatarColor: '#38BDF8' },
      ],
      createdAt: Date.now(),
    };
    await this.saveSpaces([...spaces, newCircle]);
    return newCircle;
  },

  async deleteSpace(spaceId: string): Promise<Space[]> {
    if (spaceId === 'personal') {
      return this.getSpaces();
    }
    const current = await this.getSpaces();
    const updated = current.filter((s) => s.id !== spaceId);
    await this.saveSpaces(updated);
    if (activeSpaceIdCache === spaceId) {
      await this.setActiveSpaceId('personal');
    }
    return updated;
  },

  async getActiveSpaceId(): Promise<string> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_SPACE_ID);
      if (stored) {
        activeSpaceIdCache = stored;
        return stored;
      }
      activeSpaceIdCache = 'personal';
      return 'personal';
    } catch {
      activeSpaceIdCache = 'personal';
      return 'personal';
    }
  },

  async setActiveSpaceId(id: string): Promise<void> {
    try {
      activeSpaceIdCache = id;
      await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_SPACE_ID, id);
    } catch (e) {
      console.error('Failed to set active space id', e);
    }
  },

  // VAULT & PIN SECURITY
  async getVaultSettings(): Promise<VaultSettings> {
    if (vaultSettingsCache !== null) {
      return vaultSettingsCache;
    }
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.VAULT_SETTINGS);
      if (data) {
        vaultSettingsCache = { ...DEFAULT_VAULT_SETTINGS, ...JSON.parse(data) };
        return vaultSettingsCache!;
      }
      vaultSettingsCache = DEFAULT_VAULT_SETTINGS;
      return DEFAULT_VAULT_SETTINGS;
    } catch (e) {
      console.error('Failed to get vault settings', e);
      vaultSettingsCache = DEFAULT_VAULT_SETTINGS;
      return DEFAULT_VAULT_SETTINGS;
    }
  },

  async updateVaultSettings(updates: Partial<VaultSettings>): Promise<VaultSettings> {
    try {
      const current = await this.getVaultSettings();
      const updated = { ...current, ...updates };
      vaultSettingsCache = updated;
      await AsyncStorage.setItem(STORAGE_KEYS.VAULT_SETTINGS, JSON.stringify(updated));
      return updated;
    } catch (e) {
      console.error('Failed to update vault settings', e);
      return vaultSettingsCache || DEFAULT_VAULT_SETTINGS;
    }
  },

  async setPin(
    pin: string,
    securityQuestion?: string,
    securityAnswer?: string
  ): Promise<boolean> {
    try {
      const salt = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      const pinHash = hashPin(pin, salt);
      let securityAnswerHash: string | undefined;
      if (securityAnswer) {
        securityAnswerHash = hashPin(securityAnswer.trim().toLowerCase(), salt);
      }
      await this.updateVaultSettings({
        isPinSet: true,
        pinHash,
        salt,
        securityQuestion: securityQuestion || undefined,
        securityAnswerHash,
      });
      isVaultUnlockedInMemory = true;
      lastUnlockedTimestamp = Date.now();
      return true;
    } catch (e) {
      console.error('Failed to set PIN', e);
      return false;
    }
  },

  async verifyPin(pin: string): Promise<boolean> {
    try {
      const settings = await this.getVaultSettings();
      if (!settings.isPinSet || !settings.pinHash || !settings.salt) {
        return true;
      }
      const calculated = hashPin(pin, settings.salt);
      const matches = calculated === settings.pinHash;
      if (matches) {
        isVaultUnlockedInMemory = true;
        lastUnlockedTimestamp = Date.now();
      }
      return matches;
    } catch (e) {
      console.error('Failed to verify PIN', e);
      return false;
    }
  },

  async verifySecurityAnswer(answer: string): Promise<boolean> {
    try {
      const settings = await this.getVaultSettings();
      if (!settings.securityAnswerHash || !settings.salt) {
        return false;
      }
      const calculated = hashPin(answer.trim().toLowerCase(), settings.salt);
      return calculated === settings.securityAnswerHash;
    } catch {
      return false;
    }
  },

  async removePin(): Promise<boolean> {
    try {
      await this.updateVaultSettings({
        isPinSet: false,
        pinHash: undefined,
        salt: undefined,
        securityQuestion: undefined,
        securityAnswerHash: undefined,
      });
      isVaultUnlockedInMemory = true;
      return true;
    } catch (e) {
      console.error('Failed to remove PIN', e);
      return false;
    }
  },

  unlockVault(pin: string): Promise<boolean> {
    return this.verifyPin(pin);
  },

  lockVault(): void {
    isVaultUnlockedInMemory = false;
    lastUnlockedTimestamp = 0;
  },

  recordVaultAccess(): void {
    if (isVaultUnlockedInMemory) {
      lastUnlockedTimestamp = Date.now();
    }
  },
};
