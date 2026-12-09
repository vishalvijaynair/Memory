export type SpaceType = 'personal' | 'cloud_personal' | 'shared';

export interface SpaceMember {
  id: string;
  name: string;
  avatarColor?: string;
  isOwner?: boolean;
}

export interface Space {
  id: string;
  name: string;
  type: SpaceType;
  icon: string;
  color: string;
  description?: string;
  members?: SpaceMember[];
  inviteCode?: string;
  salt?: string;
  joinPasswordHash?: string;
  encryptedMeta?: string;
  isEncrypted?: boolean;
  createdAt: number;
  updatedAt?: number;
}

export interface AuthorInfo {
  id: string;
  name: string;
}

export interface GoalContributor {
  memberId: string;
  name: string;
  note?: string;
}

export interface VaultSettings {
  isPinSet: boolean;
  pinHash?: string;
  salt?: string;
  autoLockMinutes: number;
  securityQuestion?: string;
  securityAnswerHash?: string;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  spaceId?: string;
  createdBy?: AuthorInfo;
  updatedBy?: AuthorInfo;
  createdAt: number;
  updatedAt: number;
  colorTag?: string;
}

export type RepeatOption = 'None' | 'Daily' | 'Weekly' | 'Monthly';

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  dueDate?: string;
  dueTime?: string;
  hasReminder?: boolean;
  repeat?: RepeatOption;
  spaceId?: string;
  createdBy?: AuthorInfo;
  updatedBy?: AuthorInfo;
  assignedTo?: AuthorInfo;
  createdAt: number;
  updatedAt?: number;
}

export interface EventItem {
  id: string;
  title: string;
  location?: string;
  date: string;
  time?: string;
  notes?: string;
  spaceId?: string;
  createdBy?: AuthorInfo;
  updatedBy?: AuthorInfo;
  createdAt: number;
  updatedAt?: number;
}

export interface GoalItem {
  id: string;
  title: string;
  description?: string;
  targetDate?: string;
  progress?: number;
  spaceId?: string;
  createdBy?: AuthorInfo;
  updatedBy?: AuthorInfo;
  contributors?: GoalContributor[];
  createdAt: number;
  updatedAt?: number;
}

export { SCREENS, Routes, FORMS } from '../constants/screens';
export type { ScreenType, FormType } from '../constants/screens';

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

export interface AppSettings {
  alarmSound: 'alarm.wav' | 'alarm2.mp3' | 'alarm3.mp3';
  notificationSound: 'notification_sound.wav' | 'notif2.mp3' | 'notif3.mp3';
  muteUntil: number | null;
  muteDuration: number | null;
}
