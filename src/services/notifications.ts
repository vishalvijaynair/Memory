/**
 * notifications.ts
 *
 * Responsible ONLY for scheduling and cancelling OS-level alarms via Notifee.
 *
 * - Date/time math  → src/utils/dateTime.ts
 * - UI reminders    → src/services/reminders.ts
 */

import notifee, {
  TriggerType,
  AndroidImportance,
  TimestampTrigger,
  AuthorizationStatus,
  AndroidCategory,
} from '@notifee/react-native';
import { Platform, Linking, PermissionsAndroid } from 'react-native';

export type PermissionPromptResult = 'granted' | 'denied' | 'blocked';
import { TaskItem, EventItem } from '../types';
import { toTimestamp } from '../utils/dateTime';
import { StorageService } from './storage';

// Bump version suffix whenever channel settings (sound, importance) need to change.
// Android channels are immutable after first creation.
const CHANNEL_ID = 'memory_alarms_v3';
let channelReady = false;
let pendingAlarmPayload: { id: string; title: string; body: string } | null = null;

export const NotificationService = {
  setPendingAlarm(alarm: { id: string; title: string; body: string } | null) {
    pendingAlarmPayload = alarm;
  },

  consumePendingAlarm(): { id: string; title: string; body: string } | null {
    const alarm = pendingAlarmPayload;
    pendingAlarmPayload = null;
    return alarm;
  },

  // ---------------------------------------------------------------------------
  // Android channel (lazy, setup per sound)
  // ---------------------------------------------------------------------------
  async ensureChannel(soundName: string, isSilent: boolean = false): Promise<string> {
    if (Platform.OS !== 'android') return 'default';
    
    // Android requires sound name without extension
    const soundNameNoExt = soundName.replace(/\.[^/.]+$/, "");
    const channelId = isSilent ? 'memory_silent_v1' : `memory_alarms_v4_${soundNameNoExt}`;

    try {
      await notifee.createChannel({
        id: channelId,
        name: isSilent ? 'Memory Silent Reminders' : 'Memory Reminders & Alarms',
        importance: isSilent ? AndroidImportance.LOW : AndroidImportance.HIGH,
        sound: isSilent ? undefined : soundNameNoExt,
        vibration: !isSilent,
      });
    } catch {
      /* ignore channel creation errors */
    }
    return channelId;
  },

  // ---------------------------------------------------------------------------
  // Permissions
  // ---------------------------------------------------------------------------
  async checkPermissions(): Promise<boolean> {
    try {
      const settings = await notifee.getNotificationSettings();
      return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
    } catch {
      return false;
    }
  },

  async getAuthorizationStatus(): Promise<AuthorizationStatus> {
    try {
      const settings = await notifee.getNotificationSettings();
      return settings.authorizationStatus;
    } catch {
      return AuthorizationStatus.DENIED;
    }
  },

  async requestPermissionsWithStatus(): Promise<PermissionPromptResult> {
    try {
      if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
        if (await this.checkPermissions()) return 'granted';
        const res = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
        );
        if (res === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
        if (res === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
        return 'denied';
      }

      const settings = await notifee.requestPermission();
      return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED
        ? 'granted'
        : 'blocked';
    } catch {
      return 'denied';
    }
  },

  async requestPermissions(): Promise<boolean> {
    return (await this.requestPermissionsWithStatus()) === 'granted';
  },

  async openSettings(): Promise<void> {
    try {
      if (Platform.OS === 'android') {
        await notifee.openNotificationSettings();
      } else {
        await Linking.openSettings();
      }
    } catch {
      try {
        await Linking.openSettings();
      } catch {
        /* ignore */
      }
    }
  },

  // ---------------------------------------------------------------------------
  // Scheduling
  // ---------------------------------------------------------------------------
  async scheduleTask(task: TaskItem): Promise<void> {
    const alertId = `task-${task.id}`;
    await this.cancel(alertId);

    if (task.completed || !task.hasReminder || !task.dueDate) return;

    const ts = toTimestamp(task.dueDate, task.dueTime);
    if (!ts || ts <= Date.now()) return;

    await this._schedule(
      alertId,
      task.title,
      task.dueTime ? `Task due at ${task.dueTime}` : 'Task is due today',
      ts,
    );
  },

  async scheduleEvent(event: EventItem): Promise<void> {
    const alertId = `event-${event.id}`;
    await this.cancel(alertId);

    if (!event.date) return;

    const ts = toTimestamp(event.date, event.time);
    if (!ts || ts <= Date.now()) return;

    await this._schedule(
      alertId,
      event.title,
      event.time ? `Event starts at ${event.time}` : 'Event scheduled for today',
      ts,
    );
  },

  async syncAll(tasks: TaskItem[], events: EventItem[]): Promise<void> {
    await notifee.cancelAllNotifications();
    await Promise.all([
      ...tasks.filter((t) => !t.completed && t.hasReminder && t.dueDate).map((t) => this.scheduleTask(t)),
      ...events.filter((e) => e.date).map((e) => this.scheduleEvent(e)),
    ]);
  },

  async cancel(alertId: string): Promise<void> {
    try {
      await notifee.cancelNotification(alertId);
    } catch {
      /* ignore cancel errors */
    }
  },

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------
  async _schedule(id: string, title: string, body: string, timestamp: number): Promise<void> {
    try {
      const settings = StorageService.getSettingsSync();
      const isMuted = settings.muteUntil !== null && timestamp < settings.muteUntil;
      const soundName = settings.notificationSound;
      
      const channelId = await this.ensureChannel(soundName, isMuted);
      const trigger: TimestampTrigger = { type: TriggerType.TIMESTAMP, timestamp };

      const soundNameNoExt = soundName.replace(/\.[^/.]+$/, "");

      await notifee.createTriggerNotification(
        {
          id,
          title,
          body,
          android: {
            channelId,
            importance: isMuted ? AndroidImportance.LOW : AndroidImportance.HIGH,
            category: AndroidCategory.ALARM,
            fullScreenAction: isMuted ? undefined : { id: 'default' },
            sound: isMuted ? undefined : soundNameNoExt,
            pressAction: { id: 'default' },
          },
          ios: {
            sound: isMuted ? undefined : soundName,
            foregroundPresentationOptions: { banner: true, sound: !isMuted, badge: true },
          },
        },
        trigger,
      );
    } catch {
      /* ignore scheduling errors */
    }
  },
};
