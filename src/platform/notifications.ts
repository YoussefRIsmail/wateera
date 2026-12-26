/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { LocalNotifications } from '@capacitor/local-notifications';
import { isNativePlatform } from './index';

const CHANNEL_ID = 'wateera_cadence';

export async function requestNotificationPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (isNativePlatform()) {
    try {
      await LocalNotifications.createChannel({
        id: CHANNEL_ID,
        name: 'إشعارات وتيرة',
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
            schedule: { at: new Date(Date.now() + 1200) },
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
  new Notification(title, { body, icon: './icons/icon-192.png' });
  return true;
}
