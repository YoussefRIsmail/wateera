/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ModalSheet } from './ModalSheet';
import { BdiMono } from './BdiMono';
import { useUiStore } from '@/store/useUiStore';
import { createId, formatTimer, resolveEnergyWindow, toDateKey } from '@/core/cadence';
import { hapticComplete, hapticTap } from '@/platform/haptics';
import {
  setAmbientVolume,
  startAmbientSound,
  stopAmbientSound,
  type AmbientSoundId,
} from '@/platform/ambientAudio';
import { db, getOrCreateDeviceId } from '@/db';

interface FocusTimerSheetProps {
  isAr: boolean;
  onSessionSaved?: () => Promise<void>;
}

const PRESETS = [15, 25, 45, 60];
const SOUNDS: Array<{ id: AmbientSoundId; ar: string; en: string }> = [
  { id: 'off', ar: 'صامت', en: 'Silent' },
  { id: 'rain', ar: 'مطر هادئ', en: 'Soft rain' },
  { id: 'brown', ar: 'تركيز عميق', en: 'Brown noise' },
  { id: 'waves', ar: 'نسيم البحر', en: 'Waves' },
];

export const FocusTimerSheet: React.FC<FocusTimerSheetProps> = ({ isAr, onSessionSaved }) => {
  const { timer, closeTimer, setTimerDuration, toggleTimer, resetTimer, syncRemaining, showToast } =
    useUiStore();
  const [remaining, setRemaining] = useState(timer.pausedRemainingSec);
  const [sound, setSound] = useState<AmbientSoundId>('off');
  const [volume, setVolume] = useState(0.5);

  useEffect(() => {
    if (timer.isOpen && timer.isRunning && sound !== 'off') {
      startAmbientSound(sound, volume);
    } else {
      stopAmbientSound();
    }
    return () => {
      if (!timer.isOpen) stopAmbientSound();
    };
  }, [timer.isOpen, timer.isRunning, sound, volume]);

  useEffect(() => {
    setAmbientVolume(volume);
  }, [volume]);

  useEffect(() => {
    const update = () => {
      const { remaining: rem, completedNow } = syncRemaining();
      setRemaining(rem);
      if (completedNow) {
        stopAmbientSound();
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
  }, [
    timer.isRunning,
    timer.endAt,
    timer.pausedRemainingSec,
    timer.taskId,
    timer.taskTitle,
    timer.startedAt,
    timer.plannedSeconds,
    syncRemaining,
    showToast,
    isAr,
    onSessionSaved,
  ]);

  const pct =
    timer.plannedSeconds > 0
      ? Math.min(100, Math.round(((timer.plannedSeconds - remaining) / timer.plannedSeconds) * 100))
      : 0;

  return (
    <ModalSheet
      open={timer.isOpen}
      onClose={() => {
        stopAmbientSound();
        closeTimer();
      }}
      title={isAr ? 'جلسة تركيز' : 'Focus Session'}
      closeLabel={isAr ? 'إغلاق' : 'Close'}
    >
      <div className="flex flex-col items-center gap-5 py-2">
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
              onClick={() => {
                void hapticTap();
                setTimerDuration(m);
              }}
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

        {/* Ambient Focus Sounds */}
        <div className="w-full space-y-2.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] p-3">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--secondary)]">
            <span className="inline-flex items-center gap-1.5">
              {sound === 'off' ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-[var(--primary)]" />}
              <span>{isAr ? 'أصوات التركيز المحيطية' : 'Ambient focus sounds'}</span>
            </span>
            {sound !== 'off' && <BdiMono>{Math.round(volume * 100)}%</BdiMono>}
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {SOUNDS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  void hapticTap();
                  setSound(s.id);
                  if (timer.isRunning && s.id !== 'off') startAmbientSound(s.id, volume);
                  else if (s.id === 'off') stopAmbientSound();
                }}
                className={`min-h-[36px] rounded-[var(--radius-sm)] border px-2 text-[11px] font-medium ${
                  sound === s.id
                    ? 'border-[var(--primary)] bg-[var(--surface)] text-[var(--primary)]'
                    : 'border-transparent text-[var(--secondary)]'
                }`}
              >
                {isAr ? s.ar : s.en}
              </button>
            ))}
          </div>
          {sound !== 'off' && (
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={volume}
              aria-label={isAr ? 'مستوى الصوت المحيطي' : 'Ambient volume'}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-full accent-[var(--primary)]"
            />
          )}
        </div>

        <div className="flex w-full items-center gap-3">
          <button
            type="button"
            onClick={() => {
              void hapticTap();
              toggleTimer();
            }}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 font-medium text-[var(--on-primary)]"
          >
            {timer.isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>
              {timer.isRunning ? (isAr ? 'إيقاف مؤقت' : 'Pause') : isAr ? 'بدء' : 'Start'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              void hapticTap();
              stopAmbientSound();
              resetTimer();
            }}
            aria-label={isAr ? 'إعادة المؤقت' : 'Reset timer'}
            className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] text-[var(--text)]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>
    </ModalSheet>
  );
};
