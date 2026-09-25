/**
 * screens.ts
 *
 * Centralized screen route constants and navigation types.
 */

export const SCREENS = {
  HOME: 'home',
  NOTES: 'notes',
  TASKS: 'tasks',
  EVENTS: 'events',
  GOALS: 'goals',
} as const;

export const Routes = {
  home: SCREENS.HOME,
  notes: SCREENS.NOTES,
  tasks: SCREENS.TASKS,
  events: SCREENS.EVENTS,
  goals: SCREENS.GOALS,
} as const;

export type ScreenType = (typeof SCREENS)[keyof typeof SCREENS];

export const FORMS = {
  NONE: 'none',
  NOTE: 'note',
  TASK: 'task',
  EVENT: 'event',
  GOAL: 'goal',
} as const;

export type FormType = (typeof FORMS)[keyof typeof FORMS];
