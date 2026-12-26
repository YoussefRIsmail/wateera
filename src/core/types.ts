/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
export type EnergyWindow = 'morning' | 'midday' | 'evening';
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun ... 6 = Sat
export type TaskStatus = 'pending' | 'done' | 'skipped' | 'deferred';
export type TrackStage = 'active' | 'next' | 'deferred' | 'completed';
export type ThemeId = 'stone' | 'obsidian' | 'sand' | 'sage' | 'sapphire' | 'espresso';
export type NotificationTopic = 'spiritual' | 'encouragement' | 'productivity';

export interface SyncMeta {
  updatedAt: string;   // ISO 8601 UTC timestamp
  deletedAt?: string;  // Soft-delete tombstone
  deviceId: string;
}

export interface Blueprint extends SyncMeta {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
}

export interface BlueprintTask extends SyncMeta {
  id: string;
  blueprintId: string;
  title: string;
  daysOfWeek: DayOfWeek[];
  window: EnergyWindow;
  startTime?: string;
  durationMinutes?: number;
  reminderOffsetMinutes?: number | null;
  priority: 'core' | 'flexible';
  linkedTrackId?: string;
  orderIndex: number;
  isArchived: boolean;
}

export interface AdHocTask extends SyncMeta {
  id: string;
  dateKey: string;
  title: string;
  window: EnergyWindow;
  startTime?: string;
  durationMinutes?: number;
  priority: 'core' | 'flexible';
  status: TaskStatus;
  completedAt?: string;
  deferredFromDate?: string;
}

export interface DailyTaskLog extends SyncMeta {
  id: string; // `${dateKey}_${blueprintTaskId}`
  dateKey: string;
  blueprintTaskId: string;
  status: TaskStatus;
  completedAt?: string;
}

export interface FocusSession extends SyncMeta {
  id: string;
  dateKey: string;
  taskId?: string;
  taskTitle: string;
  window: EnergyWindow;
  startedAt: string;
  plannedSeconds: number;
  actualSeconds: number;
  completed: boolean;
}

export interface DailyNote extends SyncMeta {
  dateKey: string;
  reflection: string;
  isGraceDay: boolean;
}

export interface RoadmapTrack extends SyncMeta {
  id: string;
  title: string;
  outcome: string;
  stage: TrackStage;
  targetDate?: string;
  createdAt: string;
}

export interface Milestone extends SyncMeta {
  id: string;
  trackId: string;
  title: string;
  isDone: boolean;
  orderIndex: number;
}

export interface NotificationScheduleRecord {
  id: number;
  taskId: string;
  dateKey: string;
  fireAt: string;
}

export interface UserSettings extends SyncMeta {
  id: 'singleton';
  language: 'ar' | 'en';
  themeMode: 'manual' | 'system';
  themeId: ThemeId;
  weekStart: DayOfWeek;
  showHijriDate: boolean;
  hijriOffsetDays: -2 | -1 | 0 | 1 | 2;
  graceDaysPerWeek: number;
  windows: {
    morningStart: string;
    middayStart: string;
    eveningStart: string;
  };
  notificationsEnabled: boolean;
  notificationTopics: NotificationTopic[];
  quietHoursStart: string;
  quietHoursEnd: string;
  autoCheckUpdates: boolean;
  dismissedUpdateVersion?: string;
  onboardingCompleted: boolean;
  lastBackupAt?: string;
  lastCloudSyncAt?: string;
  lastTelemetryPingAt?: string;
}
