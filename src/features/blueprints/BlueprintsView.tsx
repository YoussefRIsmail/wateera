/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Edit3, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { db, getOrCreateDeviceId } from '@/db';
import type { Blueprint, BlueprintTask, DayOfWeek, EnergyWindow } from '@/core/types';
import { createId, detectTimeConflicts, getOrderedDays } from '@/core/cadence';
import { ModalSheet } from '@/components/ModalSheet';
import { BdiMono } from '@/components/BdiMono';
import { useUiStore } from '@/store/useUiStore';

const WINDOWS: EnergyWindow[] = ['morning', 'midday', 'evening'];
const DAY_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_AR = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
const SHORT_EN = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const BlueprintsView: React.FC = () => {
  const { settings, blueprints, blueprintTasks, roadmapTracks, reload } = useApp();
  const { showToast } = useUiStore();
  const isAr = settings.language === 'ar';
  const orderedDays = useMemo(() => getOrderedDays(settings.weekStart), [settings.weekStart]);

  const activeBp = blueprints.find((b) => b.isActive) ?? blueprints[0] ?? null;
  const currentTasks = useMemo(
    () => (activeBp ? blueprintTasks.filter((t) => t.blueprintId === activeBp.id && !t.isArchived) : []),
    [activeBp, blueprintTasks]
  );

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(new Date().getDay() as DayOfWeek);
  const [bpModal, setBpModal] = useState(false);
  const [bpName, setBpName] = useState('');
  const [taskModal, setTaskModal] = useState(false);
  const [editing, setEditing] = useState<BlueprintTask | null>(null);
  const [title, setTitle] = useState('');
  const [days, setDays] = useState<DayOfWeek[]>([0, 1, 2, 3, 4]);
  const [win, setWin] = useState<EnergyWindow>('morning');
  const [startTime, setStartTime] = useState('');
  const [duration, setDuration] = useState(30);
  const [priority, setPriority] = useState<'core' | 'flexible'>('core');
  const [linkedTrackId, setLinkedTrackId] = useState('');
  const [reminderOffset, setReminderOffset] = useState<string>('none');

  const conflicts = useMemo(
    () => detectTimeConflicts({ id: editing?.id, startTime: startTime || undefined, durationMinutes: duration, daysOfWeek: days }, currentTasks),
    [editing?.id, startTime, duration, days, currentTasks]
  );

  const activate = async (bp: Blueprint) => {
    const now = new Date().toISOString();
    const deviceId = getOrCreateDeviceId();
    await db.transaction('rw', db.blueprints, async () => {
      for (const b of blueprints) {
        await db.blueprints.update(b.id, { isActive: b.id === bp.id, updatedAt: now, deviceId });
      }
    });
    await reload();
  };

  const createBp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bpName.trim()) return;
    const now = new Date().toISOString();
    await db.blueprints.put({
      id: createId('bp'),
      name: bpName.trim(),
      isActive: false,
      createdAt: now,
      updatedAt: now,
      deviceId: getOrCreateDeviceId(),
    });
    setBpName('');
    setBpModal(false);
    await reload();
  };

  const cloneBp = async (bp: Blueprint) => {
    const now = new Date().toISOString();
    const deviceId = getOrCreateDeviceId();
    const newId = createId('bp');
    const src = blueprintTasks.filter((t) => t.blueprintId === bp.id && !t.isArchived);
    await db.transaction('rw', [db.blueprints, db.blueprintTasks], async () => {
      await db.blueprints.put({ id: newId, name: `${bp.name} (${isAr ? 'نسخة' : 'Copy'})`, isActive: false, createdAt: now, updatedAt: now, deviceId });
      await db.blueprintTasks.bulkPut(src.map((t, i) => ({ ...t, id: createId('bt'), blueprintId: newId, orderIndex: i, updatedAt: now, deviceId })));
    });
    await reload();
  };

  const deleteBp = async (bp: Blueprint) => {
    if (bp.isActive) {
      showToast(isAr ? 'فعّل نمطًا آخر أولًا.' : 'Activate another blueprint first.');
      return;
    }
    const now = new Date().toISOString();
    await db.transaction('rw', [db.blueprints, db.blueprintTasks], async () => {
      await db.blueprints.update(bp.id, { deletedAt: now, updatedAt: now });
      const ts = blueprintTasks.filter((t) => t.blueprintId === bp.id);
      for (const t of ts) await db.blueprintTasks.update(t.id, { deletedAt: now, updatedAt: now });
    });
    await reload();
  };

  const openNew = (day?: DayOfWeek) => {
    setEditing(null);
    setTitle('');
    setDays(day !== undefined ? [day] : [0, 1, 2, 3, 4]);
    setWin('morning');
    setStartTime('');
    setDuration(30);
    setPriority('core');
    setLinkedTrackId('');
    setReminderOffset('none');
    setTaskModal(true);
  };

  const openEdit = (task: BlueprintTask) => {
    setEditing(task);
    setTitle(task.title);
    setDays(task.daysOfWeek);
    setWin(task.window);
    setStartTime(task.startTime ?? '');
    setDuration(task.durationMinutes ?? 30);
    setPriority(task.priority);
    setLinkedTrackId(task.linkedTrackId ?? '');
    setReminderOffset(
      task.reminderOffsetMinutes === null || task.reminderOffsetMinutes === undefined
        ? 'none'
        : String(task.reminderOffsetMinutes)
    );
    setTaskModal(true);
  };

  const saveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBp || !title.trim() || days.length === 0) return;
    const now = new Date().toISOString();
    const parsedReminder = reminderOffset === 'none' ? null : Number(reminderOffset);
    await db.blueprintTasks.put({
      id: editing?.id ?? createId('bt'),
      blueprintId: activeBp.id,
      title: title.trim(),
      daysOfWeek: [...days].sort((a, b) => a - b),
      window: win,
      startTime: startTime || undefined,
      durationMinutes: duration || undefined,
      reminderOffsetMinutes: Number.isNaN(parsedReminder) ? null : parsedReminder,
      priority,
      linkedTrackId: linkedTrackId || undefined,
      orderIndex: editing?.orderIndex ?? currentTasks.length,
      isArchived: false,
      updatedAt: now,
      deviceId: getOrCreateDeviceId(),
    });
    setTaskModal(false);
    await reload();
  };

  const deleteTask = async (id: string) => {
    const now = new Date().toISOString();
    await db.blueprintTasks.update(id, { deletedAt: now, updatedAt: now });
    setTaskModal(false);
    await reload();
  };

  return (
    <div className="w-full min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">{isAr ? 'الإيقاع الأسبوعي' : 'Weekly Blueprints'}</h1>
          <p className="mt-0.5 text-sm text-[var(--secondary)]">
            {isAr ? 'بدّل نمط أسبوعك بلمسة واحدة بدون فقدان سجلّك.' : 'Switch weekly modes in one tap without losing history.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setBpModal(true)} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium">
            <Plus className="h-4 w-4" />
            <span>{isAr ? 'نمط جديد' : 'New mode'}</span>
          </button>
          <button type="button" disabled={!activeBp} onClick={() => openNew()} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--on-primary)]">
            <Plus className="h-4 w-4" />
            <span>{isAr ? 'كتلة جديدة' : 'New block'}</span>
          </button>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {blueprints.map((bp) => (
          <div key={bp.id} className="w-card flex flex-col justify-between gap-3 p-4" style={bp.isActive ? { borderColor: 'var(--primary)' } : undefined}>
            <div className="flex items-start justify-between gap-2">
              <span className="font-semibold text-[var(--text)]"><bdi>{bp.name}</bdi></span>
              {bp.isActive && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--done-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--done)]">
                  <Check className="h-3 w-3" />
                  {isAr ? 'نشط' : 'Active'}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between gap-2">
              {!bp.isActive ? (
                <button type="button" onClick={() => void activate(bp)} className="min-h-[36px] rounded-[var(--radius-sm)] bg-[var(--elevated)] px-3 text-xs font-medium text-[var(--primary)]">
                  {isAr ? 'تفعيل' : 'Activate'}
                </button>
              ) : (
                <span className="text-xs text-[var(--secondary)]">
                  <BdiMono>{currentTasks.length}</BdiMono>{' '}
                  {isAr
                    ? currentTasks.length === 1
                      ? 'كتلة'
                      : currentTasks.length === 2
                        ? 'كتلتان'
                        : currentTasks.length <= 10
                          ? 'كتل'
                          : 'كتلة'
                    : 'blocks'}
                </span>
              )}
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => void cloneBp(bp)} aria-label={isAr ? 'نسخ النمط' : 'Clone'} className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--secondary)] hover:bg-[var(--elevated)]">
                  <Copy className="h-4 w-4" />
                </button>
                {!bp.isActive && (
                  <button type="button" onClick={() => void deleteBp(bp)} aria-label={isAr ? 'حذف النمط' : 'Delete'} className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] text-[var(--danger)] hover:bg-[var(--danger-soft)]">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Mobile 7-day grid (never overflows RTL) */}
      <div className="grid w-full min-w-0 grid-cols-7 gap-1 lg:hidden">
        {orderedDays.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setSelectedDay(d)}
            className={`min-h-[42px] min-w-0 rounded-[var(--radius-sm)] border text-xs font-medium ${
              selectedDay === d ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]' : 'border-[var(--border)] bg-[var(--surface)] text-[var(--secondary)]'
            }`}
          >
            {isAr ? SHORT_AR[d] : SHORT_EN[d]}
          </button>
        ))}
      </div>

      <div className="space-y-3 lg:hidden">
        {WINDOWS.map((w) => {
          const items = currentTasks.filter((t) => t.window === w && t.daysOfWeek.includes(selectedDay));
          return (
            <section key={w} className="w-card overflow-hidden">
              <div className="border-b border-[var(--border)] bg-[var(--elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--text)]">
                {w === 'morning' ? (isAr ? 'الصباح' : 'Morning') : w === 'midday' ? (isAr ? 'منتصف اليوم' : 'Midday') : (isAr ? 'المساء' : 'Evening')}
              </div>
              <div className="divide-y divide-[var(--border)]">
                {items.length === 0 ? (
                  <p className="px-4 py-4 text-xs text-[var(--secondary)]">{isAr ? 'لا توجد مهام.' : 'No tasks.'}</p>
                ) : (
                  items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--text)]"><bdi>{item.title}</bdi></div>
                        <div className="text-xs text-[var(--secondary)]">
                          {item.startTime ? <BdiMono>{item.startTime}</BdiMono> : '—'}
                          {item.durationMinutes ? <> · <BdiMono>{item.durationMinutes}m</BdiMono></> : null}
                        </div>
                      </div>
                      <button type="button" onClick={() => openEdit(item)} aria-label={isAr ? 'تعديل الكتلة' : 'Edit'} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--secondary)] hover:bg-[var(--elevated)]">
                        <Edit3 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Desktop 7-column matrix */}
      <div className="hidden grid-cols-7 gap-2.5 lg:grid">
        {orderedDays.map((d) => {
          const items = currentTasks.filter((t) => t.daysOfWeek.includes(d));
          return (
            <section key={d} className="w-card flex min-h-[240px] flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--elevated)] px-3 py-2">
                <span className="text-xs font-semibold text-[var(--text)]">{isAr ? DAY_AR[d] : DAY_EN[d]}</span>
                <button type="button" onClick={() => openNew(d)} aria-label={isAr ? 'إضافة كتلة' : 'Add'} className="inline-flex h-6 w-6 items-center justify-center rounded text-[var(--secondary)] hover:bg-[var(--surface)]">
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="flex-1 space-y-2 p-2">
                {items.map((item) => (
                  <button key={item.id} type="button" onClick={() => openEdit(item)} className="block w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--elevated)] p-2 text-start hover:border-[var(--primary)]">
                    <div className="line-clamp-2 text-xs font-medium text-[var(--text)]"><bdi>{item.title}</bdi></div>
                    {item.startTime && <BdiMono className="mt-1 text-[10px] text-[var(--secondary)]">{item.startTime}</BdiMono>}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <ModalSheet open={bpModal} onClose={() => setBpModal(false)} title={isAr ? 'نمط أسبوعي جديد' : 'New Blueprint'} closeLabel={isAr ? 'إغلاق' : 'Close'}>
        <form onSubmit={(e) => void createBp(e)} className="space-y-4">
          <input type="text" required autoFocus className="w-input text-sm" value={bpName} onChange={(e) => setBpName(e.target.value)} placeholder={isAr ? 'اسم النمط' : 'Blueprint name'} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBpModal(false)} className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--border)] px-4 text-sm text-[var(--secondary)]">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-sm font-medium text-[var(--on-primary)]">{isAr ? 'حفظ' : 'Save'}</button>
          </div>
        </form>
      </ModalSheet>

      <ModalSheet open={taskModal} onClose={() => setTaskModal(false)} title={editing ? (isAr ? 'تعديل الكتلة' : 'Edit Block') : (isAr ? 'كتلة إيقاع جديدة' : 'New Block')} closeLabel={isAr ? 'إغلاق' : 'Close'}>
        <form onSubmit={(e) => void saveTask(e)} className="space-y-4">
          <input type="text" required autoFocus className="w-input text-sm" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isAr ? 'اسم المهمة المتكررة' : 'Block title'} />
          <div className="grid grid-cols-7 gap-1">
            {orderedDays.map((d) => (
              <button key={d} type="button" onClick={() => setDays((p) => p.includes(d) ? p.filter((x) => x !== d) : [...p, d])} className={`min-h-[38px] rounded-[var(--radius-sm)] border text-xs font-medium ${days.includes(d) ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]' : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--secondary)]'}`}>
                {isAr ? SHORT_AR[d] : SHORT_EN[d]}
              </button>
            ))}
          </div>
          {conflicts.length > 0 && (
            <div role="alert" className="flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--skipped)] bg-[var(--skipped-soft)] p-3 text-xs text-[var(--skipped)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {isAr ? 'تنبيه تعارض وقت مع:' : 'Time conflict with:'} <bdi>{conflicts[0].title}</bdi> (<BdiMono>{conflicts[0].startTime}–{conflicts[0].endTime}</BdiMono>)
              </span>
            </div>
          )}
          <div className="grid grid-cols-3 gap-2">
            <select className="w-input text-xs" value={win} onChange={(e) => setWin(e.target.value as EnergyWindow)}>
              <option value="morning">{isAr ? 'الصباح' : 'Morning'}</option>
              <option value="midday">{isAr ? 'منتصف اليوم' : 'Midday'}</option>
              <option value="evening">{isAr ? 'المساء' : 'Evening'}</option>
            </select>
            <input type="time" className="w-input font-mono text-xs" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            <input type="number" min={5} max={480} step={5} className="w-input font-mono text-xs" value={duration} onChange={(e) => setDuration(Number(e.target.value))} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select className="w-input text-xs" value={priority} onChange={(e) => setPriority(e.target.value as 'core' | 'flexible')}>
              <option value="core">{isAr ? 'أساسي' : 'Core'}</option>
              <option value="flexible">{isAr ? 'مرن' : 'Flexible'}</option>
            </select>
            <select className="w-input text-xs" value={reminderOffset} onChange={(e) => setReminderOffset(e.target.value)}>
              <option value="none">{isAr ? 'بدون تذكير' : 'No reminder'}</option>
              <option value="0">{isAr ? 'عند الموعد' : 'At start time'}</option>
              <option value="5">{isAr ? 'قبل 5 دقائق' : '5 min before'}</option>
              <option value="10">{isAr ? 'قبل 10 دقائق' : '10 min before'}</option>
              <option value="15">{isAr ? 'قبل 15 دقيقة' : '15 min before'}</option>
              <option value="30">{isAr ? 'قبل 30 دقيقة' : '30 min before'}</option>
            </select>
          </div>
          <select className="w-input text-xs" value={linkedTrackId} onChange={(e) => setLinkedTrackId(e.target.value)}>
            <option value="">{isAr ? 'بدون مسار' : 'No track'}</option>
            {roadmapTracks.map((tr) => <option key={tr.id} value={tr.id}>{tr.title}</option>)}
          </select>
          <div className="flex items-center justify-between gap-2">
            {editing ? (
              <button type="button" onClick={() => void deleteTask(editing.id)} className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--danger)] px-4 text-xs text-[var(--danger)]">
                {isAr ? 'حذف' : 'Delete'}
              </button>
            ) : <div />}
            <div className="flex gap-2">
              <button type="button" onClick={() => setTaskModal(false)} className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--border)] px-4 text-xs text-[var(--secondary)]">{isAr ? 'إلغاء' : 'Cancel'}</button>
              <button type="submit" className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-xs font-medium text-[var(--on-primary)]">{isAr ? 'حفظ' : 'Save'}</button>
            </div>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
};
