/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { App as CapApp } from '@capacitor/app';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { ThemeId } from '@/core/types';
import { isNativePlatform } from './index';

const THEME_META: Record<ThemeId, { color: string; isDark: boolean }> = {
  stone: { color: '#F5F6F3', isDark: false },
  obsidian: { color: '#0E1111', isDark: true },
  sand: { color: '#F7F3EC', isDark: false },
  sage: { color: '#F1F5F2', isDark: false },
  sapphire: { color: '#0D1321', isDark: true },
  espresso: { color: '#14110F', isDark: true },
};

export async function syncSystemTheme(themeId: ThemeId): Promise<void> {
  const cfg = THEME_META[themeId] ?? THEME_META.stone;
  document.documentElement.dataset.theme = themeId;
  try {
    localStorage.setItem('wateera_theme', themeId);
  } catch { /* noop */ }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', cfg.color);
  if (!isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: cfg.isDark ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: cfg.color });
  } catch { /* noop */ }
}

export async function hideSplashScreen(fadeOutDuration = 220): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    await SplashScreen.hide({ fadeOutDuration });
  } catch { /* noop */ }
}

export function registerBackButtonHandler(onBack: () => boolean): () => void {
  if (!isNativePlatform()) return () => {};
  let removed = false;
  const p = CapApp.addListener('backButton', () => {
    if (!onBack()) void CapApp.exitApp();
  });
  return () => {
    if (removed) return;
    removed = true;
    void p.then((h) => h.remove());
  };
}
