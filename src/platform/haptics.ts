/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { isNativePlatform } from './index';

export async function hapticTap(): Promise<void> {
  if (!isNativePlatform()) return;
  try { await Haptics.impact({ style: ImpactStyle.Light }); } catch { /* noop */ }
}

export async function hapticComplete(): Promise<void> {
  if (!isNativePlatform()) return;
  try { await Haptics.impact({ style: ImpactStyle.Medium }); } catch { /* noop */ }
}
