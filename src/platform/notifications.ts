/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { LocalNotifications } from '@capacitor/local-notifications';
import type { AdHocTask, BlueprintTask, UserSettings } from '@/core/types';
import { pickNotificationLine } from '@/core/notifications-content';
import { toDateKey } from '@/core/cadence';
import { db } from '@/db';
import { isNativePlatform } from './index';

const CHANNEL_ID = 'wateera_cadence';

export type NotificationPermState = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface ScheduledReminderPlan {
  id: number;
  taskId: string;
  dateKey: string;
  fireAt: Date;
  title: string;
  body: string;
}

function parseMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

export function isWithinQuietHours(hhmm: string, quietStart: string, quietEnd: string): boolean {
  const t = parseMinutes(hhmm);
  const s = parseMinutes(quietStart);
  const e = parseMinutes(quietEnd);
  if (t === null || s === null || e === null || s === e) return false;
  if (s < e) return t >= s && t < e;
  // Overnight quiet hours (e.g. 23:00 -> 05:00)
  return t >= s || t < e;
}

function stableNotifId(key: string): number {
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = ((hash << 5) - hash + key.charCodeAt(i)) | 0;
  }
  const abs = Math.abs(hash);
  return (abs % 2000000000) + 1000;
}

export function computeUpcomingNotificationItems(
  settings: UserSettings,
  activeTasks: BlueprintTask[],
  adHocTasks: AdHocTask[],
  now = new Date()
): ScheduledReminderPlan[] {
  if (!settings.notificationsEnabled) return [];
  const items: ScheduledReminderPlan[] = [];
  const isAr = settings.language === 'ar';

  for (let dayOffset = 0; dayOffset < 7; dayOffset += 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset);
    const dk = toDateKey(day);
    const dow = day.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;

    // 1. Blueprint task reminders (timed tasks with reminderOffsetMinutes !== null)
    for (const task of activeTasks) {
      if (task.isArchived || task.deletedAt || !task.startTime) continue;
      if (task.reminderOffsetMinutes === null || task.reminderOffsetMinutes === undefined) continue;
      if (!task.daysOfWeek.includes(dow)) continue;
      const startMin = parseMinutes(task.startTime);
      if (startMin === null) continue;
      const fireMin = startMin - task.reminderOffsetMinutes;
      if (fireMin < 0 || fireMin >= 1440) continue;
      const fireAt = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        Math.floor(fireMin / 60),
        fireMin % 60,
        0
      );
      if (fireAt.getTime() <= now.getTime() + 10_000) continue;
      const fireHhmm = `${String(fireAt.getHours()).padStart(2, '0')}:${String(fireAt.getMinutes()).padStart(2, '0')}`;
      if (isWithinQuietHours(fireHhmm, settings.quietHoursStart, settings.quietHoursEnd)) continue;

      items.push({
        id: stableNotifId(`${dk}_${task.id}`),
        taskId: task.id,
        dateKey: dk,
        fireAt,
        title: isAr ? `موعد مهمتك: ${task.title}` : `Upcoming: ${task.title}`,
        body:
          task.reminderOffsetMinutes > 0
            ? isAr
              ? `تبدأ بعد ${task.reminderOffsetMinutes} دقيقة (${task.startTime}).`
              : `Starts in ${task.reminderOffsetMinutes} min (${task.startTime}).`
            : isAr
              ? `حان الآن وقت هذه الكتلة (${task.startTime}).`
              : `Time for this block (${task.startTime}).`,
      });
    }

    // 2. Today's timed ad-hoc tasks
    for (const ad of adHocTasks) {
      if (ad.deletedAt || ad.status !== 'pending' || ad.dateKey !== dk || !ad.startTime) continue;
      const startMin = parseMinutes(ad.startTime);
      if (startMin === null) continue;
      const fireAt = new Date(
        day.getFullYear(),
        day.getMonth(),
        day.getDate(),
        Math.floor(startMin / 60),
        startMin % 60,
        0
      );
      if (fireAt.getTime() <= now.getTime() + 10_000) continue;
      if (isWithinQuietHours(ad.startTime, settings.quietHoursStart, settings.quietHoursEnd)) continue;
      items.push({
        id: stableNotifId(`${dk}_${ad.id}`),
        taskId: ad.id,
        dateKey: dk,
        fireAt,
        title: isAr ? `تذكير: ${ad.title}` : `Reminder: ${ad.title}`,
        body: pickNotificationLine(settings.notificationTopics),
      });
    }

    // 3. Morning & Evening cadence check-ins
    if (settings.notificationTopics.length > 0) {
      const checks: Array<{ key: string; hhmm: string; titleAr: string; titleEn: string }> = [
        {
          key: 'morning',
          hhmm: settings.windows.morningStart,
          titleAr: 'وَتيرة — افتتاح نافذة الصباح',
          titleEn: 'Wateera — Morning Window',
        },
        {
          key: 'evening',
          hhmm: settings.windows.eveningStart,
          titleAr: 'وَتيرة — نافذة المساء والمراجعة',
          titleEn: 'Wateera — Evening Review',
        },
      ];
      for (const c of checks) {
        const mins = parseMinutes(c.hhmm);
        if (mins === null) continue;
        const fireAt = new Date(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          Math.floor(mins / 60),
          mins % 60,
          0
        );
        if (fireAt.getTime() <= now.getTime() + 10_000) continue;
        if (isWithinQuietHours(c.hhmm, settings.quietHoursStart, settings.quietHoursEnd)) continue;
        items.push({
          id: stableNotifId(`${dk}_cadence_${c.key}`),
          taskId: `cadence_${c.key}`,
          dateKey: dk,
          fireAt,
          title: isAr ? c.titleAr : c.titleEn,
          body: pickNotificationLine(settings.notificationTopics),
        });
      }
    }
  }

  return items.sort((a, b) => a.fireAt.getTime() - b.fireAt.getTime()).slice(0, 60);
}

export async function getNotificationPermissionState(): Promise<NotificationPermState> {
  if (isNativePlatform()) {
    try {
      const res = await LocalNotifications.checkPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'prompt';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'prompt';
}

export async function requestNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (isNativePlatform()) {
    try {
      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'إشعارات وَتيرة',
        description: 'تذكيرات نوافذ الطاقة والمهام اليومية',
        importance: 4,
        visibility: 1,
      });
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  const perm = await Notification.requestPermission();
  return perm === 'granted' ? 'granted' : 'denied';
}

export async function syncScheduledNotifications(
  settings: UserSettings,
  activeTasks: BlueprintTask[],
  adHocTasks: AdHocTask[]
): Promise<number> {
  const plan = computeUpcomingNotificationItems(settings, activeTasks, adHocTasks);

  try {
    await db.notificationSchedules.clear();
    if (plan.length > 0) {
      await db.notificationSchedules.bulkPut(
        plan.map((p) => ({
          id: p.id,
          taskId: p.taskId,
          dateKey: p.dateKey,
          fireAt: p.fireAt.toISOString(),
        }))
      );
    }
  } catch {
    // Non-fatal if DB unavailable
  }

  if (isNativePlatform()) {
    try {
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((n) => ({ id: n.id })),
        });
      }
      if (!settings.notificationsEnabled || plan.length === 0) return 0;

      const perm = await getNotificationPermissionState();
      if (perm !== 'granted') return 0;

      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'إشعارات وَتيرة',
        description: 'تذكيرات نوافذ الطاقة والمهام اليومية',
        importance: 4,
        visibility: 1,
      });

      await LocalNotifications.schedule({
        notifications: plan.map((p) => ({
          id: p.id,
          title: p.title,
          body: p.body,
          channelId: CHANNEL_ID,
          smallIcon: 'ic_stat_wateera',
          iconColor: '#0F4C5C',
          schedule: {
            at: p.fireAt,
            allowWhileIdle: true,
          },
        })),
      });
      return plan.length;
    } catch {
      return 0;
    }
  }

  return settings.notificationsEnabled ? plan.length : 0;
}

export async function sendTestNotification(title: string, body: string): Promise<boolean> {
  if (isNativePlatform()) {
    try {
      const perm = await requestNotificationPermission();
      if (perm !== 'granted') return false;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483647),
            title,
            body,
            channelId: CHANNEL_ID,
            smallIcon: 'ic_stat_wateera',
            iconColor: '#0F4C5C',
            schedule: { at: new Date(Date.now() + 1200), allowWhileIdle: true },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: './icons/icon-192.png',
          badge: './icons/icon-192.png',
          tag: 'wateera-test',
        });
        return true;
      }
    }
  } catch {
    // Fall back to direct Notification API
  }
  new Notification(title, { body, icon: './icons/icon-192.png' });
  return true;
}
