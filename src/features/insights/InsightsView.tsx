/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useMemo, useState } from 'react';
import { Clock, Flame, TrendingUp, Zap } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { addDays, toDateKey } from '@/core/cadence';
import { computePeakWindow, computeStreaks } from '@/core/streaks';
import { BdiMono } from '@/components/BdiMono';
import { ModalSheet } from '@/components/ModalSheet';

export const InsightsView: React.FC = () => {
  const { settings, blueprintTasks, dailyTaskLogs, dailyNotes, focusSessions } = useApp();
  const isAr = settings.language === 'ar';
  const [range, setRange] = useState<'12w' | 'month'>('12w');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const streaks = useMemo(
    () => computeStreaks(todayKey, blueprintTasks, dailyTaskLogs, dailyNotes, settings.graceDaysPerWeek),
    [todayKey, blueprintTasks, dailyTaskLogs, dailyNotes, settings.graceDaysPerWeek]
  );
  const windowStats = useMemo(
    () => computePeakWindow(blueprintTasks, dailyTaskLogs, 3),
    [blueprintTasks, dailyTaskLogs]
  );

  const totalFocusMinutes = useMemo(
    () => Math.round(focusSessions.reduce((sum, s) => sum + s.actualSeconds, 0) / 60),
    [focusSessions]
  );

  const dayMap = useMemo(() => {
    const m = new Map<string, { done: number; total: number; isGrace: boolean }>();
    for (const n of dailyNotes) if (n.isGraceDay) m.set(n.dateKey, { done: 0, total: 0, isGrace: true });
    for (const l of dailyTaskLogs) {
      const cur = m.get(l.dateKey) ?? { done: 0, total: 0, isGrace: false };
      cur.total += 1;
      if (l.status === 'done') cur.done += 1;
      m.set(l.dateKey, cur);
    }
    return m;
  }, [dailyTaskLogs, dailyNotes]);

  const cells = useMemo(() => {
    const count = range === '12w' ? 84 : 30;
    return Array.from({ length: count }, (_, idx) => {
      const dk = addDays(todayKey, -(count - 1 - idx));
      const s = dayMap.get(dk);
      return { dateKey: dk, done: s?.done ?? 0, total: s?.total ?? 0, isGrace: s?.isGrace ?? false, ratio: s && s.total > 0 ? s.done / s.total : 0 };
    });
  }, [range, todayKey, dayMap]);

  const cellStyle = (ratio: number, isGrace: boolean): React.CSSProperties => {
    if (isGrace && ratio === 0) return { backgroundColor: 'var(--skipped-soft)', borderColor: 'var(--skipped)' };
    if (ratio <= 0) return { backgroundColor: 'var(--elevated)' };
    if (ratio < 0.35) return { backgroundColor: 'color-mix(in srgb, var(--done) 28%, var(--elevated))' };
    if (ratio < 0.7) return { backgroundColor: 'color-mix(in srgb, var(--done) 58%, var(--elevated))' };
    if (ratio < 1) return { backgroundColor: 'color-mix(in srgb, var(--done) 82%, var(--elevated))' };
    return { backgroundColor: 'var(--done)' };
  };

  const taskRows = useMemo(() => {
    return blueprintTasks
      .filter((t) => !t.isArchived)
      .map((t) => {
        const logs = dailyTaskLogs.filter((l) => l.blueprintTaskId === t.id);
        const done = logs.filter((l) => l.status === 'done').length;
        return { task: t, done, total: logs.length, pct: logs.length > 0 ? Math.round((done / logs.length) * 100) : 0 };
      })
      .filter((r) => r.total > 0)
      .sort((a, b) => b.pct - a.pct);
  }, [blueprintTasks, dailyTaskLogs]);

  const windowName = (w: 'morning' | 'midday' | 'evening' | null) => {
    if (!w) return isAr ? 'قيد الجمع' : 'Gathering';
    return w === 'morning' ? (isAr ? 'الصباح' : 'Morning') : w === 'midday' ? (isAr ? 'منتصف اليوم' : 'Midday') : (isAr ? 'المساء' : 'Evening');
  };

  return (
    <div className="w-full min-w-0 space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-[var(--text)]">{isAr ? 'السِّجل والتحليلات' : 'Momentum & Insights'}</h1>
        <p className="mt-0.5 text-sm text-[var(--secondary)]">
          {isAr ? 'قراءة هادئة لاستمرارية إيقاعك بدون ضغط.' : 'Calm visibility into your weekly consistency.'}
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="w-card p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[var(--secondary)]"><TrendingUp className="h-4 w-4 shrink-0 text-[var(--done)]" /><span className="truncate">{isAr ? 'الالتزام (30 يومًا)' : '30d Consistency'}</span></div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-[var(--text)]"><BdiMono>{streaks.consistency30Pct}%</BdiMono></div>
        </div>
        <div className="w-card p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[var(--secondary)]"><Flame className="h-4 w-4 shrink-0 text-[var(--accent)]" /><span className="truncate">{isAr ? 'السلسلة الحالية' : 'Current Streak'}</span></div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <BdiMono className="text-2xl sm:text-3xl font-bold text-[var(--text)]">{streaks.currentStreak}</BdiMono>
            <span className="text-[11px] text-[var(--secondary)]">{isAr ? 'يوم' : 'd'} ({isAr ? 'أفضل:' : 'best:'} <BdiMono>{streaks.bestStreak}</BdiMono>)</span>
          </div>
        </div>
        <div className="w-card p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[var(--secondary)]"><Zap className="h-4 w-4 shrink-0 text-[var(--primary)]" /><span className="truncate">{isAr ? 'ذروة الطاقة' : 'Peak Window'}</span></div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold text-[var(--text)]">{windowName(windowStats.peakWindow)}</div>
        </div>
        <div className="w-card p-3.5 sm:p-4">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[var(--secondary)]"><Clock className="h-4 w-4 shrink-0 text-[var(--accent)]" /><span className="truncate">{isAr ? 'دقائق التركيز' : 'Focus Minutes'}</span></div>
          <div className="mt-1.5 text-2xl sm:text-3xl font-bold text-[var(--text)]"><BdiMono>{totalFocusMinutes}</BdiMono></div>
        </div>
      </section>

      <section className="w-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text)]">{range === '12w' ? (isAr ? 'خريطة الالتزام (12 أسبوعًا)' : '12-Week Heatmap') : (isAr ? 'الشهر الحالي' : 'Last 30 Days')}</h2>
          <div className="flex gap-1 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] p-1">
            {(['12w', 'month'] as const).map((r) => (
              <button key={r} type="button" onClick={() => setRange(r)} className={`min-h-[34px] rounded-[var(--radius-sm)] px-3 text-xs font-medium ${range === r ? 'bg-[var(--surface)] text-[var(--text)]' : 'text-[var(--secondary)]'}`}>
                {r === '12w' ? (isAr ? '12 أسبوعًا' : '12W') : (isAr ? '30 يومًا' : '30D')}
              </button>
            ))}
          </div>
        </div>

        <div className={`grid gap-1.5 ${range === '12w' ? 'grid-cols-12' : 'grid-cols-6 sm:grid-cols-10'}`}>
          {cells.map((c) => (
            <button
              key={c.dateKey}
              type="button"
              onClick={() => setSelectedDate(c.dateKey)}
              aria-label={`${c.dateKey}: ${c.done}/${c.total}`}
              className="aspect-square w-full rounded-[4px] border border-[var(--border)]"
              style={cellStyle(c.ratio, c.isGrace)}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 text-[11px] text-[var(--secondary)]">
          <span>{isAr ? 'أقل' : 'Less'}</span>
          <span className="h-3 w-3 rounded-[3px] border border-[var(--border)] bg-[var(--elevated)]" />
          <span className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: 'color-mix(in srgb, var(--done) 28%, var(--elevated))' }} />
          <span className="h-3 w-3 rounded-[3px]" style={{ backgroundColor: 'color-mix(in srgb, var(--done) 58%, var(--elevated))' }} />
          <span className="h-3 w-3 rounded-[3px] bg-[var(--done)]" />
          <span>{isAr ? 'أكثر' : 'More'}</span>
          <span className="ms-2 inline-flex items-center gap-1">
            <span className="h-3 w-3 rounded-[3px] border border-[var(--skipped)] bg-[var(--skipped-soft)]" />
            {isAr ? 'سماح' : 'Grace'}
          </span>
        </div>
      </section>

      <section className="w-card space-y-3 p-5">
        <h2 className="text-sm font-semibold text-[var(--text)]">{isAr ? 'التزام المهام المتكررة' : 'Per-task consistency'}</h2>
        {taskRows.length === 0 ? (
          <p className="text-xs text-[var(--secondary)]">{isAr ? 'ابدأ بإنجاز مهامك لعرض النسب.' : 'Complete tasks to see breakdowns.'}</p>
        ) : (
          <div className="space-y-3">
            {taskRows.map((r) => (
              <div key={r.task.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[var(--text)]"><bdi>{r.task.title}</bdi></span>
                  <span className="shrink-0 text-[var(--secondary)]"><BdiMono>{r.pct}%</BdiMono> (<BdiMono>{r.done}/{r.total}</BdiMono>)</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--elevated)]">
                  <div className="h-full bg-[var(--done)]" style={{ width: `${r.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ModalSheet open={selectedDate !== null} onClose={() => setSelectedDate(null)} title={selectedDate ? `${isAr ? 'تفاصيل اليوم' : 'Day detail'} — ${selectedDate}` : ''} closeLabel={isAr ? 'إغلاق' : 'Close'}>
        {selectedDate && (() => {
          const dayLogs = dailyTaskLogs.filter((l) => l.dateKey === selectedDate);
          const taskTitleMap = new Map(blueprintTasks.map((t) => [t.id, t.title]));
          const note = dailyNotes.find((n) => n.dateKey === selectedDate);
          return (
            <div className="space-y-3">
              {note?.isGraceDay && (
                <div className="rounded-[var(--radius-sm)] border border-[var(--skipped)] bg-[var(--skipped-soft)] px-3 py-2 text-xs font-medium text-[var(--skipped)]">
                  {isAr ? 'تم تفعيل يوم سماح في هذا اليوم.' : 'Grace day active on this date.'}
                </div>
              )}
              {note?.reflection && (
                <div className="w-card-elevated p-3 text-sm text-[var(--text)]">
                  <bdi>{note.reflection}</bdi>
                </div>
              )}
              {dayLogs.length === 0 ? (
                <p className="text-xs text-[var(--secondary)]">
                  {isAr ? 'لا توجد مهام مُسجّلة في هذا اليوم.' : 'No tasks logged on this date.'}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {dayLogs.map((l) => (
                    <div key={l.id} className="w-card-elevated flex items-center justify-between gap-2 px-3 py-2 text-xs">
                      <span className="truncate text-[var(--text)]">
                        <bdi>{taskTitleMap.get(l.blueprintTaskId) ?? (isAr ? 'مهمة' : 'Task')}</bdi>
                      </span>
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: l.status === 'done' ? 'var(--done-soft)' : 'var(--elevated)',
                          color: l.status === 'done' ? 'var(--done)' : 'var(--secondary)',
                        }}
                      >
                        {l.status === 'done'
                          ? isAr ? 'منجز' : 'Done'
                          : l.status === 'deferred'
                            ? isAr ? 'مؤجّل' : 'Deferred'
                            : l.status === 'skipped'
                              ? isAr ? 'متجاوز' : 'Skipped'
                              : isAr ? 'معلّق' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </ModalSheet>
    </div>
  );
};
