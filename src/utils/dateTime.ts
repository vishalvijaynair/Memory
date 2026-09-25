/**
 * dateTime.ts
 *
 * All date/time utility functions for the Memory app.
 *
 * Canonical date format used throughout the app: "Sep 25, 2026"
 * Canonical time format used throughout the app: "2:59 PM"
 *
 * Both are produced by our own DateTimePickerModal — no external API or
 * freeform text is ever parsed here.
 */

import { ReminderCategory } from '../types';

// Short month names in order — index = JS month (0–11)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Parse "Sep 25, 2026" → { year, month (0-based), day }
 * Returns null if the string is empty or unrecognisable.
 */
function parseDateStr(dateStr: string | undefined): { year: number; month: number; day: number } | null {
  if (!dateStr) return null;

  // Expected format: "Sep 25, 2026" or "Sep 25 2026"
  const match = dateStr.trim().match(/^([A-Za-z]{3})\s+(\d{1,2}),?\s+(\d{4})$/);
  if (!match) return null;

  const monthIdx = MONTHS.findIndex((m) => m.toLowerCase() === match[1].toLowerCase());
  if (monthIdx === -1) return null;

  return { year: parseInt(match[3], 10), month: monthIdx, day: parseInt(match[2], 10) };
}

/**
 * Parse "2:59 PM" or "9:00 AM" → { hours (0-23), minutes }
 * Returns null if the string is empty or unrecognisable.
 */
function parseTimeStr(timeStr: string | undefined): { hours: number; minutes: number } | null {
  if (!timeStr) return null;

  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*([APap][Mm])$/);
  if (!match) return null;

  let h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  const isPM = match[3].toUpperCase() === 'PM';

  if (isPM && h < 12) h += 12;
  if (!isPM && h === 12) h = 0;

  return { hours: h, minutes: m };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Convert our app's date/time strings to a Unix timestamp (ms).
 * Falls back to 9:00 AM if no time is provided.
 * Returns null if the date is invalid.
 */
export function toTimestamp(dateStr: string | undefined, timeStr?: string): number | null {
  const d = parseDateStr(dateStr);
  if (!d) return null;

  const t = parseTimeStr(timeStr);
  const h = t ? t.hours : 9;
  const m = t ? t.minutes : 0;

  return new Date(d.year, d.month, d.day, h, m, 0, 0).getTime();
}

/**
 * Returns the midnight (00:00:00) timestamp for a date string.
 * Used for fast calendar-day comparisons.
 */
export function toMidnightTs(dateStr: string | undefined): number | null {
  const d = parseDateStr(dateStr);
  if (!d) return null;
  return new Date(d.year, d.month, d.day, 0, 0, 0, 0).getTime();
}

/**
 * Classify a date+time pair as 'overdue', 'today', or 'upcoming'.
 *
 * Rules:
 *  - Past calendar day                 → overdue
 *  - Future calendar day               → upcoming
 *  - Today, time specified & passed    → overdue
 *  - Today, no time or future time     → today
 */
export function getCategory(dateStr: string | undefined, timeStr?: string): ReminderCategory {
  if (!dateStr) return 'upcoming';

  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);

  const itemMidnight = toMidnightTs(dateStr);
  if (itemMidnight === null) return 'upcoming';

  if (itemMidnight < todayMidnight.getTime()) return 'overdue';
  if (itemMidnight > todayMidnight.getTime()) return 'upcoming';

  // Same calendar day — check time
  if (timeStr) {
    const ts = toTimestamp(dateStr, timeStr);
    if (ts !== null && ts < Date.now()) return 'overdue';
  }

  return 'today';
}

/**
 * Format a date+time pair for display in the reminders list.
 *
 * Examples:
 *   Today at 2:59 PM
 *   Tomorrow
 *   Yesterday at 9:00 AM
 *   Sep 11 at 12:00 PM
 *   Sep 11, 2024          (different year)
 */
export function formatDateLabel(dateStr: string | undefined, timeStr?: string): string {
  if (!dateStr) return timeStr ? `At ${timeStr}` : '';

  const todayMidnight = new Date();
  todayMidnight.setHours(0, 0, 0, 0);
  const itemMidnight = toMidnightTs(dateStr);
  if (itemMidnight === null) return dateStr;

  const diffDays = Math.round((itemMidnight - todayMidnight.getTime()) / 86_400_000);

  let label: string;
  if (diffDays === 0) label = 'Today';
  else if (diffDays === 1) label = 'Tomorrow';
  else if (diffDays === -1) label = 'Yesterday';
  else {
    const d = parseDateStr(dateStr)!;
    const sameYear = d.year === new Date().getFullYear();
    label = `${MONTHS[d.month]} ${d.day}${sameYear ? '' : `, ${d.year}`}`;
  }

  return timeStr ? `${label} at ${timeStr}` : label;
}
