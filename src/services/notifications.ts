import notifee, {
  TriggerType,
  AndroidImportance,
  TimestampTrigger,
  AuthorizationStatus,
} from '@notifee/react-native';
import { Platform } from 'react-native';
import { StorageService } from './storage';
import { TaskItem, EventItem, GoalItem } from '../types';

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

const CHANNEL_ID = 'memory_reminders';
let channelInitialized = false;

export const NotificationService = {
  // ---------------------------------------------------------------------------
  // Android Channel Setup
  // ---------------------------------------------------------------------------
  async ensureChannel(): Promise<string> {
    if (channelInitialized || Platform.OS !== 'android') return CHANNEL_ID;
    try {
      await notifee.createChannel({
        id: CHANNEL_ID,
        name: 'Memory Reminders & Alarms',
        importance: AndroidImportance.HIGH,
        sound: 'default',
        vibration: true,
      });
      channelInitialized = true;
    } catch (e) {
      console.error('[NotificationService] Failed to create channel', e);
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
    } catch (e) {
      console.error('[NotificationService] Error checking permissions', e);
      return false;
    }
  },

  async requestPermissions(): Promise<boolean> {
    try {
      const settings = await notifee.requestPermission();
      return settings.authorizationStatus >= AuthorizationStatus.AUTHORIZED;
    } catch (e) {
      console.error('[NotificationService] Error requesting permissions', e);
      return false;
    }
  },

  // ---------------------------------------------------------------------------
  // Date & Trigger Parsers
  // ---------------------------------------------------------------------------
  parseTimestamp(dateStr?: string, timeStr?: string): number | null {
    if (!dateStr) return null;
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return null;

      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);

      let hours = 9;
      let minutes = 0;

      if (timeStr) {
        const clean = timeStr.trim();
        const isPM = /pm/i.test(clean);
        const isAM = /am/i.test(clean);
        const numParts = clean.replace(/am|pm/gi, '').trim().split(':');

        if (numParts.length >= 2) {
          let h = parseInt(numParts[0], 10);
          const m = parseInt(numParts[1], 10);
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

  getCategory(dateStr?: string): ReminderCategory {
    if (!dateStr) return 'upcoming';
    const todayStr = new Date().toISOString().split('T')[0];
    if (dateStr < todayStr) return 'overdue';
    if (dateStr === todayStr) return 'today';
    return 'upcoming';
  },

  formatDateLabel(dateStr?: string, timeStr?: string): string {
    if (!dateStr) return timeStr ? `At ${timeStr}` : '';
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    let datePart = dateStr;
    if (dateStr === todayStr) {
      datePart = 'Today';
    } else if (dateStr === tomorrowStr) {
      datePart = 'Tomorrow';
    } else {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
        datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
    }

    return timeStr ? `${datePart} at ${timeStr}` : datePart;
  },

  // ---------------------------------------------------------------------------
  // Native OS Scheduling & Cancellation
  // ---------------------------------------------------------------------------
  async scheduleTask(task: TaskItem): Promise<void> {
    const alertId = `task-${task.id}`;
    await this.cancel(alertId);

    if (task.completed || !task.hasReminder || !task.dueDate) return;

    const timestamp = this.parseTimestamp(task.dueDate, task.dueTime);
    if (!timestamp || timestamp <= Date.now()) return;

    await this.createTriggerNotification(
      alertId,
      task.title,
      task.dueTime ? `Task due at ${task.dueTime}` : 'Task is due today',
      timestamp
    );
  },

  async scheduleEvent(event: EventItem): Promise<void> {
    const alertId = `event-${event.id}`;
    await this.cancel(alertId);

    if (!event.date) return;

    const timestamp = this.parseTimestamp(event.date, event.time);
    if (!timestamp || timestamp <= Date.now()) return;

    await this.createTriggerNotification(
      alertId,
      event.title,
      event.time ? `Event starts at ${event.time}` : 'Event scheduled for today',
      timestamp
    );
  },

  async createTriggerNotification(
    id: string,
    title: string,
    body: string,
    timestamp: number
  ): Promise<void> {
    try {
      const channelId = await this.ensureChannel();
      const trigger: TimestampTrigger = {
        type: TriggerType.TIMESTAMP,
        timestamp,
      };

      await notifee.createTriggerNotification(
        {
          id,
          title,
          body,
          android: {
            channelId,
            importance: AndroidImportance.HIGH,
            sound: 'default',
            pressAction: { id: 'default' },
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
      console.error('[NotificationService] Failed to schedule notification', e);
    }
  },

  async cancel(alertId: string): Promise<void> {
    try {
      await notifee.cancelNotification(alertId);
    } catch (e) {
      console.error('[NotificationService] Failed to cancel notification', e);
    }
  },

  async syncAll(tasks: TaskItem[], events: EventItem[]): Promise<void> {
    await notifee.cancelAllNotifications();
    for (const task of tasks) {
      if (!task.completed && task.hasReminder && task.dueDate) {
        await this.scheduleTask(task);
      }
    }
    for (const event of events) {
      if (event.date) {
        await this.scheduleEvent(event);
      }
    }
  },

  // ---------------------------------------------------------------------------
  // Aggregated UI Reminders Feed
  // ---------------------------------------------------------------------------
  async getReminders(): Promise<ReminderItem[]> {
    const [tasks, events, goals] = await Promise.all([
      StorageService.getTasks(),
      StorageService.getEvents(),
      StorageService.getGoals(),
    ]);

    const items: ReminderItem[] = [];

    // Pending Tasks
    for (const task of tasks) {
      if (!task.completed) {
        const category = this.getCategory(task.dueDate);
        const subtitle = this.formatDateLabel(task.dueDate, task.dueTime) || 'No specific time';
        items.push({
          id: `task-${task.id}`,
          sourceId: task.id,
          type: 'task',
          title: task.title,
          subtitle,
          dateStr: task.dueDate,
          timeStr: task.dueTime,
          category,
          completed: false,
        });
      }
    }

    // Events
    for (const event of events) {
      const category = this.getCategory(event.date);
      const subtitle = this.formatDateLabel(event.date, event.time) || (event.location ? `📍 ${event.location}` : 'Scheduled Event');
      items.push({
        id: `event-${event.id}`,
        sourceId: event.id,
        type: 'event',
        title: event.title,
        subtitle,
        dateStr: event.date,
        timeStr: event.time,
        category,
      });
    }

    // Goals
    for (const goal of goals) {
      if (goal.targetDate) {
        const category = this.getCategory(goal.targetDate);
        const subtitle = `Target: ${this.formatDateLabel(goal.targetDate)}`;
        items.push({
          id: `goal-${goal.id}`,
          sourceId: goal.id,
          type: 'goal',
          title: goal.title,
          subtitle,
          dateStr: goal.targetDate,
          category,
        });
      }
    }

    const order: Record<ReminderCategory, number> = { overdue: 0, today: 1, upcoming: 2 };
    items.sort((a, b) => {
      const diff = order[a.category] - order[b.category];
      if (diff !== 0) return diff;
      return (a.dateStr || '9999').localeCompare(b.dateStr || '9999');
    });

    return items;
  },

  async hasPendingAlerts(): Promise<boolean> {
    const reminders = await this.getReminders();
    return reminders.length > 0;
  },
};
