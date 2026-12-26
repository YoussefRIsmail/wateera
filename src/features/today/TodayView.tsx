/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  Clock,
  Moon,
  Plus,
  RotateCcw,
  SkipForward,
  Sparkles,
  Sun,
  Sunrise,
  Timer,
  Trash2,
} from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { db, getOrCreateDeviceId } from '@/db';
import type { AdHocTask, BlueprintTask, EnergyWindow, TaskStatus } from '@/core/types';
import { addDays, createId, resolveEnergyWindow, toDateKey } from '@/core/cadence';
import { formatGregorianDate, formatHijriDate } from '@/core/hijri';
import { hapticComplete, hapticTap } from '@/platform/haptics';
import { useUiStore } from '@/store/useUiStore';
import { BdiMono } from '@/components/BdiMono';
import { ModalSheet } from '@/components/ModalSheet';

const WINDOWS: EnergyWindow[] = ['morning', 'midday', 'evening'];

export const TodayView: React.FC = () => {
  const { settings, blueprints, blueprintTasks, adHocTasks, dailyTaskLogs, dailyNotes, reload } =
    useApp();
  const { openTimer, showToast } = useUiStore();
  const isAr = settings.language === 'ar';

  const today = useMemo(() => new Date(), []);
  const dateKey = useMemo(() => toDateKey(today), [today]);
  const dow = today.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
  const hhmm = `${String(today.getHours()).padStart(2, '0')}:${String(today.getMinutes()).padStart(2, '0')}`;
  const currentWindow = resolveEnergyWindow(hhmm, settings.windows);
  const hijri = useMemo(
    () => (settings.showHijriDate ? formatHijriDate(today, settings.language, settings.hijriOffsetDays) : null),
    [today, settings.showHijriDate, settings.language, settings.hijriOffsetDays]
  );

  const activeBp = blueprints.find((b) => b.isActive) ?? blueprints[0] ?? null;

  const scheduled = useMemo(() => {
    if (!activeBp) return [];
    return blueprintTasks
      .filter((t) => t.blueprintId === activeBp.id && !t.isArchived && t.daysOfWeek.includes(dow))
      .sort((a, b) => (a.startTime ?? '99:99').localeCompare(b.startTime ?? '99:99') || a.orderIndex - b.orderIndex);
  }, [activeBp, blueprintTasks, dow]);

  const todayAdHoc = useMemo(() => adHocTasks.filter((a) => a.dateKey === dateKey), [adHocTasks, dateKey]);

  const logMap = useMemo(() => {
    const m = new Map<string, TaskStatus>();
    for (const l of dailyTaskLogs) {
      if (l.dateKey === dateKey) m.set(l.blueprintTaskId, l.status);
    }
    return m;
  }, [dailyTaskLogs, dateKey]);

  const currentNote = dailyNotes.find((n) => n.dateKey === dateKey) ?? {
    dateKey,
    reflection: '',
    isGraceDay: false,
    updatedAt: new Date().toISOString(),
    deviceId: getOrCreateDeviceId(),
  };

  const [reflection, setReflection] = useState(currentNote.reflection);
  useEffect(() => {
    setReflection(currentNote.reflection);
  }, [currentNote.reflection]);
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newWindow, setNewWindow] = useState<EnergyWindow>(currentWindow);
  const [newTime, setNewTime] = useState('');
  const [newPriority, setNewPriority] = useState<'core' | 'flexible'>('core');

  const totalCount = scheduled.length + todayAdHoc.length;
  const doneCount =
    scheduled.filter((t) => logMap.get(t.id) === 'done').length +
    todayAdHoc.filter((a) => a.status === 'done').length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const windowLabel = (w: EnergyWindow) => {
    if (w === 'morning') return isAr ? 'نافذة الصباح' : 'Morning Window';
    if (w === 'midday') return isAr ? 'منتصف اليوم' : 'Midday Window';
    return isAr ? 'نافذة المساء' : 'Evening Window';
  };
  const windowRange = (w: EnergyWindow) => {
    if (w === 'morning') return `${settings.windows.morningStart} – ${settings.windows.middayStart}`;
    if (w === 'midday') return `${settings.windows.middayStart} – ${settings.windows.eveningStart}`;
    return `${settings.windows.eveningStart} – ${settings.windows.morningStart}`;
  };
  const windowIcon = (w: EnergyWindow) =>
    w === 'morning' ? <Sunrise className="h-4 w-4" /> : w === 'midday' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />;

  const setBpStatus = async (task: BlueprintTask, status: TaskStatus) => {
    const id = `${dateKey}_${task.id}`;
    const prevLog = await db.dailyTaskLogs.get(id);
    const now = new Date().toISOString();
    const deviceId = getOrCreateDeviceId();
    if (status === 'done') void hapticComplete();
    else void hapticTap();

    await db.dailyTaskLogs.put({
      id,
      dateKey,
      blueprintTaskId: task.id,
      status,
      completedAt: status === 'done' ? now : undefined,
      updatedAt: now,
      deviceId,
    });
    let deferredAdHocId: string | null = null;
    if (status === 'deferred') {
      deferredAdHocId = createId('adh');
      await db.adHocTasks.put({
        id: deferredAdHocId,
        dateKey: addDays(dateKey, 1),
        title: task.title,
        window: task.window,
        startTime: task.startTime,
        priority: task.priority,
        status: 'pending',
        deferredFromDate: dateKey,
        updatedAt: now,
        deviceId,
      });
    }
    await reload();
    showToast(
      status === 'done'
        ? isAr ? 'تم إنجاز المهمة' : 'Task completed'
        : status === 'deferred'
          ? isAr ? 'تم التأجيل للغد' : 'Deferred to tomorrow'
          : isAr ? 'تم تحديث الحالة' : 'Status updated',
      async () => {
        if (prevLog) await db.dailyTaskLogs.put(prevLog);
        else await db.dailyTaskLogs.delete(id);
        if (deferredAdHocId) await db.adHocTasks.delete(deferredAdHocId);
        await reload();
      }
    );
  };

  const setAdHocStatus = async (task: AdHocTask, status: TaskStatus) => {
    const prev = { ...task };
    const now = new Date().toISOString();
    if (status === 'done') void hapticComplete();
    else void hapticTap();
    if (status === 'deferred') {
      await db.adHocTasks.update(task.id, {
        dateKey: addDays(dateKey, 1),
        status: 'pending',
        deferredFromDate: dateKey,
        updatedAt: now,
      });
    } else {
      await db.adHocTasks.update(task.id, {
        status,
        completedAt: status === 'done' ? now : undefined,
        updatedAt: now,
      });
    }
    await reload();
    showToast(isAr ? 'تم التحديث' : 'Updated', async () => {
      await db.adHocTasks.put(prev);
      await reload();
    });
  };

  const deleteAdHoc = async (task: AdHocTask) => {
    const prev = { ...task };
    await db.adHocTasks.update(task.id, { deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    await reload();
    showToast(isAr ? 'تم حذف المهمة' : 'Task deleted', async () => {
      await db.adHocTasks.put(prev);
      await reload();
    });
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const now = new Date().toISOString();
    await db.adHocTasks.put({
      id: createId('adh'),
      dateKey,
      title: newTitle.trim(),
      window: newWindow,
      startTime: newTime || undefined,
      priority: newPriority,
      status: 'pending',
      updatedAt: now,
      deviceId: getOrCreateDeviceId(),
    });
    setNewTitle('');
    setNewTime('');
    setAddOpen(false);
    await reload();
  };

  const saveNote = async (patch: { reflection?: string; isGraceDay?: boolean }) => {
    await db.dailyNotes.put({
      dateKey,
      reflection: patch.reflection ?? reflection,
      isGraceDay: patch.isGraceDay ?? currentNote.isGraceDay,
      updatedAt: new Date().toISOString(),
      deviceId: getOrCreateDeviceId(),
    });
    await reload();
  };

  return (
    <div className="w-full min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--primary)]">
            {activeBp ? <bdi>{activeBp.name}</bdi> : isAr ? 'وَتيرة' : 'Wateera'}
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-[var(--text)]">
            {formatGregorianDate(today, settings.language)}
          </h1>
          {hijri && <p className="mt-0.5 text-xs text-[var(--secondary)]">{hijri}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void saveNote({ isGraceDay: !currentNote.isGraceDay })}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border px-3 text-xs font-medium ${
              currentNote.isGraceDay
                ? 'border-[var(--skipped)] bg-[var(--skipped-soft)] text-[var(--skipped)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--secondary)]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>{currentNote.isGraceDay ? (isAr ? 'يوم سماح مُفعّل' : 'Grace day active') : (isAr ? 'يوم سماح' : 'Grace day')}</span>
          </button>

          <button
            type="button"
            onClick={() => { setNewWindow(currentWindow); setAddOpen(true); }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--on-primary)]"
          >
            <Plus className="h-4 w-4" />
            <span>{isAr ? 'مهمة لليوم' : 'Add task'}</span>
          </button>
        </div>
      </header>

      <section className="w-card p-4">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="text-[var(--secondary)]">
            <BdiMono className="font-semibold text-[var(--text)]">{doneCount}</BdiMono>{' '}
            {isAr ? 'مُنجز من' : 'of'}{' '}
            <BdiMono className="font-semibold text-[var(--text)]">{totalCount}</BdiMono>
          </span>
          <BdiMono className="font-semibold text-[var(--done)]">{progressPct}%</BdiMono>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--elevated)]">
          <div className="h-full bg-[var(--done)] transition-all duration-300" style={{ width: `${progressPct}%` }} />
        </div>
      </section>

      {totalCount === 0 && (
        <div className="w-card p-6 text-center text-sm text-[var(--secondary)]">
          {isAr
            ? 'يوم هادئ — أضف مهمة لليوم أو أنشئ نمطًا في تبويب الإيقاع.'
            : 'Quiet day — add a one-off task or configure a blueprint.'}
        </div>
      )}

      <div className="space-y-4">
        {WINDOWS.map((win) => {
          const isCurrent = win === currentWindow;
          const btItems = scheduled.filter((t) => t.window === win);
          const adItems = todayAdHoc.filter((a) => a.window === win);
          return (
            <section
              key={win}
              className="w-card min-w-0 overflow-hidden"
              style={isCurrent ? { borderColor: 'var(--accent)', borderInlineStartWidth: '4px' } : undefined}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--elevated)] px-4 py-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span style={{ color: isCurrent ? 'var(--accent)' : 'var(--secondary)' }}>
                    {windowIcon(win)}
                  </span>
                  <h2 className="truncate text-sm font-semibold text-[var(--text)]">{windowLabel(win)}</h2>
                  {isCurrent && (
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]">
                      {isAr ? 'الآن' : 'Active'}
                    </span>
                  )}
                </div>
                <BdiMono className="shrink-0 text-xs text-[var(--secondary)]">{windowRange(win)}</BdiMono>
              </div>

              <div className="divide-y divide-[var(--border)]">
                {btItems.length === 0 && adItems.length === 0 && (
                  <p className="px-4 py-4 text-xs text-[var(--secondary)]">
                    {isAr ? 'لا توجد مهام مجدولة في هذه النافذة.' : 'No tasks in this window.'}
                  </p>
                )}

                {btItems.map((task) => {
                  const status = logMap.get(task.id) ?? 'pending';
                  const isDone = status === 'done';
                  return (
                    <div key={task.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <button
                          type="button"
                          onClick={() => void setBpStatus(task, isDone ? 'pending' : 'done')}
                          aria-label={isDone ? (isAr ? 'استعادة' : 'Restore') : (isAr ? 'إنجاز' : 'Complete')}
                          className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border"
                          style={{
                            borderColor: isDone ? 'var(--done)' : 'var(--border)',
                            backgroundColor: isDone ? 'var(--done)' : 'var(--elevated)',
                            color: isDone ? 'var(--on-done)' : 'transparent',
                          }}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className={`text-sm font-medium ${isDone ? 'line-through text-[var(--secondary)]' : 'text-[var(--text)]'}`}>
                            <bdi>{task.title}</bdi>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--secondary)]">
                            {task.startTime && (
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                <BdiMono>{task.startTime}</BdiMono>
                              </span>
                            )}
                            {task.durationMinutes && <BdiMono>{task.durationMinutes}m</BdiMono>}
                            <span className="rounded bg-[var(--elevated)] px-1.5 py-0.5 text-[11px] text-[var(--primary)]">
                              {task.priority === 'core' ? (isAr ? 'أساسي' : 'Core') : (isAr ? 'مرن' : 'Flexible')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openTimer(task.title, task.durationMinutes ?? 25, task.id)}
                          aria-label={isAr ? 'تركيز' : 'Focus'}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--secondary)] hover:bg-[var(--elevated)] hover:text-[var(--accent)]"
                        >
                          <Timer className="h-4 w-4" />
                        </button>
                        {status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void setBpStatus(task, 'deferred')}
                              aria-label={isAr ? 'تأجيل للغد' : 'Defer'}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--secondary)] hover:bg-[var(--elevated)]"
                            >
                              <CalendarPlus className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void setBpStatus(task, 'skipped')}
                              aria-label={isAr ? 'تجاوز' : 'Skip'}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--secondary)] hover:bg-[var(--elevated)]"
                            >
                              <SkipForward className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void setBpStatus(task, 'pending')}
                            aria-label={isAr ? 'استعادة' : 'Restore'}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--secondary)] hover:bg-[var(--elevated)]"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}

                {adItems.map((task) => {
                  const isDone = task.status === 'done';
                  return (
                    <div key={task.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <button
                          type="button"
                          onClick={() => void setAdHocStatus(task, isDone ? 'pending' : 'done')}
                          aria-label={isAr ? 'إنجاز' : 'Complete'}
                          className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border"
                          style={{
                            borderColor: isDone ? 'var(--done)' : 'var(--border)',
                            backgroundColor: isDone ? 'var(--done)' : 'var(--elevated)',
                            color: isDone ? 'var(--on-done)' : 'transparent',
                          }}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className={`text-sm font-medium ${isDone ? 'line-through text-[var(--secondary)]' : 'text-[var(--text)]'}`}>
                            <bdi>{task.title}</bdi>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-xs text-[var(--secondary)]">
                            {task.startTime && <BdiMono>{task.startTime}</BdiMono>}
                            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] text-[var(--accent)]">
                              {isAr ? 'اليوم فقط' : 'Today only'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openTimer(task.title, task.durationMinutes ?? 25, task.id)}
                          aria-label={isAr ? 'تركيز' : 'Focus'}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--secondary)] hover:bg-[var(--elevated)]"
                        >
                          <Timer className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteAdHoc(task)}
                          aria-label={isAr ? 'حذف' : 'Delete'}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <section className="w-card p-4">
        <label htmlFor="daily-ref" className="mb-2 block text-xs font-medium text-[var(--secondary)]">
          {isAr ? 'ملاحظة ختام اليوم (سطر واحد)' : 'Daily 1-line reflection'}
        </label>
        <div className="flex gap-2">
          <input
            id="daily-ref"
            type="text"
            className="w-input text-sm"
            placeholder={isAr ? 'ما الذي ساعدك على حفظ إيقاعك اليوم؟' : 'What kept your cadence steady today?'}
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            onBlur={() => void saveNote({ reflection })}
          />
          <button
            type="button"
            onClick={() => void saveNote({ reflection })}
            className="min-h-[44px] shrink-0 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-4 text-xs font-medium"
          >
            {isAr ? 'حفظ' : 'Save'}
          </button>
        </div>
      </section>

      <ModalSheet open={addOpen} onClose={() => setAddOpen(false)} title={isAr ? 'مهمة مؤقتة لليوم' : 'Add task for today'} closeLabel={isAr ? 'إغلاق' : 'Close'}>
        <form onSubmit={(e) => void handleAdd(e)} className="space-y-4">
          <input
            type="text"
            required
            autoFocus
            className="w-input text-sm"
            placeholder={isAr ? 'عنوان المهمة' : 'Task title'}
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-medium text-[var(--secondary)]">
              <span>{isAr ? 'النافذة' : 'Window'}</span>
              <select className="w-input text-sm" value={newWindow} onChange={(e) => setNewWindow(e.target.value as EnergyWindow)}>
                {WINDOWS.map((w) => (
                  <option key={w} value={w}>{windowLabel(w)}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-[var(--secondary)]">
              <span>{isAr ? 'الوقت (اختياري)' : 'Time (optional)'}</span>
              <input type="time" className="w-input font-mono text-sm" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
            </label>
          </div>
          <div className="flex gap-2">
            {(['core', 'flexible'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setNewPriority(p)}
                className={`min-h-[40px] flex-1 rounded-[var(--radius-md)] border text-xs font-medium ${
                  newPriority === p ? 'border-[var(--primary)] bg-[var(--elevated)] text-[var(--text)]' : 'border-[var(--border)] text-[var(--secondary)]'
                }`}
              >
                {p === 'core' ? (isAr ? 'أساسي' : 'Core') : (isAr ? 'مرن' : 'Flexible')}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--border)] px-4 text-sm text-[var(--secondary)]">
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button type="submit" className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-sm font-medium text-[var(--on-primary)]">
              {isAr ? 'حفظ' : 'Save'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
};
