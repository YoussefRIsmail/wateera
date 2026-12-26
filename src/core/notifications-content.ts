/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import type { NotificationTopic } from './types';

export const NOTIFICATION_POOL: Record<NotificationTopic, string[]> = {
  spiritual: [
    'سبحان الله وبحمده، سبحان الله العظيم — خذ نفسًا وابدأ بهدوء.',
    'اللهم بارك في وقتنا وأعنّا على ما ينفعنا.',
    'الاستمرارية الهادئة أحبُّ العمل وأدومه.',
  ],
  encouragement: [
    'خطوة واحدة متقنة اليوم تكفي لتحفظ إيقاعك.',
    'لا تضغط على نفسك — المهم التقدّم الثابت، لا الكمال.',
    'أحسنت بالعودة إلى مسارك بهدوء.',
  ],
  productivity: [
    'ابدأ بأهم كتلة في نافذتك الحالية قبل فتح الرسائل.',
    'قسّم المهمة الثقيلة إلى جلسة تركيز 25 دقيقة فقط.',
    'أغلق التشتّتات لربع ساعة — سترى فارقًا حقيقيًا.',
  ],
};

export function pickNotificationLine(topics: NotificationTopic[], seed = Date.now()): string {
  const pool = topics.flatMap((t) => NOTIFICATION_POOL[t] ?? []);
  if (pool.length === 0) return NOTIFICATION_POOL.productivity[0];
  return pool[Math.abs(seed) % pool.length];
}
