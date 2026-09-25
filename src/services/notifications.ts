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
import { Platform } from 'react-native';
import { TaskItem, EventItem } from '../types';
import { toTimestamp } from '../utils/dateTime';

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
  // Android channel (lazy, one-time setup)
  // ---------------------------------------------------------------------------
  async ensureChannel(): Promise<string> {
    if (channelReady || Platform.OS !== 'android') return CHANNEL_ID;
    try {
      // Clean up legacy channels if present
      try {
        await notifee.deleteChannel('memory_reminders');
        await notifee.deleteChannel('memory_alarms_v1');
        await notifee.deleteChannel('memory_alarms_v2');
      } catch {
        /* ignore delete errors */
      }

      await notifee.createChannel({
        id: CHANNEL_ID,
        name: 'Memory Reminders & Alarms',
        importance: AndroidImportance.HIGH,
        sound: 'notification_sound',
        vibration: true,
      });
      channelReady = true;
    } catch {
      /* ignore channel creation errors */
    }
    return CHANNEL_ID;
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

  async requestPermissions(): Promise<boolean> {
    try {
      const settings = await notifee.requestPermission();
      return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
    } catch {
      return false;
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
      const channelId = await this.ensureChannel();
      const trigger: TimestampTrigger = { type: TriggerType.TIMESTAMP, timestamp };

      await notifee.createTriggerNotification(
        {
          id,
          title,
          body,
          android: {
            channelId,
            importance: AndroidImportance.HIGH,
            category: AndroidCategory.ALARM,
            fullScreenAction: { id: 'default' },
            sound: 'notification_sound',
            pressAction: { id: 'default' },
          },
          ios: {
            sound: 'notification_sound.wav',
            foregroundPresentationOptions: { banner: true, sound: true, badge: true },
          },
        },
        trigger,
      );
    } catch {
      /* ignore scheduling errors */
    }
  },
};
