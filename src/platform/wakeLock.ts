/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
let wakeLockSentinel: WakeLockSentinel | null = null;

export async function acquireWakeLock(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
    }
  } catch {
    // unsupported or low-power mode
  }
}

export async function releaseWakeLock(): Promise<void> {
  try {
    await wakeLockSentinel?.release();
  } catch {
    // noop
  } finally {
    wakeLockSentinel = null;
  }
}
