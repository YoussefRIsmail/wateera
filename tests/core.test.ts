import { describe, expect, it } from 'vitest';
import { detectTimeConflicts, isWithinQuietHours, resolveEnergyWindow } from '@/core/cadence';
import { computePeakWindow, computeStreaks } from '@/core/streaks';
import { compareSemver, isBelowMinimum, isUpdateAvailable } from '@/core/semver';
import { formatHijriDate } from '@/core/hijri';
import type { BlueprintTask, DailyTaskLog } from '@/core/types';

const meta = { updatedAt: '2026-12-26T00:00:00Z', deviceId: 'test' };

describe('cadence engine', () => {
  it('resolves energy windows correctly', () => {
    expect(resolveEnergyWindow('06:30')).toBe('morning');
    expect(resolveEnergyWindow('13:00')).toBe('midday');
    expect(resolveEnergyWindow('21:00')).toBe('evening');
  });

  it('handles overnight quiet hours', () => {
    expect(isWithinQuietHours('23:30', '23:00', '05:00')).toBe(true);
    expect(isWithinQuietHours('03:15', '23:00', '05:00')).toBe(true);
    expect(isWithinQuietHours('12:00', '23:00', '05:00')).toBe(false);
  });

  it('detects overlapping time conflicts on shared weekdays', () => {
    const existing: BlueprintTask[] = [
      { id: '1', blueprintId: 'bp', title: 'Deep Work', daysOfWeek: [1, 2], window: 'morning', startTime: '09:00', durationMinutes: 60, priority: 'core', orderIndex: 0, isArchived: false, ...meta },
    ];
    const conflicts = detectTimeConflicts({ startTime: '09:30', durationMinutes: 30, daysOfWeek: [2, 3] }, existing);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].taskId).toBe('1');
  });
});

describe('streaks & peak window', () => {
  it('respects minimum occurrences guard for peak window', () => {
    const tasks: BlueprintTask[] = [
      { id: 't1', blueprintId: 'bp', title: 'A', daysOfWeek: [1], window: 'morning', priority: 'core', orderIndex: 0, isArchived: false, ...meta },
    ];
    const logs: DailyTaskLog[] = [
      { id: 'l1', dateKey: '2026-12-26', blueprintTaskId: 't1', status: 'done', ...meta },
    ];
    expect(computePeakWindow(tasks, logs, 3).peakWindow).toBeNull();
  });

  it('computes 30-day consistency', () => {
    const tasks: BlueprintTask[] = [
      { id: 't1', blueprintId: 'bp', title: 'A', daysOfWeek: [6], window: 'morning', priority: 'core', orderIndex: 0, isArchived: false, ...meta },
    ];
    const logs: DailyTaskLog[] = [
      { id: 'l1', dateKey: '2026-12-26', blueprintTaskId: 't1', status: 'done', ...meta },
      { id: 'l2', dateKey: '2026-12-25', blueprintTaskId: 't1', status: 'skipped', ...meta },
    ];
    expect(computeStreaks('2026-12-26', tasks, logs, [], 1).consistency30Pct).toBe(50);
  });

  it('returns 0 currentStreak on an empty profile with no completed tasks', () => {
    const tasks: BlueprintTask[] = [
      { id: 't1', blueprintId: 'bp', title: 'A', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], window: 'morning', priority: 'core', orderIndex: 0, isArchived: false, ...meta },
    ];
    const res = computeStreaks('2026-12-26', tasks, [], [], 1);
    expect(res.currentStreak).toBe(0);
    expect(res.consistency30Pct).toBe(0);
  });
});

describe('semver & hijri', () => {
  it('compares semver cleanly', () => {
    expect(compareSemver('1.2.0', '1.1.9')).toBe(1);
    expect(isUpdateAvailable('1.0.1', '1.0.0')).toBe(true);
    expect(isBelowMinimum('0.9.0', '1.0.0')).toBe(true);
  });

  it('formats hijri date safely with offset', () => {
    const res = formatHijriDate(new Date('2026-12-26T12:00:00Z'), 'ar', 0);
    expect(res === null || res.length > 3).toBe(true);
  });
});
