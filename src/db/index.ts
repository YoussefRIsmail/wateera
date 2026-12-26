/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import Dexie, { type Table } from 'dexie';
import type {
  AdHocTask,
  Blueprint,
  BlueprintTask,
  DailyNote,
  DailyTaskLog,
  FocusSession,
  Milestone,
  NotificationScheduleRecord,
  RoadmapTrack,
  UserSettings,
} from '@/core/types';

export function getOrCreateDeviceId(): string {
  const key = 'wateera-device-id';
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev_${Date.now().toString(36)}`;
    localStorage.setItem(key, id);
    return id;
  } catch {
    return 'dev_local';
  }
}

export class WateeraDB extends Dexie {
  blueprints!: Table<Blueprint, string>;
  blueprintTasks!: Table<BlueprintTask, string>;
  adHocTasks!: Table<AdHocTask, string>;
  dailyTaskLogs!: Table<DailyTaskLog, string>;
  dailyNotes!: Table<DailyNote, string>;
  roadmapTracks!: Table<RoadmapTrack, string>;
  milestones!: Table<Milestone, string>;
  focusSessions!: Table<FocusSession, string>;
  notificationSchedules!: Table<NotificationScheduleRecord, number>;
  settings!: Table<UserSettings, 'singleton'>;

  constructor() {
    super('wateera_v3_db');
    this.version(1).stores({
      blueprints: 'id, isActive',
      blueprintTasks: 'id, blueprintId, window, linkedTrackId, isArchived',
      adHocTasks: 'id, dateKey, window, status',
      dailyTaskLogs: 'id, dateKey, blueprintTaskId, status',
      dailyNotes: 'dateKey',
      roadmapTracks: 'id, stage',
      milestones: 'id, trackId, orderIndex',
      settings: 'id',
    });
    this.version(2)
      .stores({
        blueprints: 'id, isActive, updatedAt',
        blueprintTasks: 'id, blueprintId, window, linkedTrackId, isArchived, updatedAt',
        adHocTasks: 'id, dateKey, window, status, updatedAt',
        dailyTaskLogs: 'id, dateKey, blueprintTaskId, status, updatedAt',
        dailyNotes: 'dateKey, updatedAt',
        roadmapTracks: 'id, stage, updatedAt',
        milestones: 'id, trackId, orderIndex, updatedAt',
        focusSessions: 'id, dateKey, window, updatedAt',
        notificationSchedules: 'id, taskId, dateKey',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        const now = new Date().toISOString();
        const deviceId = getOrCreateDeviceId();
        const tables = [
          'blueprints',
          'blueprintTasks',
          'adHocTasks',
          'dailyTaskLogs',
          'dailyNotes',
          'roadmapTracks',
          'milestones',
        ];
        for (const name of tables) {
          await tx
            .table(name)
            .toCollection()
            .modify((row: Record<string, unknown>) => {
              if (!row.updatedAt) row.updatedAt = now;
              if (!row.deviceId) row.deviceId = deviceId;
            });
        }
      });
  }
}

export const db = new WateeraDB();

export function createDefaultSettings(): UserSettings {
  return {
    id: 'singleton',
    language: 'ar',
    themeMode: 'system',
    themeId: 'stone',
    weekStart: 6,
    showHijriDate: true,
    hijriOffsetDays: 0,
    graceDaysPerWeek: 1,
    windows: { morningStart: '04:00', middayStart: '12:00', eveningStart: '18:00' },
    notificationsEnabled: false,
    notificationTopics: ['spiritual', 'encouragement', 'productivity'],
    quietHoursStart: '23:00',
    quietHoursEnd: '05:00',
    autoCheckUpdates: true,
    onboardingCompleted: false,
    updatedAt: new Date().toISOString(),
    deviceId: getOrCreateDeviceId(),
  };
}

export async function ensureSettings(): Promise<UserSettings> {
  const existing = await db.settings.get('singleton');
  if (existing) return existing;
  const def = createDefaultSettings();
  await db.settings.put(def);
  return def;
}

export async function requestPersistentStorage(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      await navigator.storage.persist();
    }
  } catch {
    // Graceful no-op
  }
}
