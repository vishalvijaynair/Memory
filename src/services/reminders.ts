/**
 * reminders.ts
 *
 * Aggregates tasks, events, and goals from storage into a sorted
 * ReminderItem feed for the UI (NotificationModal).
 *
 * Date/time logic lives in utils/dateTime.ts — this file is UI-data only.
 */

import { StorageService } from './storage';
import { ReminderItem, ReminderCategory } from '../types';
import { getCategory, formatDateLabel, toTimestamp } from '../utils/dateTime';

const SORT_ORDER: Record<ReminderCategory, number> = { overdue: 0, today: 1, upcoming: 2 };

export const RemindersService = {
  async getReminders(): Promise<ReminderItem[]> {
    const [tasks, events, goals] = await Promise.all([
      StorageService.getTasks(),
      StorageService.getEvents(),
      StorageService.getGoals(),
    ]);

    const items: ReminderItem[] = [];

    for (const task of tasks) {
      if (task.completed) continue;
      items.push({
        id: `task-${task.id}`,
        sourceId: task.id,
        type: 'task',
        title: task.title,
        subtitle: formatDateLabel(task.dueDate, task.dueTime) || 'No specific time',
        dateStr: task.dueDate,
        timeStr: task.dueTime,
        category: getCategory(task.dueDate, task.dueTime),
        completed: false,
      });
    }

    for (const event of events) {
      items.push({
        id: `event-${event.id}`,
        sourceId: event.id,
        type: 'event',
        title: event.title,
        subtitle: formatDateLabel(event.date, event.time) || (event.location ? `📍 ${event.location}` : 'Scheduled Event'),
        dateStr: event.date,
        timeStr: event.time,
        category: getCategory(event.date, event.time),
      });
    }

    for (const goal of goals) {
      if (!goal.targetDate) continue;
      items.push({
        id: `goal-${goal.id}`,
        sourceId: goal.id,
        type: 'goal',
        title: goal.title,
        subtitle: `Target: ${formatDateLabel(goal.targetDate)}`,
        dateStr: goal.targetDate,
        category: getCategory(goal.targetDate),
      });
    }

    return items.sort((a, b) => {
      const catDiff = SORT_ORDER[a.category] - SORT_ORDER[b.category];
      if (catDiff !== 0) return catDiff;
      return (toTimestamp(a.dateStr, a.timeStr) ?? 0) - (toTimestamp(b.dateStr, b.timeStr) ?? 0);
    });
  },

  async hasPendingAlerts(): Promise<boolean> {
    const reminders = await this.getReminders();
    return reminders.length > 0;
  },
};
