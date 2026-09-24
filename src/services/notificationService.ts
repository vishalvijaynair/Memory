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

export const NotificationService = {
  // Parses dates in YYYY-MM-DD format and compares with today
  getCategory(dateStr?: string, timeStr?: string): ReminderCategory {
    if (!dateStr) return 'upcoming';

    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    if (dateStr < todayStr) {
      return 'overdue';
    } else if (dateStr === todayStr) {
      return 'today';
    } else {
      return 'upcoming';
    }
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
        const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        datePart = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
    }

    if (timeStr) {
      return `${datePart} at ${timeStr}`;
    }
    return datePart;
  },

  async getReminders(): Promise<ReminderItem[]> {
    const [tasks, events, goals] = await Promise.all([
      StorageService.getTasks(),
      StorageService.getEvents(),
      StorageService.getGoals(),
    ]);

    const items: ReminderItem[] = [];

    // 1. Pending Tasks with due date or reminder
    for (const task of tasks) {
      if (!task.completed) {
        const category = this.getCategory(task.dueDate, task.dueTime);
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

    // 2. Events
    for (const event of events) {
      const category = this.getCategory(event.date, event.time);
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

    // 3. Goals with target dates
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

    // Sort order: overdue first, then today, then upcoming
    const categoryOrder: Record<ReminderCategory, number> = {
      overdue: 0,
      today: 1,
      upcoming: 2,
    };

    items.sort((a, b) => {
      const catDiff = categoryOrder[a.category] - categoryOrder[b.category];
      if (catDiff !== 0) return catDiff;
      // Secondary sort by dateStr if present
      const aDate = a.dateStr || '9999-99-99';
      const bDate = b.dateStr || '9999-99-99';
      return aDate.localeCompare(bDate);
    });

    return items;
  },

  async hasPendingAlerts(): Promise<boolean> {
    const reminders = await this.getReminders();
    return reminders.length > 0;
  },
};
