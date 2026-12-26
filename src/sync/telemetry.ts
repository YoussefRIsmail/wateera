/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { firestoreDb } from '@/platform/auth';
import { APP_VERSION, getPlatformName } from '@/platform';

export interface ActiveUserHeartbeat {
  lastSeenDate: string;
  appVersion: string;
  platform: 'web' | 'android';
}

const THROTTLE_MS = 24 * 60 * 60 * 1000;

/**
 * Minimal 24h-throttled anonymous-content heartbeat to Firestore activeUsers/{uid}.
 * Stores NO names, task titles, notes, or personal content.
 */
export async function pingActiveUserHeartbeat(user: User): Promise<void> {
  const key = `wateera-hb-${user.uid}`;
  try {
    const last = Number(localStorage.getItem(key) || '0');
    if (last && Date.now() - last < THROTTLE_MS) return;
  } catch { /* ignore */ }

  try {
    const payload: ActiveUserHeartbeat = {
      lastSeenDate: new Date().toISOString().slice(0, 10),
      appVersion: APP_VERSION,
      platform: getPlatformName(),
    };
    await setDoc(doc(firestoreDb, 'activeUsers', user.uid), payload);
    try { localStorage.setItem(key, String(Date.now())); } catch { /* ignore */ }
  } catch {
    // Non-blocking telemetry
  }
}

export async function listActiveUsersForOwner(): Promise<Array<{ uid: string } & ActiveUserHeartbeat>> {
  const snap = await getDocs(collection(firestoreDb, 'activeUsers'));
  return snap.docs.map((d) => ({ uid: d.id, ...(d.data() as ActiveUserHeartbeat) }));
}
