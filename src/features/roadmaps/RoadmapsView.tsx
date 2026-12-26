/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useApp } from '@/app/AppContext';
import { db, getOrCreateDeviceId } from '@/db';
import type { RoadmapTrack, TrackStage } from '@/core/types';
import { createId } from '@/core/cadence';
import { ModalSheet } from '@/components/ModalSheet';
import { BdiMono } from '@/components/BdiMono';

const STAGES: TrackStage[] = ['active', 'next', 'deferred', 'completed'];

export const RoadmapsView: React.FC = () => {
  const { settings, roadmapTracks, milestones, blueprintTasks, dailyTaskLogs, reload } = useApp();
  const isAr = settings.language === 'ar';
  const [stageFilter, setStageFilter] = useState<TrackStage>('active');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [outcome, setOutcome] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const stageLabel = (s: TrackStage) =>
    s === 'active' ? (isAr ? 'نشط الآن' : 'Active')
      : s === 'next' ? (isAr ? 'قريبًا' : 'Next Up')
        : s === 'deferred' ? (isAr ? 'مؤجّل' : 'Deferred')
          : isAr ? 'مُنجز' : 'Completed';

  const visible = roadmapTracks.filter((t) => t.stage === stageFilter);

  const addTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    await db.roadmapTracks.put({
      id: createId('tr'),
      title: title.trim(),
      outcome: outcome.trim(),
      stage: stageFilter,
      targetDate: targetDate || undefined,
      createdAt: now,
      updatedAt: now,
      deviceId: getOrCreateDeviceId(),
    });
    setTitle('');
    setOutcome('');
    setTargetDate('');
    setOpen(false);
    await reload();
  };

  const changeStage = async (track: RoadmapTrack, stage: TrackStage) => {
    await db.roadmapTracks.update(track.id, { stage, updatedAt: new Date().toISOString() });
    await reload();
  };

  const deleteTrack = async (id: string) => {
    const now = new Date().toISOString();
    await db.roadmapTracks.update(id, { deletedAt: now, updatedAt: now });
    await reload();
  };

  const addMilestone = async (trackId: string) => {
    const text = (drafts[trackId] ?? '').trim();
    if (!text) return;
    const now = new Date().toISOString();
    await db.milestones.put({
      id: createId('ms'),
      trackId,
      title: text,
      isDone: false,
      orderIndex: milestones.filter((m) => m.trackId === trackId).length,
      updatedAt: now,
      deviceId: getOrCreateDeviceId(),
    });
    setDrafts((p) => ({ ...p, [trackId]: '' }));
    await reload();
  };

  return (
    <div className="w-full min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">{isAr ? 'المسارات والأهداف' : 'Roadmaps'}</h1>
          <p className="mt-0.5 text-sm text-[var(--secondary)]">
            {isAr ? 'أهداف طويلة المدى مرتبطة مباشرةً بإيقاعك الأسبوعي.' : 'Long-term tracks linked directly to your weekly cadence.'}
          </p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--on-primary)]">
          <Plus className="h-4 w-4" />
          <span>{isAr ? 'مسار جديد' : 'New track'}</span>
        </button>
      </header>

      <div className="flex flex-wrap gap-2">
        {STAGES.map((st) => (
          <button key={st} type="button" onClick={() => setStageFilter(st)} className={`min-h-[42px] rounded-[var(--radius-md)] border px-3.5 text-xs font-medium ${stageFilter === st ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]' : 'border-[var(--border)] bg-[var(--surface)] text-[var(--secondary)]'}`}>
            {stageLabel(st)} (<BdiMono>{roadmapTracks.filter((t) => t.stage === st).length}</BdiMono>)
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="w-card p-6 text-center text-sm text-[var(--secondary)]">{isAr ? 'لا توجد مسارات في هذه المرحلة.' : 'No tracks in this stage.'}</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visible.map((track) => {
            const ms = milestones.filter((m) => m.trackId === track.id).sort((a, b) => a.orderIndex - b.orderIndex);
            const pct = ms.length > 0 ? Math.round((ms.filter((m) => m.isDone).length / ms.length) * 100) : 0;
            const linked = blueprintTasks.filter((bt) => bt.linkedTrackId === track.id && !bt.isArchived);
            return (
              <section key={track.id} className="w-card space-y-4 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[var(--text)]"><bdi>{track.title}</bdi></h2>
                    {track.outcome && <p className="mt-1 text-xs text-[var(--secondary)]"><bdi>{track.outcome}</bdi></p>}
                    {track.targetDate && <p className="mt-1 text-xs text-[var(--primary)]">{isAr ? 'الهدف:' : 'Target:'} <BdiMono>{track.targetDate}</BdiMono></p>}
                  </div>
                  <div className="flex items-center gap-1">
                    <select className="rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--elevated)] px-2 py-1 text-xs" value={track.stage} onChange={(e) => void changeStage(track, e.target.value as TrackStage)}>
                      {STAGES.map((st) => <option key={st} value={st}>{stageLabel(st)}</option>)}
                    </select>
                    <button type="button" onClick={() => void deleteTrack(track.id)} aria-label={isAr ? 'حذف المسار' : 'Delete track'} className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--danger)]">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs"><span className="text-[var(--secondary)]">{isAr ? 'التقدّم' : 'Progress'}</span><BdiMono className="font-semibold text-[var(--done)]">{pct}%</BdiMono></div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--elevated)]"><div className="h-full bg-[var(--done)]" style={{ width: `${pct}%` }} /></div>
                </div>
                <div className="space-y-2">
                  {ms.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 text-sm">
                      <button type="button" onClick={async () => { await db.milestones.update(m.id, { isDone: !m.isDone, updatedAt: new Date().toISOString() }); await reload(); }} className="flex min-w-0 flex-1 items-center gap-2 text-start">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border" style={{ borderColor: m.isDone ? 'var(--done)' : 'var(--border)', backgroundColor: m.isDone ? 'var(--done)' : 'var(--elevated)', color: m.isDone ? 'var(--on-done)' : 'transparent' }}>
                          <Check className="h-3 w-3" />
                        </span>
                        <span className={m.isDone ? 'line-through text-[var(--secondary)]' : 'text-[var(--text)]'}><bdi>{m.title}</bdi></span>
                      </button>
                      <button
                        type="button"
                        aria-label={isAr ? 'حذف المعلم' : 'Delete milestone'}
                        onClick={async () => {
                          const now = new Date().toISOString();
                          await db.milestones.update(m.id, { deletedAt: now, updatedAt: now });
                          await reload();
                        }}
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-[var(--secondary)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center gap-2">
                    <input type="text" className="w-input h-10 flex-1 py-1 text-xs" placeholder={isAr ? 'إضافة معلم...' : 'Add milestone...'} value={drafts[track.id] ?? ''} onChange={(e) => setDrafts((p) => ({ ...p, [track.id]: e.target.value }))} />
                    <button type="button" onClick={() => void addMilestone(track.id)} className="inline-flex h-10 shrink-0 items-center rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-3.5 text-xs font-medium">{isAr ? 'إضافة' : 'Add'}</button>
                  </div>
                </div>
                {linked.length > 0 && (
                  <div className="space-y-1.5 border-t border-[var(--border)] pt-3">
                    {linked.map((lt) => {
                      const logs = dailyTaskLogs.filter((l) => l.blueprintTaskId === lt.id);
                      const lp = logs.length > 0 ? Math.round((logs.filter((l) => l.status === 'done').length / logs.length) * 100) : 0;
                      return (
                        <div key={lt.id} className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--elevated)] px-3 py-2 text-xs">
                          <span className="truncate"><bdi>{lt.title}</bdi></span>
                          <BdiMono className="font-semibold text-[var(--primary)]">{lp}%</BdiMono>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <ModalSheet open={open} onClose={() => setOpen(false)} title={isAr ? 'مسار جديد' : 'New Track'} closeLabel={isAr ? 'إغلاق' : 'Close'}>
        <form onSubmit={(e) => void addTrack(e)} className="space-y-4">
          <input type="text" required autoFocus className="w-input text-sm" placeholder={isAr ? 'عنوان المسار' : 'Track title'} value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea rows={2} className="w-input text-sm" placeholder={isAr ? 'النتيجة المرجوّة' : 'Desired outcome'} value={outcome} onChange={(e) => setOutcome(e.target.value)} />
          <input type="date" className="w-input font-mono text-sm" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--border)] px-4 text-sm text-[var(--secondary)]">{isAr ? 'إلغاء' : 'Cancel'}</button>
            <button type="submit" className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-sm font-medium text-[var(--on-primary)]">{isAr ? 'حفظ' : 'Save'}</button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
};
