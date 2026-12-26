/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Flag,
  Layers,
  ShieldCheck,
  Sunrise,
  Timer,
} from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { useApp } from '@/app/AppContext';
import { seedStarterTemplates, type StarterTemplateId } from '@/db/seeds';
import type { ThemeId } from '@/core/types';
import { requestNotificationPermission } from '@/platform/notifications';

const THEME_OPTIONS: Array<{ id: ThemeId; ar: string; en: string; swatch: string }> = [
  { id: 'stone', ar: 'حجر معماري', en: 'Stone', swatch: '#0F4C5C' },
  { id: 'obsidian', ar: 'ليل أوبسيديان', en: 'Obsidian', swatch: '#2A8C9E' },
  { id: 'sand', ar: 'رمال دافئة', en: 'Sand', swatch: '#8C4A27' },
  { id: 'sage', ar: 'ندى الزيتون', en: 'Sage', swatch: '#1F5E4B' },
  { id: 'sapphire', ar: 'ياقوت ليلي', en: 'Sapphire', swatch: '#38BDF8' },
  { id: 'espresso', ar: 'قهوة وذهب', en: 'Espresso', swatch: '#D4A359' },
];

const INTRO_SLIDES = [
  {
    icon: Sunrise,
    colorVar: 'var(--accent)',
    titleAr: 'ثلاث نوافذ طاقة واضحة',
    titleEn: 'Three Clear Energy Windows',
    descAr:
      'بدل قائمة مهام مزدحمة بلا نهاية، وزّع يومك بذكاء على الصباح، ومنتصف اليوم، والمساء وفق طاقتك الحقيقية.',
    descEn:
      'Replace overwhelming to-do lists with Morning, Midday, and Evening windows aligned to your natural rhythm.',
  },
  {
    icon: Layers,
    colorVar: 'var(--primary)',
    titleAr: 'أنماط أسبوعية مرنة بلمسة واحدة',
    titleEn: 'One-Tap Weekly Blueprints',
    descAr:
      'بدّل بين الأسبوع القياسي، وضع التركيز، أو رمضان والإجازة فورًا دون أن تفقد أي سجل أو سلسلة التزام.',
    descEn:
      'Switch smoothly between Standard, Focus, or Ramadan/Rest modes without losing your history or streaks.',
  },
  {
    icon: Timer,
    colorVar: 'var(--done)',
    titleAr: 'تركيز عميق وتذكيرات هادئة',
    titleEn: 'Deep Focus & Calm Reminders',
    descAr:
      'مؤقت تركيز بأصوات محيطية مدمجة، وإشعارات مجدولة تحترم ساعات الهدوء، ومسارات أهداف مرتبطة بإيقاعك.',
    descEn:
      'Built-in focus timer with ambient sounds, quiet-hours-aware reminders, and long-term roadmaps.',
  },
  {
    icon: Flag,
    colorVar: 'var(--primary)',
    titleAr: 'خصوصية محلية ومزامنة اختيارية',
    titleEn: 'Local-First & Optional Sync',
    descAr:
      'بياناتك محفوظة بالكامل على جهازك وتعمل أوفلاين بدون حساب إجباري، مع نسخ مشفّر ومزامنة Google عند رغبتك.',
    descEn:
      'Everything lives offline on your device with optional encrypted backups and Google Drive sync.',
  },
];

export const OnboardingView: React.FC = () => {
  const { settings, reload, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  // Total steps: 0 = Intro walkthrough (4 sub-slides), 1 = Starter Mode, 2 = Rhythm & Reminders, 3 = Theme
  const [phase, setPhase] = useState<0 | 1 | 2 | 3>(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [template, setTemplate] = useState<StarterTemplateId>('standard');
  const [morningStart, setMorningStart] = useState(settings.windows.morningStart);
  const [eveningStart, setEveningStart] = useState(settings.windows.eveningStart);
  const [enableNotif, setEnableNotif] = useState(false);
  const [busy, setBusy] = useState(false);

  const finish = async (tpl: StarterTemplateId) => {
    setBusy(true);
    try {
      await seedStarterTemplates(tpl, settings.language);
      let notifGranted = false;
      if (enableNotif) {
        notifGranted = (await requestNotificationPermission()) === 'granted';
      }
      await updateSettings({
        onboardingCompleted: true,
        notificationsEnabled: notifGranted,
        windows: {
          ...settings.windows,
          morningStart,
          eveningStart,
        },
      });
      await reload();
    } finally {
      setBusy(false);
    }
  };

  const progressCurrent = phase === 0 ? 1 : phase + 1;
  const SlideIcon = INTRO_SLIDES[slideIdx].icon;

  return (
    <div className="flex min-h-dvh w-full flex-col justify-between bg-[var(--canvas)] px-[var(--page-px)] pt-[calc(var(--safe-top)+1rem)] pb-[calc(var(--safe-bottom)+1.25rem)] md:items-center md:justify-center md:py-10">
      <div className="flex w-full min-w-0 flex-1 flex-col justify-between gap-6 md:max-w-lg md:flex-none md:gap-8 md:rounded-2xl md:border md:border-[var(--border)] md:bg-[var(--surface)] md:p-8">
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <BrandMark size={34} />
              <span className="text-lg font-bold text-[var(--text)]">
                {isAr ? 'وَتيرة' : 'Wateera'}
              </span>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void finish('standard')}
              className="min-h-[44px] px-2 text-xs font-medium text-[var(--secondary)] hover:text-[var(--text)]"
            >
              {isAr ? 'تخطّي والبدء فورًا' : 'Skip & start now'}
            </button>
          </div>

          {/* Step progress bar */}
          <div className="flex gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-1.5 flex-1 rounded-full transition-colors"
                style={{
                  backgroundColor: n <= progressCurrent ? 'var(--primary)' : 'var(--elevated)',
                }}
              />
            ))}
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center py-4">
        {/* Phase 0: App functions carousel */}
        {phase === 0 && (
          <div className="space-y-6 text-center">
            <div
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-[var(--border)] bg-[var(--elevated)]"
              style={{ color: INTRO_SLIDES[slideIdx].colorVar }}
            >
              <SlideIcon className="h-10 w-10" />
            </div>

            <div className="space-y-3">
              <h1 className="text-[length:var(--text-h1)] font-bold leading-snug text-[var(--text)]">
                {isAr ? INTRO_SLIDES[slideIdx].titleAr : INTRO_SLIDES[slideIdx].titleEn}
              </h1>
              <p className="mx-auto max-w-sm text-sm leading-relaxed text-[var(--secondary)]">
                {isAr ? INTRO_SLIDES[slideIdx].descAr : INTRO_SLIDES[slideIdx].descEn}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2 pt-2">
              {INTRO_SLIDES.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`${isAr ? 'شريحة' : 'Slide'} ${i + 1}`}
                  onClick={() => setSlideIdx(i)}
                  className="h-2.5 rounded-full transition-all"
                  style={{
                    width: i === slideIdx ? 28 : 10,
                    backgroundColor: i === slideIdx ? 'var(--primary)' : 'var(--border)',
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Phase 1: Starter Mode */}
        {phase === 1 && (
          <div className="space-y-3">
            <h1 className="text-xl font-bold text-[var(--text)]">
              {isAr ? 'اختر نمط البداية' : 'Choose a starter mode'}
            </h1>
            <p className="text-xs text-[var(--secondary)]">
              {isAr
                ? 'يمكنك تعديل كل المهام أو التبديل بين الأنماط لاحقًا بلمسة واحدة.'
                : 'You can customize tasks or switch modes anytime later.'}
            </p>
            {(
              [
                {
                  id: 'standard',
                  ar: 'الأسبوع القياسي',
                  descAr: 'توازن عملي بين العمل العميق، المراجعة، والقراءة اليومية.',
                  en: 'Standard Week',
                  descEn: 'Balanced rhythm of deep work, check-ins, and quiet reading.',
                },
                {
                  id: 'focus',
                  ar: 'وضع التركيز',
                  descAr: 'جلسات إنجاز مكثّفة صباحًا مع مراجعة إغلاق يومية.',
                  en: 'Focus Mode',
                  descEn: 'High-output morning sprints with an evening shutdown review.',
                },
                {
                  id: 'ramadan',
                  ar: 'رمضان / إجازة',
                  descAr: 'إيقاع هادئ يبدأ باكرًا مع مهام خفيفة ومرنة.',
                  en: 'Ramadan / Rest',
                  descEn: 'Gentle pace starting early with flexible light blocks.',
                },
              ] as const
            ).map((item) => {
              const active = template === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTemplate(item.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border p-4 text-start transition-colors ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--elevated)]'
                      : 'border-[var(--border)] bg-[var(--surface)]'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-semibold text-[var(--text)]">
                      {isAr ? item.ar : item.en}
                    </div>
                    <div className="text-xs text-[var(--secondary)]">
                      {isAr ? item.descAr : item.descEn}
                    </div>
                  </div>
                  {active && <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--primary)]" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Phase 2: Quick Cadence & Notifications */}
        {phase === 2 && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-[var(--text)]">
              {isAr ? 'اضبط بداية يومك وتذكيراتك' : 'Set your daily rhythm'}
            </h1>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-medium text-[var(--secondary)]">
                <span>{isAr ? 'بداية الصباح' : 'Morning start'}</span>
                <input
                  type="time"
                  className="w-input font-mono text-sm"
                  value={morningStart}
                  onChange={(e) => setMorningStart(e.target.value)}
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[var(--secondary)]">
                <span>{isAr ? 'بداية المساء' : 'Evening start'}</span>
                <input
                  type="time"
                  className="w-input font-mono text-sm"
                  value={eveningStart}
                  onChange={(e) => setEveningStart(e.target.value)}
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => setEnableNotif((v) => !v)}
              className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border p-4 text-start ${
                enableNotif
                  ? 'border-[var(--done)] bg-[var(--done-soft)]'
                  : 'border-[var(--border)] bg-[var(--surface)]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Bell className={`h-5 w-5 shrink-0 ${enableNotif ? 'text-[var(--done)]' : 'text-[var(--secondary)]'}`} />
                <div>
                  <div className="text-sm font-semibold text-[var(--text)]">
                    {isAr ? 'تفعيل التذكيرات الهادئة' : 'Enable calm reminders'}
                  </div>
                  <div className="text-xs text-[var(--secondary)]">
                    {isAr
                      ? 'تنبيهات ذكية لمهامك الموقوتة مع احترام ساعات الهدوء.'
                      : 'Smart reminders for scheduled blocks honoring quiet hours.'}
                  </div>
                </div>
              </div>
              <span
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border"
                style={{
                  borderColor: enableNotif ? 'var(--done)' : 'var(--border)',
                  backgroundColor: enableNotif ? 'var(--done)' : 'transparent',
                  color: enableNotif ? 'var(--on-done)' : 'transparent',
                }}
              >
                <Check className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        )}

        {/* Phase 3: Theme Selection */}
        {phase === 3 && (
          <div className="space-y-4">
            <h1 className="text-xl font-bold text-[var(--text)]">
              {isAr ? 'اختر السمة المريحة لعينيك' : 'Choose your visual theme'}
            </h1>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {THEME_OPTIONS.map((th) => {
                const active = settings.themeId === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => void updateSettings({ themeMode: 'manual', themeId: th.id })}
                    className={`flex min-h-[48px] items-center justify-between gap-2 rounded-[var(--radius-md)] border-2 px-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--primary)] bg-[var(--elevated)] text-[var(--text)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--secondary)]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/10"
                        style={{ backgroundColor: th.swatch }}
                      />
                      <span className="truncate">{isAr ? th.ar : th.en}</span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--elevated)] p-3 text-xs text-[var(--secondary)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--done)]" />
              <span>
                {isAr
                  ? 'كل بياناتك محفوظة محليًا على جهازك بدون إجبارك على إنشاء حساب.'
                  : 'All data stays local on your device with zero forced sign-in.'}
              </span>
            </div>
          </div>
        )}

        </div>

        {/* Navigation controls */}
        <div className="flex items-center gap-3 pt-2">
          {phase > 0 || slideIdx > 0 ? (
            <button
              type="button"
              onClick={() => {
                if (phase === 0) setSlideIdx((i) => Math.max(0, i - 1));
                else setPhase((p) => (p - 1) as 0 | 1 | 2 | 3);
              }}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-4 text-sm font-medium"
            >
              {isAr ? <ArrowRight className="h-4 w-4 shrink-0" /> : <ArrowLeft className="h-4 w-4 shrink-0" />}
              <span>{isAr ? 'السابق' : 'Back'}</span>
            </button>
          ) : null}

          {phase < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (phase === 0 && slideIdx < INTRO_SLIDES.length - 1) {
                  setSlideIdx((i) => i + 1);
                } else {
                  setPhase((p) => (p + 1) as 0 | 1 | 2 | 3);
                }
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--on-primary)] ${
                phase === 0 && slideIdx === 0 ? 'min-h-[50px] w-full' : 'min-h-[48px] flex-[2]'
              }`}
            >
              <span>
                {phase === 0 && slideIdx < INTRO_SLIDES.length - 1
                  ? isAr ? 'التالي' : 'Next'
                  : phase === 0
                    ? isAr ? 'إعداد إيقاعي' : 'Set up cadence'
                    : isAr ? 'التالي' : 'Next'}
              </span>
              {isAr ? <ArrowLeft className="h-4 w-4 shrink-0" /> : <ArrowRight className="h-4 w-4 shrink-0" />}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void finish(template)}
              className="inline-flex min-h-[48px] flex-[2] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-6 text-sm font-semibold text-[var(--on-primary)]"
            >
              <span>{isAr ? 'ابدأ إيقاعي الآن' : 'Start my cadence'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
