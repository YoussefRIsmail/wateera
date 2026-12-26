/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import type { BlueprintTask, DayOfWeek, EnergyWindow } from './types';

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => Number.parseInt(n, 10) || 0);
  return h * 60 + m;
}

export function resolveEnergyWindow(
  hhmm: string,
  boundaries = { morningStart: '04:00', middayStart: '12:00', eveningStart: '18:00' }
): EnergyWindow {
  const now = timeToMinutes(hhmm);
  const m = timeToMinutes(boundaries.morningStart);
  const mid = timeToMinutes(boundaries.middayStart);
  const ev = timeToMinutes(boundaries.eveningStart);
  if (now >= m && now < mid) return 'morning';
  if (now >= mid && now < ev) return 'midday';
  return 'evening';
}

export function isWithinQuietHours(timeHHMM: string, quietStart: string, quietEnd: string): boolean {
  const now = timeToMinutes(timeHHMM);
  const start = timeToMinutes(quietStart);
  const end = timeToMinutes(quietEnd);
  if (start === end) return false;
  if (start < end) return now >= start && now < end;
  return now >= start || now < end;
}

export interface TimeConflict {
  taskId: string;
  title: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
}

export function detectTimeConflicts(
  candidate: { id?: string; startTime?: string; durationMinutes?: number; daysOfWeek: DayOfWeek[] },
  existing: BlueprintTask[]
): TimeConflict[] {
  if (!candidate.startTime || !candidate.durationMinutes) return [];
  const cStart = timeToMinutes(candidate.startTime);
  const cEnd = cStart + candidate.durationMinutes;
  const conflicts: TimeConflict[] = [];

  for (const task of existing) {
    if (task.isArchived || task.deletedAt || task.id === candidate.id) continue;
    if (!task.startTime || !task.durationMinutes) continue;
    const tStart = timeToMinutes(task.startTime);
    const tEnd = tStart + task.durationMinutes;
    const overlaps = cStart < tEnd && tStart < cEnd;
    if (!overlaps) continue;
    for (const day of candidate.daysOfWeek) {
      if (task.daysOfWeek.includes(day)) {
        const endH = String(Math.floor(tEnd / 60) % 24).padStart(2, '0');
        const endM = String(tEnd % 60).padStart(2, '0');
        conflicts.push({
          taskId: task.id,
          title: task.title,
          day,
          startTime: task.startTime,
          endTime: `${endH}:${endM}`,
        });
        break;
      }
    }
  }
  return conflicts;
}

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const d = fromDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function getOrderedDays(weekStart: DayOfWeek): DayOfWeek[] {
  return Array.from({ length: 7 }, (_, i) => ((weekStart + i) % 7) as DayOfWeek);
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = String(Math.floor(clamped / 60)).padStart(2, '0');
  const s = String(clamped % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
