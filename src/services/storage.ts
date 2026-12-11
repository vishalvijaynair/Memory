import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import {
  NoteItem,
  TaskItem,
  EventItem,
  GoalItem,
  AppSettings,
  AuthorInfo,
  Space,
  VaultSettings,
} from '../types';
import { NotificationService } from './notifications';
import { ItemsSyncService, ItemType, SyncSaveOptions } from './firebase/itemsSyncService';
import { AuthService } from './firebase/authService';
import { isFirebaseConfigured } from './firebase/firebaseConfig';
import { CircleCrypto } from './crypto/circleCrypto';
import colors from '../constants/colors';
import emojis from '../constants/emojis';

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
} as const;

const COLLECTION_KEYS: Record<ItemType, string> = {
  notes: STORAGE_KEYS.NOTES,
  tasks: STORAGE_KEYS.TASKS,
  events: STORAGE_KEYS.EVENTS,
  goals: STORAGE_KEYS.GOALS,
};

export const DEFAULT_PERSONAL_SPACE: Space = {
  id: 'personal',
  name: 'Local Note',
  type: 'personal',
  icon: emojis.LOCK,
  color: colors.SPACE_PERSONAL_GREEN,
  description: '100% offline • Stored only on this device',
  createdAt: 1700000000000,
};

export const DEFAULT_CLOUD_SPACE: Space = {
  id: 'cloud_personal',
  name: 'Cloud Notes',
  type: 'cloud_personal',
  icon: emojis.CLOUD,
  color: colors.SPACE_CLOUD_BLUE,
  description: 'Private memories backed up to your account',
  isEncrypted: true,
  createdAt: 1700000000001,
};

export const DEFAULT_SPACES: Space[] = [DEFAULT_PERSONAL_SPACE, DEFAULT_CLOUD_SPACE];

export const DEFAULT_VAULT_SETTINGS: VaultSettings = {
  isPinSet: false,
  autoLockMinutes: 1,
};

const DEFAULT_SETTINGS: AppSettings = {
  alarmSound: 'alarm.wav',
  notificationSound: 'notification_sound.wav',
  muteUntil: null,
  muteDuration: null,
};

function hashPin(pin: string, salt: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  const str = `${salt}_#MEM#_${pin}_vault`;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

type BaseItem = {
  id: string;
  spaceId?: string;
  title?: string;
  createdAt?: number;
  updatedAt?: number;
  createdBy?: AuthorInfo;
  updatedBy?: AuthorInfo;
};

const itemCaches: Record<ItemType, any[] | null> = {
  notes: null,
  tasks: null,
  events: null,
  goals: null,
};

let settingsCache: AppSettings | null = null;
let spacesCache: Space[] | null = null;
let activeSpaceIdCache: string = 'personal';
let vaultSettingsCache: VaultSettings | null = null;
let isVaultUnlockedInMemory: boolean = false;
let lastUnlockedTimestamp: number = 0;

const normalizeItem = <T extends BaseItem>(item: T): T =>
  item.spaceId ? item : { ...item, spaceId: 'personal' };

async function persistCollection<T extends BaseItem>(col: ItemType, items: T[]): Promise<void> {
  itemCaches[col] = items;
  await AsyncStorage.setItem(COLLECTION_KEYS[col], JSON.stringify(items));
  StorageService.notifyListeners();
}

function syncItemNotification(col: ItemType, item: BaseItem): void {
  if (col === 'tasks') NotificationService.scheduleTask(item as unknown as TaskItem);
  else if (col === 'events') NotificationService.scheduleEvent(item as unknown as EventItem);
}

function cancelItemNotification(col: ItemType, id: string): void {
  if (col === 'tasks') NotificationService.cancel(`task-${id}`);
  else if (col === 'events') NotificationService.cancel(`event-${id}`);
}

async function replaceLocalItem<T extends BaseItem>(
  col: ItemType,
  matchId: string,
  nextItem: T
): Promise<void> {
  const current = await loadCollection<T>(col);
  const exists = current.some((x) => x.id === matchId);
  const updated = exists
    ? current.map((x) => (x.id === matchId ? nextItem : x))
    : [nextItem, ...current];
  await persistCollection(col, updated);
  syncItemNotification(col, nextItem);
}

async function removeLocalItem(col: ItemType, id: string): Promise<void> {
  const current = await loadCollection<BaseItem>(col);
  const updated = current.filter((x) => x.id !== id);
  await persistCollection(col, updated);
  cancelItemNotification(col, id);
}

async function syncSharedItem<T extends BaseItem>(
  col: ItemType,
  item: T,
  options?: SyncSaveOptions
): Promise<void> {
  if (!item.spaceId || item.spaceId === 'personal') return;
  try {
    const user = await AuthService.ensureAuthenticated();
    const res = await ItemsSyncService.syncSaveItem(item.spaceId, col, item, user, options);

    if (res.status === 'saved') {
      const current = await loadCollection<T>(col);
      const updated = current.map((x) =>
        x.id === item.id ? { ...x, updatedAt: res.updatedAt } : x
      );
      itemCaches[col] = updated;
      await AsyncStorage.setItem(COLLECTION_KEYS[col], JSON.stringify(updated));
      return;
    }

    if (res.status === 'deleted') {
      if (options?.mergeOnlyFields) {
        await removeLocalItem(col, item.id);
        return;
      }

      Alert.alert(
        'Item Deleted in Circle',
        `Another member deleted "${item.title || 'this item'}" while you were editing it. Save your changes as a new item or discard?`,
        [
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              removeLocalItem(col, item.id);
            },
          },
          {
            text: 'Save as New',
            onPress: async () => {
              const now = Date.now();
              const cloned: T = {
                ...item,
                id: now.toString(),
                createdAt: now,
                updatedAt: now,
                createdBy: { id: user.uid, name: user.displayName },
                updatedBy: undefined,
              };
              cancelItemNotification(col, item.id);
              await replaceLocalItem(col, item.id, cloned);
              await ItemsSyncService.syncSaveItem(cloned.spaceId!, col, cloned, user);
            },
          },
        ]
      );
      return;
    }

    if (res.status === 'conflict') {
      Alert.alert(
        `Updated by ${res.editorName}`,
        `${res.editorName} edited "${item.title || 'this item'}" while you had it open. Which version do you want to keep?`,
        [
          {
            text: 'Load Theirs',
            onPress: () => {
              replaceLocalItem(col, item.id, res.remoteItem);
            },
          },
          {
            text: 'Keep Mine',
            onPress: async () => {
              const forced: T = {
                ...res.remoteItem,
                ...item,
                createdBy: res.remoteItem.createdBy || item.createdBy,
                updatedAt: Date.now(),
              };
              await replaceLocalItem(col, item.id, forced);
              await ItemsSyncService.syncSaveItem(forced.spaceId!, col, forced, user);
            },
          },
        ]
      );
    }
  } catch (err) {
    console.warn(`[StorageService] Failed syncing ${col} to Firebase:`, err);
  }
}

async function purgeOrphanedItems(validSpaces: Space[]): Promise<void> {
  const validIds = new Set(validSpaces.map((s) => s.id));
  let changed = false;
  for (const col of ['notes', 'tasks', 'events', 'goals'] as ItemType[]) {
    const current = await loadCollection<BaseItem>(col);
    const removed = current.filter((item) => !validIds.has(item.spaceId || 'personal'));
    if (removed.length > 0) {
      const kept = current.filter((item) => validIds.has(item.spaceId || 'personal'));
      itemCaches[col] = kept;
      await AsyncStorage.setItem(COLLECTION_KEYS[col], JSON.stringify(kept)).catch(() => {});
      if (col === 'tasks') {
        removed.forEach((t) => NotificationService.cancel(`task-${t.id}`));
      } else if (col === 'events') {
        removed.forEach((e) => NotificationService.cancel(`event-${e.id}`));
      }
      changed = true;
    }
  }
  if (changed) StorageService.notifyListeners();
}

async function loadCollection<T extends BaseItem>(col: ItemType): Promise<T[]> {
  if (itemCaches[col] !== null) return itemCaches[col] as T[];
  try {
    const raw = await AsyncStorage.getItem(COLLECTION_KEYS[col]);
    const parsed: T[] = raw ? JSON.parse(raw) : [];
    const cleaned = parsed.filter((i) => !i.id.startsWith('seed-')).map(normalizeItem);
    itemCaches[col] = cleaned;
    return cleaned;
  } catch (e) {
    console.error(`Failed to get ${col}`, e);
    itemCaches[col] = [];
    return [];
  }
}

async function upsertCollectionItem<T extends BaseItem>(
  col: ItemType,
  item: T,
  options?: SyncSaveOptions
): Promise<T[]> {
  try {
    const current = await loadCollection<T>(col);
    const idx = current.findIndex((x) => x.id === item.id);
    const mergedItem = idx >= 0 ? { ...current[idx], ...item, updatedAt: Date.now() } : item;
    const updated =
      idx >= 0 ? current.map((x, i) => (i === idx ? mergedItem : x)) : [mergedItem, ...current];
    itemCaches[col] = updated;
    await AsyncStorage.setItem(COLLECTION_KEYS[col], JSON.stringify(updated));
    StorageService.notifyListeners();
    syncSharedItem(col, mergedItem, options);
    return updated;
  } catch (e) {
    console.error(`Failed to save ${col}`, e);
    return (itemCaches[col] as T[]) || [];
  }
}

async function deleteCollectionItem<T extends BaseItem>(
  col: ItemType,
  id: string,
  onAfter?: (deleted?: T) => void
): Promise<T[]> {
  try {
    const current = await loadCollection<T>(col);
    const target = current.find((x) => x.id === id);
    const updated = current.filter((x) => x.id !== id);
    itemCaches[col] = updated;
    await AsyncStorage.setItem(COLLECTION_KEYS[col], JSON.stringify(updated));
    StorageService.notifyListeners();
    onAfter?.(target);
    if (target?.spaceId && target.spaceId !== 'personal') {
      AuthService.getCurrentUser().then((user) => {
        ItemsSyncService.syncDeleteItem(target.spaceId!, col, id, user?.uid);
      });
    }
    return updated;
  } catch (e) {
    console.error(`Failed to delete ${col}`, e);
    return (itemCaches[col] as T[]) || [];
  }
}

export const StorageService = {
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

  async mergeRemoteCollection(spaceId: string, col: ItemType, remoteItems: any[]): Promise<void> {
    if (spaceId === 'personal') return;
    const current = await loadCollection(col);
    const others = current.filter((item) => (item.spaceId || 'personal') !== spaceId);
    const updated = [...remoteItems, ...others];
    itemCaches[col] = updated;
    await AsyncStorage.setItem(COLLECTION_KEYS[col], JSON.stringify(updated));
    this.notifyListeners();
  },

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
    await NotificationService.syncAll(tasks, events);
  },

  getNotesSync: (): NoteItem[] | null => itemCaches.notes,
  getTasksSync: (): TaskItem[] | null => itemCaches.tasks,
  getEventsSync: (): EventItem[] | null => itemCaches.events,
  getGoalsSync: (): GoalItem[] | null => itemCaches.goals,
  getSpacesSync: (): Space[] => spacesCache || DEFAULT_SPACES,
  getActiveSpaceIdSync: (): string => activeSpaceIdCache || 'personal',
  getVaultSettingsSync: (): VaultSettings => vaultSettingsCache || DEFAULT_VAULT_SETTINGS,
  getSettingsSync: (): AppSettings => settingsCache || DEFAULT_SETTINGS,

  isVaultUnlockedSync(): boolean {
    const settings = this.getVaultSettingsSync();
    if (!settings.isPinSet) return true;
    if (settings.autoLockMinutes > 0 && lastUnlockedTimestamp > 0) {
      if (Date.now() - lastUnlockedTimestamp > settings.autoLockMinutes * 60 * 1000) {
        isVaultUnlockedInMemory = false;
      }
    }
    return isVaultUnlockedInMemory;
  },

  async clearAll(): Promise<void> {
    itemCaches.notes = [];
    itemCaches.tasks = [];
    itemCaches.events = [];
    itemCaches.goals = [];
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

  async clearCloudData(): Promise<void> {
    for (const col of ['notes', 'tasks', 'events', 'goals'] as ItemType[]) {
      const current = await loadCollection(col);
      const localOnly = current.filter((i) => (i.spaceId || 'personal') === 'personal');
      itemCaches[col] = localOnly;
      await AsyncStorage.setItem(COLLECTION_KEYS[col], JSON.stringify(localOnly));
    }
    spacesCache = DEFAULT_SPACES;
    await AsyncStorage.setItem(STORAGE_KEYS.SPACES, JSON.stringify(DEFAULT_SPACES));
    await CircleCrypto.clearKeyring();
    this.notifyListeners();
  },

  // SETTINGS
  async getSettings(): Promise<AppSettings> {
    if (settingsCache !== null) return settingsCache;
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SETTINGS);
      settingsCache = data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
      return settingsCache!;
    } catch {
      settingsCache = DEFAULT_SETTINGS;
      return DEFAULT_SETTINGS;
    }
  },

  async updateSettings(updates: Partial<AppSettings>): Promise<AppSettings> {
    const next = { ...(await this.getSettings()), ...updates };
    settingsCache = next;
    await AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next));
    return next;
  },

  // NOTES
  getNotes: () => loadCollection<NoteItem>('notes'),
  saveNote: (note: NoteItem, baseUpdatedAt?: number) =>
    upsertCollectionItem<NoteItem>('notes', note, {
      isEdit: baseUpdatedAt !== undefined,
      baseUpdatedAt,
    }),
  deleteNote: (id: string) => deleteCollectionItem<NoteItem>('notes', id),

  // TASKS
  getTasks: () => loadCollection<TaskItem>('tasks'),
  async saveTask(task: TaskItem, baseUpdatedAt?: number): Promise<TaskItem[]> {
    NotificationService.scheduleTask(task);
    return upsertCollectionItem<TaskItem>('tasks', task, {
      isEdit: baseUpdatedAt !== undefined,
      baseUpdatedAt,
    });
  },
  async toggleTask(id: string): Promise<TaskItem[]> {
    const current = await loadCollection<TaskItem>('tasks');
    const target = current.find((t) => t.id === id);
    if (!target) return current;
    const user =
      target.spaceId && target.spaceId !== 'personal' ? await AuthService.getCurrentUser() : null;
    const toggled: TaskItem = {
      ...target,
      completed: !target.completed,
      updatedAt: Date.now(),
      ...(user && !user.isAnonymous
        ? { updatedBy: { id: user.uid, name: user.displayName } }
        : {}),
    };
    if (toggled.completed) NotificationService.cancel(`task-${id}`);
    else NotificationService.scheduleTask(toggled);
    return upsertCollectionItem<TaskItem>('tasks', toggled, {
      isEdit: true,
      mergeOnlyFields: ['completed', 'updatedAt', 'updatedBy'],
    });
  },
  deleteTask: (id: string) =>
    deleteCollectionItem<TaskItem>('tasks', id, () => NotificationService.cancel(`task-${id}`)),

  // EVENTS
  getEvents: () => loadCollection<EventItem>('events'),
  async saveEvent(event: EventItem, baseUpdatedAt?: number): Promise<EventItem[]> {
    NotificationService.scheduleEvent(event);
    return upsertCollectionItem<EventItem>('events', event, {
      isEdit: baseUpdatedAt !== undefined,
      baseUpdatedAt,
    });
  },
  deleteEvent: (id: string) =>
    deleteCollectionItem<EventItem>('events', id, () => NotificationService.cancel(`event-${id}`)),

  // GOALS
  getGoals: () => loadCollection<GoalItem>('goals'),
  saveGoal: (goal: GoalItem, baseUpdatedAt?: number) =>
    upsertCollectionItem<GoalItem>('goals', goal, {
      isEdit: baseUpdatedAt !== undefined,
      baseUpdatedAt,
    }),
  async updateGoalProgress(id: string, progress: number): Promise<GoalItem[]> {
    const current = await loadCollection<GoalItem>('goals');
    const target = current.find((g) => g.id === id);
    if (!target) return current;
    const user =
      target.spaceId && target.spaceId !== 'personal' ? await AuthService.getCurrentUser() : null;
    return upsertCollectionItem<GoalItem>(
      'goals',
      {
        ...target,
        progress: Math.min(100, Math.max(0, progress)),
        updatedAt: Date.now(),
        ...(user && !user.isAnonymous
          ? { updatedBy: { id: user.uid, name: user.displayName } }
          : {}),
      },
      {
        isEdit: true,
        mergeOnlyFields: ['progress', 'updatedAt', 'updatedBy'],
      }
    );
  },
  deleteGoal: (id: string) => deleteCollectionItem<GoalItem>('goals', id),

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
    await AsyncStorage.setItem(STORAGE_KEYS.LAST_NOTIF_PROMPT, timestamp.toString()).catch(() => {});
  },

  // SPACES MANAGEMENT
  async getSpaces(): Promise<Space[]> {
    if (spacesCache !== null) return spacesCache;
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.SPACES);
      if (data) {
        const parsed: Space[] = JSON.parse(data);
        const cleaned = parsed.filter(
          (s) =>
            !(
              (s.id === 'circle_family' || s.id === 'circle_friends') &&
              s.members?.some((m) => m.id === 'user_local')
            )
        );
        const result: Space[] = [
          DEFAULT_PERSONAL_SPACE,
          DEFAULT_CLOUD_SPACE,
          ...cleaned.filter((s) => s.id !== 'personal' && s.id !== 'cloud_personal'),
        ];
        spacesCache = result;
        if (result.length !== parsed.length) {
          await AsyncStorage.setItem(STORAGE_KEYS.SPACES, JSON.stringify(result));
        }
        await purgeOrphanedItems(result);
        return result;
      }
    } catch (e) {
      console.error('Failed to get spaces', e);
    }
    spacesCache = DEFAULT_SPACES;
    await AsyncStorage.setItem(STORAGE_KEYS.SPACES, JSON.stringify(DEFAULT_SPACES)).catch(() => {});
    await purgeOrphanedItems(DEFAULT_SPACES);
    return DEFAULT_SPACES;
  },

  async saveSpaces(spaces: Space[]): Promise<Space[]> {
    spacesCache = spaces;
    await AsyncStorage.setItem(STORAGE_KEYS.SPACES, JSON.stringify(spaces)).catch(() => {});
    await purgeOrphanedItems(spaces);
    return spaces;
  },

  async createSpace(spaceData: {
    name: string;
    icon: string;
    color: string;
    description?: string;
    password: string;
  }): Promise<Space> {
    const spaces = await this.getSpaces();
    const id = `circle_${Date.now()}`;
    const { salt, joinPasswordHash, masterKeyHex } = CircleCrypto.deriveSecret(spaceData.password);
    await CircleCrypto.saveCircleKey(id, masterKeyHex);

    const newSpace: Space = {
      id,
      name: spaceData.name,
      type: 'shared',
      icon: spaceData.icon,
      color: spaceData.color,
      description: spaceData.description,
      inviteCode: CircleCrypto.generateInviteCode(),
      salt,
      joinPasswordHash,
      isEncrypted: true,
      members: [{ id: 'user_local', name: 'You', isOwner: true, avatarColor: spaceData.color }],
      createdAt: Date.now(),
    };
    await this.saveSpaces([...spaces, newSpace]);
    return newSpace;
  },

  async joinSpaceWithCode(code: string, password: string): Promise<Space | null> {
    if (isFirebaseConfigured()) return null;
    const cleanCode = CircleCrypto.normalizeInviteCode(code);
    const spaces = await this.getSpaces();
    const existing = spaces.find((s) => s.inviteCode === cleanCode);
    if (!existing) throw new Error('No circle found with that invite code.');
    if (existing.salt && existing.joinPasswordHash) {
      const ok = CircleCrypto.verifyAndDerive(password, existing.salt, existing.joinPasswordHash);
      if (!ok) throw new Error('Incorrect circle password.');
    }
    return existing;
  },

  async deleteSpace(spaceId: string): Promise<Space[]> {
    if (spaceId === 'personal') return this.getSpaces();
    const updated = (await this.getSpaces()).filter((s) => s.id !== spaceId);
    await this.saveSpaces(updated);
    if (activeSpaceIdCache === spaceId) await this.setActiveSpaceId('personal');
    return updated;
  },

  async getActiveSpaceId(): Promise<string> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEYS.ACTIVE_SPACE_ID);
      activeSpaceIdCache = stored || 'personal';
      return activeSpaceIdCache;
    } catch {
      activeSpaceIdCache = 'personal';
      return 'personal';
    }
  },

  async setActiveSpaceId(id: string): Promise<void> {
    activeSpaceIdCache = id;
    await AsyncStorage.setItem(STORAGE_KEYS.ACTIVE_SPACE_ID, id).catch(() => {});
  },

  // VAULT & PIN SECURITY
  async getVaultSettings(): Promise<VaultSettings> {
    if (vaultSettingsCache !== null) return vaultSettingsCache;
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.VAULT_SETTINGS);
      vaultSettingsCache = data
        ? { ...DEFAULT_VAULT_SETTINGS, ...JSON.parse(data) }
        : DEFAULT_VAULT_SETTINGS;
      return vaultSettingsCache!;
    } catch {
      vaultSettingsCache = DEFAULT_VAULT_SETTINGS;
      return DEFAULT_VAULT_SETTINGS;
    }
  },

  async updateVaultSettings(updates: Partial<VaultSettings>): Promise<VaultSettings> {
    const updated = { ...(await this.getVaultSettings()), ...updates };
    vaultSettingsCache = updated;
    await AsyncStorage.setItem(STORAGE_KEYS.VAULT_SETTINGS, JSON.stringify(updated)).catch(() => {});
    return updated;
  },

  async setPin(pin: string, securityQuestion?: string, securityAnswer?: string): Promise<boolean> {
    try {
      const salt = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
      await this.updateVaultSettings({
        isPinSet: true,
        pinHash: hashPin(pin, salt),
        salt,
        securityQuestion: securityQuestion || undefined,
        securityAnswerHash: securityAnswer
          ? hashPin(securityAnswer.trim().toLowerCase(), salt)
          : undefined,
      });
      isVaultUnlockedInMemory = true;
      lastUnlockedTimestamp = Date.now();
      return true;
    } catch {
      return false;
    }
  },

  async verifyPin(pin: string): Promise<boolean> {
    try {
      const settings = await this.getVaultSettings();
      if (!settings.isPinSet || !settings.pinHash || !settings.salt) return true;
      const matches = hashPin(pin, settings.salt) === settings.pinHash;
      if (matches) {
        isVaultUnlockedInMemory = true;
        lastUnlockedTimestamp = Date.now();
      }
      return matches;
    } catch {
      return false;
    }
  },

  async verifySecurityAnswer(answer: string): Promise<boolean> {
    try {
      const settings = await this.getVaultSettings();
      if (!settings.securityAnswerHash || !settings.salt) return false;
      return hashPin(answer.trim().toLowerCase(), settings.salt) === settings.securityAnswerHash;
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
    } catch {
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
    if (isVaultUnlockedInMemory) lastUnlockedTimestamp = Date.now();
  },
};
