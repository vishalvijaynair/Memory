import AsyncStorage from '@react-native-async-storage/async-storage';
import { Vibration, Platform } from 'react-native';
import notifee, {
  TriggerType,
  AndroidImportance,
  TimestampTrigger,
  RepeatFrequency,
} from '@notifee/react-native';
import { TaskItem, EventItem } from '../types';

export interface ScheduledAlert {
  id: string;
  sourceId: string;
  type: 'task' | 'event' | 'goal';
  title: string;
  body: string;
  triggerTime: number; // Unix timestamp in ms
}

type NotificationListener = (alert: ScheduledAlert) => void;

const SCHEDULED_KEY = '@memory_scheduled_alerts';
const CHANNEL_ID = 'memory_reminders_channel';

// Active in-memory timers
const activeTimers: Map<string, ReturnType<typeof setTimeout>> = new Map();
const listeners: Set<NotificationListener> = new Set();
let channelCreated = false;

export const LocalNotificationScheduler = {
  // Ensure Android notification channel exists
  async ensureChannel(): Promise<string> {
    if (channelCreated || Platform.OS !== 'android') return CHANNEL_ID;
    try {
      await notifee.createChannel({
        id: CHANNEL_ID,
        name: 'Memory Reminders & Alarms',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        vibration: true,
      });
      channelCreated = true;
    } catch (e) {
      console.error('Failed to create notifee channel', e);
    }
    return CHANNEL_ID;
  },

  // Parse date "YYYY-MM-DD" and optional time "HH:MM" or "h:mm AM/PM" into Unix timestamp
  parseTriggerTime(dateStr?: string, timeStr?: string): number | null {
    if (!dateStr) return null;

    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return null;

      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);

      let hours = 9; // Default to 9:00 AM if no time specified
      let minutes = 0;

      if (timeStr) {
        const timeTrim = timeStr.trim();
        // Check for 12-hour format "1:30 PM"
        const isPM = /pm/i.test(timeTrim);
        const isAM = /am/i.test(timeTrim);
        const cleanTime = timeTrim.replace(/am|pm/gi, '').trim();
        const timeParts = cleanTime.split(':');

        if (timeParts.length >= 2) {
          let h = parseInt(timeParts[0], 10);
          const m = parseInt(timeParts[1], 10);

          if (isPM && h < 12) h += 12;
          if (isAM && h === 12) h = 0;

          hours = h;
          minutes = m;
        }
      }

      const target = new Date(year, month, day, hours, minutes, 0, 0);
      return target.getTime();
    } catch {
      return null;
    }
  },

  // Subscribe to in-app foreground notification alerts
  addListener(listener: NotificationListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  // Notify listeners when an alert fires
  triggerAlert(alert: ScheduledAlert): void {
    try {
      // Gentle double-pulse vibration pattern
      Vibration.vibrate([0, 200, 100, 200]);
    } catch {
      // Ignore if device vibration unsupported
    }

    listeners.forEach((listener) => {
      try {
        listener(alert);
      } catch (err) {
        console.error('Error in notification listener:', err);
      }
    });
  },

  // Schedule a Task reminder
  async scheduleTaskReminder(task: TaskItem): Promise<void> {
    const alertId = `task-${task.id}`;
    await this.cancelAlert(alertId);

    if (task.completed || !task.hasReminder || !task.dueDate) {
      return;
    }

    const triggerTime = this.parseTriggerTime(task.dueDate, task.dueTime);
    if (!triggerTime) return;

    const alert: ScheduledAlert = {
      id: alertId,
      sourceId: task.id,
      type: 'task',
      title: task.title,
      body: task.dueTime ? `Task due at ${task.dueTime}` : 'Task is due today',
      triggerTime,
    };

    await this.registerAlert(alert);
  },

  // Schedule an Event reminder
  async scheduleEventReminder(event: EventItem): Promise<void> {
    const alertId = `event-${event.id}`;
    await this.cancelAlert(alertId);

    if (!event.date) return;

    const triggerTime = this.parseTriggerTime(event.date, event.time);
    if (!triggerTime) return;

    const alert: ScheduledAlert = {
      id: alertId,
      sourceId: event.id,
      type: 'event',
      title: event.title,
      body: event.time ? `Event starts at ${event.time}` : 'Event scheduled for today',
      triggerTime,
    };

    await this.registerAlert(alert);
  },

  // Register an alert in native OS Notification Center + in-app storage
  async registerAlert(alert: ScheduledAlert): Promise<void> {
    const now = Date.now();
    const delay = alert.triggerTime - now;

    // Save to storage
    const stored = await this.getStoredAlerts();
    const filtered = stored.filter((a) => a.id !== alert.id);
    filtered.push(alert);
    await AsyncStorage.setItem(SCHEDULED_KEY, JSON.stringify(filtered));

    // 1. Native OS Lock-Screen / Background Trigger (Only for future dates)
    if (delay > 0) {
      try {
        const channelId = await this.ensureChannel();
        const trigger: TimestampTrigger = {
          type: TriggerType.TIMESTAMP,
          timestamp: alert.triggerTime,
        };

        await notifee.createTriggerNotification(
          {
            id: alert.id,
            title: alert.title,
            body: alert.body,
            android: {
              channelId,
              importance: AndroidImportance.HIGH,
              sound: 'default',
              pressAction: {
                id: 'default',
              },
            },
            ios: {
              sound: 'default',
              foregroundPresentationOptions: {
                banner: true,
                sound: true,
                badge: true,
              },
            },
          },
          trigger
        );
      } catch (e) {
        console.error('Failed to create native OS trigger notification', e);
      }
    }

    // 2. In-App Foreground Timer (fires if app is currently open)
    if (delay > 0 && delay < 2147483647) {
      const timer = setTimeout(() => {
        this.triggerAlert(alert);
        activeTimers.delete(alert.id);
      }, delay);
      activeTimers.set(alert.id, timer);
    }
  },

  // Cancel an alert by ID from native OS and memory
  async cancelAlert(alertId: string): Promise<void> {
    // 1. Cancel in-app timer
    const existing = activeTimers.get(alertId);
    if (existing) {
      clearTimeout(existing);
      activeTimers.delete(alertId);
    }

    // 2. Cancel native OS notification
    try {
      await notifee.cancelNotification(alertId);
    } catch {
      // Ignore
    }

    // 3. Remove from storage
    try {
      const stored = await this.getStoredAlerts();
      const updated = stored.filter((a) => a.id !== alertId);
      await AsyncStorage.setItem(SCHEDULED_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to cancel alert from storage', e);
    }
  },

  // Get stored alerts
  async getStoredAlerts(): Promise<ScheduledAlert[]> {
    try {
      const data = await AsyncStorage.getItem(SCHEDULED_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  // Re-align all alerts at startup
  async syncAllAlerts(tasks: TaskItem[], events: EventItem[]): Promise<void> {
    // Clear existing timers
    activeTimers.forEach((timer) => clearTimeout(timer));
    activeTimers.clear();

    // Re-schedule all active tasks and events
    for (const task of tasks) {
      if (!task.completed && task.hasReminder && task.dueDate) {
        await this.scheduleTaskReminder(task);
      }
    }

    for (const event of events) {
      if (event.date) {
        await this.scheduleEventReminder(event);
      }
    }
  },
};
