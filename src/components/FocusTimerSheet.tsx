/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ModalSheet } from './ModalSheet';
import { BdiMono } from './BdiMono';
import { useUiStore } from '@/store/useUiStore';
import { createId, formatTimer, toDateKey } from '@/core/cadence';
import { hapticComplete, hapticTap } from '@/platform/haptics';
import { db, getOrCreateDeviceId } from '@/db';
import { resolveEnergyWindow } from '@/core/cadence';

interface FocusTimerSheetProps {
  isAr: boolean;
  onSessionSaved?: () => Promise<void>;
}

const PRESETS = [15, 25, 45, 60];

export const FocusTimerSheet: React.FC<FocusTimerSheetProps> = ({ isAr, onSessionSaved }) => {
  const { timer, closeTimer, setTimerDuration, toggleTimer, resetTimer, syncRemaining, showToast } =
    useUiStore();
  const [remaining, setRemaining] = useState(timer.pausedRemainingSec);

  useEffect(() => {
    const update = () => {
      const { remaining: rem, completedNow } = syncRemaining();
      setRemaining(rem);
      if (completedNow) {
        void hapticComplete();
        const now = new Date();
        const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        void db.focusSessions
          .put({
            id: createId('fs'),
            dateKey: toDateKey(now),
            taskId: timer.taskId,
            taskTitle: timer.taskTitle || (isAr ? 'جلسة تركيز' : 'Focus session'),
            window: resolveEnergyWindow(hhmm),
            startedAt: timer.startedAt ?? now.toISOString(),
            plannedSeconds: timer.plannedSeconds,
            actualSeconds: timer.plannedSeconds,
            completed: true,
            updatedAt: now.toISOString(),
            deviceId: getOrCreateDeviceId(),
          })
          .then(() => onSessionSaved?.());
        showToast(isAr ? 'اكتملت جلسة التركيز — أحسنت.' : 'Focus session complete — well done.');
      }
    };
    update();
    if (!timer.isRunning) return;
    const id = window.setInterval(update, 250);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, [timer.isRunning, timer.endAt, timer.pausedRemainingSec, timer.taskId, timer.taskTitle, timer.startedAt, timer.plannedSeconds, syncRemaining, showToast, isAr, onSessionSaved]);

  const pct = timer.plannedSeconds > 0
    ? Math.min(100, Math.round(((timer.plannedSeconds - remaining) / timer.plannedSeconds) * 100))
    : 0;

  return (
    <ModalSheet
      open={timer.isOpen}
      onClose={closeTimer}
      title={isAr ? 'جلسة تركيز' : 'Focus Session'}
      closeLabel={isAr ? 'إغلاق' : 'Close'}
    >
      <div className="flex flex-col items-center gap-6 py-2">
        <p className="text-center text-sm text-[var(--secondary)]">
          <bdi>{timer.taskTitle}</bdi>
        </p>

        <div className="text-6xl font-semibold text-[var(--text)]">
          <BdiMono>{formatTimer(remaining)}</BdiMono>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--elevated)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {PRESETS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => { void hapticTap(); setTimerDuration(m); }}
              className={`min-h-[40px] rounded-[var(--radius-md)] border px-4 text-xs font-medium ${
                timer.plannedSeconds === m * 60
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--secondary)]'
              }`}
            >
              <BdiMono>{m}</BdiMono> {isAr ? 'د' : 'm'}
            </button>
          ))}
        </div>

        <div className="flex w-full items-center gap-3">
          <button
            type="button"
            onClick={() => { void hapticTap(); toggleTimer(); }}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 font-medium text-[var(--on-primary)]"
          >
            {timer.isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{timer.isRunning ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'بدء' : 'Start')}</span>
          </button>
          <button
            type="button"
            onClick={() => { void hapticTap(); resetTimer(); }}
            aria-label={isAr ? 'إعادة' : 'Reset'}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </ModalSheet>
  );
};
