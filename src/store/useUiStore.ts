/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { create } from 'zustand';
import { acquireWakeLock, releaseWakeLock } from '@/platform/wakeLock';

export type RouteId = 'today' | 'blueprints' | 'insights' | 'roadmaps' | 'vault';

const TIMER_STORAGE_KEY = 'wateera-wall-timer';

interface WallTimerState {
  isOpen: boolean;
  taskId?: string;
  taskTitle: string;
  plannedSeconds: number;
  endAt: number | null; // epoch ms when running
  pausedRemainingSec: number;
  isRunning: boolean;
  startedAt: string | null;
}

interface ToastState {
  message: string;
  undo?: () => Promise<void> | void;
}

interface UiState {
  activeRoute: RouteId;
  setActiveRoute: (route: RouteId) => void;
  timer: WallTimerState;
  openTimer: (taskTitle: string, durationMinutes?: number, taskId?: string) => void;
  closeTimer: () => void;
  setTimerDuration: (minutes: number) => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  syncRemaining: () => { remaining: number; completedNow: boolean };
  toast: ToastState | null;
  showToast: (message: string, undo?: () => Promise<void> | void) => void;
  clearToast: () => void;
}

function loadTimer(): WallTimerState {
  const def: WallTimerState = {
    isOpen: false,
    taskTitle: '',
    plannedSeconds: 25 * 60,
    endAt: null,
    pausedRemainingSec: 25 * 60,
    isRunning: false,
    startedAt: null,
  };
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return def;
    const saved = JSON.parse(raw) as Partial<WallTimerState>;
    return { ...def, ...saved, isOpen: false };
  } catch {
    return def;
  }
}

function persistTimer(t: WallTimerState): void {
  try {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify({ ...t, isOpen: false }));
  } catch { /* ignore */ }
}

export const useUiStore = create<UiState>((set, get) => ({
  activeRoute: 'today',
  setActiveRoute: (activeRoute) => set({ activeRoute }),
  timer: loadTimer(),
  openTimer: (taskTitle, durationMinutes = 25, taskId) => {
    const plannedSeconds = Math.max(60, durationMinutes * 60);
    const next: WallTimerState = {
      isOpen: true,
      taskId,
      taskTitle,
      plannedSeconds,
      endAt: null,
      pausedRemainingSec: plannedSeconds,
      isRunning: false,
      startedAt: null,
    };
    persistTimer(next);
    set({ timer: next });
  },
  closeTimer: () => set((s) => ({ timer: { ...s.timer, isOpen: false } })),
  setTimerDuration: (minutes) => {
    const sec = Math.max(60, minutes * 60);
    void releaseWakeLock();
    const next: WallTimerState = {
      ...get().timer,
      plannedSeconds: sec,
      pausedRemainingSec: sec,
      endAt: null,
      isRunning: false,
      startedAt: null,
    };
    persistTimer(next);
    set({ timer: next });
  },
  toggleTimer: () => {
    const t = get().timer;
    if (t.isRunning && t.endAt) {
      const rem = Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000));
      void releaseWakeLock();
      const next: WallTimerState = { ...t, isRunning: false, endAt: null, pausedRemainingSec: rem };
      persistTimer(next);
      set({ timer: next });
    } else if (t.pausedRemainingSec > 0) {
      void acquireWakeLock();
      const next: WallTimerState = {
        ...t,
        isRunning: true,
        startedAt: t.startedAt ?? new Date().toISOString(),
        endAt: Date.now() + t.pausedRemainingSec * 1000,
      };
      persistTimer(next);
      set({ timer: next });
    }
  },
  resetTimer: () => {
    void releaseWakeLock();
    const t = get().timer;
    const next: WallTimerState = {
      ...t,
      isRunning: false,
      endAt: null,
      pausedRemainingSec: t.plannedSeconds,
      startedAt: null,
    };
    persistTimer(next);
    set({ timer: next });
  },
  syncRemaining: () => {
    const t = get().timer;
    if (!t.isRunning || !t.endAt) {
      return { remaining: t.pausedRemainingSec, completedNow: false };
    }
    const rem = Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000));
    if (rem === 0) {
      void releaseWakeLock();
      const next: WallTimerState = { ...t, isRunning: false, endAt: null, pausedRemainingSec: 0 };
      persistTimer(next);
      set({ timer: next });
      return { remaining: 0, completedNow: true };
    }
    return { remaining: rem, completedNow: false };
  },
  toast: null,
  showToast: (message, undo) => set({ toast: { message, undo } }),
  clearToast: () => set({ toast: null }),
}));
