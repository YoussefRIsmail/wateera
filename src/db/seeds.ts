/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { db, getOrCreateDeviceId } from './index';
import type { Blueprint, BlueprintTask, Milestone, RoadmapTrack } from '@/core/types';

export type StarterTemplateId = 'standard' | 'focus' | 'ramadan';

export async function seedStarterTemplates(
  activeTemplate: StarterTemplateId = 'standard',
  lang: 'ar' | 'en' = 'ar'
): Promise<void> {
  const now = new Date().toISOString();
  const deviceId = getOrCreateDeviceId();
  const meta = { updatedAt: now, deviceId };

  const count = await db.blueprints.count();
  if (count > 0) {
    const all = await db.blueprints.toArray();
    const target = all.find((b) => b.id === `bp_${activeTemplate}`) ?? all[0];
    if (target) {
      await db.transaction('rw', db.blueprints, async () => {
        for (const b of all) {
          await db.blueprints.update(b.id, { isActive: b.id === target.id, updatedAt: now, deviceId });
        }
      });
    }
    return;
  }

  const blueprints: Blueprint[] = [
    { id: 'bp_standard', name: lang === 'ar' ? 'الأسبوع القياسي' : 'Standard Week', isActive: activeTemplate === 'standard', createdAt: now, ...meta },
    { id: 'bp_focus', name: lang === 'ar' ? 'وضع التركيز' : 'Focus Mode', isActive: activeTemplate === 'focus', createdAt: now, ...meta },
    { id: 'bp_ramadan', name: lang === 'ar' ? 'رمضان / إجازة' : 'Ramadan / Rest', isActive: activeTemplate === 'ramadan', createdAt: now, ...meta },
  ];

  const tracks: RoadmapTrack[] = [
    {
      id: 'tr_foundations',
      title: lang === 'ar' ? 'بناء روتين صباحي متوازن' : 'Build a Steady Morning Routine',
      outcome: lang === 'ar' ? 'بدء كل يوم عمل بتركيز وهدوء قبل تشتّت الإشعارات.' : 'Start every day calm and focused before notifications hit.',
      stage: 'active',
      createdAt: now,
      ...meta,
    },
  ];

  const milestones: Milestone[] = [
    { id: 'ms_1', trackId: 'tr_foundations', title: lang === 'ar' ? 'الالتزام لمدة 7 أيام متتالية' : 'Complete 7 consecutive days', isDone: false, orderIndex: 0, ...meta },
    { id: 'ms_2', trackId: 'tr_foundations', title: lang === 'ar' ? 'تثبيت وقت جلسة العمل العميق' : 'Lock in deep-work start time', isDone: false, orderIndex: 1, ...meta },
  ];

  const tasks: BlueprintTask[] = [
    { id: 'bt_std_1', blueprintId: 'bp_standard', title: lang === 'ar' ? 'مراجعة أولويات اليوم وتحديد كتلة الإنجاز' : 'Review top priorities for today', daysOfWeek: [0, 1, 2, 3, 4], window: 'morning', startTime: '08:00', durationMinutes: 15, reminderOffsetMinutes: null, priority: 'core', linkedTrackId: 'tr_foundations', orderIndex: 0, isArchived: false, ...meta },
    { id: 'bt_std_2', blueprintId: 'bp_standard', title: lang === 'ar' ? 'جلسة عمل عميق بدون مقاطعات' : 'Uninterrupted deep work block', daysOfWeek: [0, 1, 2, 3, 4], window: 'morning', startTime: '09:00', durationMinutes: 45, reminderOffsetMinutes: 10, priority: 'core', linkedTrackId: 'tr_foundations', orderIndex: 1, isArchived: false, ...meta },
    { id: 'bt_std_3', blueprintId: 'bp_standard', title: lang === 'ar' ? 'مراجعة المنتصف وترتيب الرسائل' : 'Midday check-in & messages batch', daysOfWeek: [0, 1, 2, 3, 4], window: 'midday', startTime: '13:30', durationMinutes: 25, reminderOffsetMinutes: null, priority: 'flexible', orderIndex: 2, isArchived: false, ...meta },
    { id: 'bt_std_4', blueprintId: 'bp_standard', title: lang === 'ar' ? 'قراءة هادئة أو تعلّم مهارة' : 'Quiet reading or skill practice', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], window: 'evening', startTime: '20:30', durationMinutes: 30, reminderOffsetMinutes: null, priority: 'core', orderIndex: 3, isArchived: false, ...meta },
    { id: 'bt_foc_1', blueprintId: 'bp_focus', title: lang === 'ar' ? 'جلسة التركيز الصباحية الكبرى' : 'Primary morning sprint', daysOfWeek: [0, 1, 2, 3, 4, 6], window: 'morning', startTime: '07:30', durationMinutes: 60, reminderOffsetMinutes: 15, priority: 'core', orderIndex: 0, isArchived: false, ...meta },
    { id: 'bt_foc_2', blueprintId: 'bp_focus', title: lang === 'ar' ? 'تقييم الإنجاز اليومي وإغلاق المكتب' : 'Daily shutdown review', daysOfWeek: [0, 1, 2, 3, 4], window: 'evening', startTime: '19:00', durationMinutes: 15, reminderOffsetMinutes: null, priority: 'core', orderIndex: 1, isArchived: false, ...meta },
    { id: 'bt_ram_1', blueprintId: 'bp_ramadan', title: lang === 'ar' ? 'وِرد القراءة والتأمل الصباحي' : 'Morning reading & reflection', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], window: 'morning', startTime: '06:00', durationMinutes: 30, reminderOffsetMinutes: null, priority: 'core', orderIndex: 0, isArchived: false, ...meta },
    { id: 'bt_ram_2', blueprintId: 'bp_ramadan', title: lang === 'ar' ? 'إنجاز خفيف للمهام الأساسية' : 'Light core tasks session', daysOfWeek: [0, 1, 2, 3, 4], window: 'midday', startTime: '12:30', durationMinutes: 45, reminderOffsetMinutes: null, priority: 'flexible', orderIndex: 1, isArchived: false, ...meta },
    { id: 'bt_ram_3', blueprintId: 'bp_ramadan', title: lang === 'ar' ? 'جلسة مسائية هادئة' : 'Calm evening block', daysOfWeek: [0, 1, 2, 3, 4, 5, 6], window: 'evening', startTime: '22:00', durationMinutes: 30, reminderOffsetMinutes: null, priority: 'flexible', orderIndex: 2, isArchived: false, ...meta },
  ];

  await db.transaction(
    'rw',
    [db.blueprints, db.blueprintTasks, db.roadmapTracks, db.milestones],
    async () => {
      await db.blueprints.bulkPut(blueprints);
      await db.blueprintTasks.bulkPut(tasks);
      await db.roadmapTracks.bulkPut(tracks);
      await db.milestones.bulkPut(milestones);
    }
  );
}
