/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import type { BlueprintTask, DailyNote, DailyTaskLog, EnergyWindow } from './types';
import { addDays } from './cadence';

export interface StreakResult {
  currentStreak: number;
  bestStreak: number;
  consistency30Pct: number;
}

export function computeStreaks(
  todayKey: string,
  tasks: BlueprintTask[],
  logs: DailyTaskLog[],
  notes: DailyNote[],
  graceDaysPerWeek: number
): StreakResult {
  const activeTasks = tasks.filter((t) => !t.isArchived && !t.deletedAt);
  const noteMap = new Map(notes.filter((n) => !n.deletedAt).map((n) => [n.dateKey, n]));
  const logMap = new Map<string, DailyTaskLog[]>();
  for (const log of logs) {
    if (log.deletedAt) continue;
    const arr = logMap.get(log.dateKey) ?? [];
    arr.push(log);
    logMap.set(log.dateKey, arr);
  }

  let done30 = 0;
  let total30 = 0;
  for (let i = 0; i < 30; i++) {
    const dk = addDays(todayKey, -i);
    const dayLogs = logMap.get(dk) ?? [];
    total30 += dayLogs.length;
    done30 += dayLogs.filter((l) => l.status === 'done').length;
  }
  const consistency30Pct = total30 > 0 ? Math.round((done30 / total30) * 100) : 0;

  const isSatisfied = (dk: string): 'done' | 'grace' | 'rest' | 'miss' => {
    const dayLogs = logMap.get(dk) ?? [];
    const note = noteMap.get(dk);
    if (note?.isGraceDay) return 'grace';
    const d = new Date(`${dk}T12:00:00Z`).getUTCDay();
    const coreScheduled = activeTasks.filter(
      (t) => t.priority === 'core' && t.daysOfWeek.includes(d as 0 | 1 | 2 | 3 | 4 | 5 | 6)
    );
    if (coreScheduled.length === 0 && dayLogs.length === 0) return 'rest';
    if (dayLogs.length > 0) {
      const coreIds = new Set(coreScheduled.map((t) => t.id));
      const relevantLogs = coreIds.size > 0 ? dayLogs.filter((l) => coreIds.has(l.blueprintTaskId)) : dayLogs;
      const done = relevantLogs.filter((l) => l.status === 'done').length;
      const denom = coreIds.size > 0 ? coreIds.size : relevantLogs.length;
      if (denom > 0 && done / denom >= 0.7) return 'done';
      if (done > 0 && coreIds.size === 0) return 'done';
    }
    return 'miss';
  };

  let best = 0;
  let running = 0;
  let graceUsed = 0;
  for (let i = 83; i >= 0; i--) {
    if (i % 7 === 0) graceUsed = 0;
    const state = isSatisfied(addDays(todayKey, -i));
    if (state === 'done' || state === 'rest') {
      running += 1;
    } else if (state === 'grace' || (graceUsed < graceDaysPerWeek && running > 0)) {
      graceUsed += 1;
      running += 1;
    } else {
      running = 0;
    }
    if (running > best) best = running;
  }

  let current = 0;
  let curGrace = 0;
  let hasAnyDone = false;
  for (let i = 0; i < 84; i++) {
    if (i > 0 && i % 7 === 0) curGrace = 0;
    const state = isSatisfied(addDays(todayKey, -i));
    if (state === 'done') {
      hasAnyDone = true;
      current += 1;
    } else if (state === 'rest') {
      if (hasAnyDone) current += 1;
      else if (i > 0) continue;
    } else if (state === 'grace' || (hasAnyDone && i > 0 && curGrace < graceDaysPerWeek)) {
      if (hasAnyDone || state === 'grace') {
        curGrace += 1;
        if (hasAnyDone) current += 1;
      }
    } else if (i === 0) {
      continue;
    } else {
      break;
    }
  }
  if (!hasAnyDone) current = 0;

  return { currentStreak: current, bestStreak: best, consistency30Pct };
}

export interface WindowStats {
  morning: { done: number; total: number; pct: number };
  midday: { done: number; total: number; pct: number };
  evening: { done: number; total: number; pct: number };
  peakWindow: EnergyWindow | null;
}

export function computePeakWindow(
  tasks: BlueprintTask[],
  logs: DailyTaskLog[],
  minOccurrences = 3
): WindowStats {
  const map = new Map(tasks.map((t) => [t.id, t]));
  const counts: Record<EnergyWindow, { done: number; total: number; pct: number }> = {
    morning: { done: 0, total: 0, pct: 0 },
    midday: { done: 0, total: 0, pct: 0 },
    evening: { done: 0, total: 0, pct: 0 },
  };
  for (const log of logs) {
    if (log.deletedAt) continue;
    const task = map.get(log.blueprintTaskId);
    if (!task) continue;
    counts[task.window].total += 1;
    if (log.status === 'done') counts[task.window].done += 1;
  }
  let peakWindow: EnergyWindow | null = null;
  let best = -1;
  (['morning', 'midday', 'evening'] as const).forEach((w) => {
    const c = counts[w];
    c.pct = c.total > 0 ? Math.round((c.done / c.total) * 100) : 0;
    if (c.total >= minOccurrences && c.pct > best) {
      best = c.pct;
      peakWindow = w;
    }
  });
  return { ...counts, peakWindow };
}
