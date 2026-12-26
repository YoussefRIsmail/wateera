/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { useApp } from '@/app/AppContext';
import { seedStarterTemplates, type StarterTemplateId } from '@/db/seeds';
import type { ThemeId } from '@/core/types';
import { DEVELOPER_INFO } from '@/platform';

const THEME_OPTIONS: Array<{ id: ThemeId; ar: string; en: string; swatch: string }> = [
  { id: 'stone', ar: 'حجر معماري', en: 'Stone', swatch: '#0F4C5C' },
  { id: 'obsidian', ar: 'ليل أوبسيديان', en: 'Obsidian', swatch: '#2A8C9E' },
  { id: 'sand', ar: 'رمال دافئة', en: 'Sand', swatch: '#8C4A27' },
  { id: 'sage', ar: 'ندى الزيتون', en: 'Sage', swatch: '#1F5E4B' },
  { id: 'sapphire', ar: 'ياقوت ليلي', en: 'Sapphire', swatch: '#38BDF8' },
  { id: 'espresso', ar: 'قهوة وذهب', en: 'Espresso', swatch: '#D4A359' },
];

export const OnboardingView: React.FC = () => {
  const { settings, reload, updateSettings } = useApp();
  const isAr = settings.language === 'ar';
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [template, setTemplate] = useState<StarterTemplateId>('standard');
  const [busy, setBusy] = useState(false);

  const finish = async (tpl: StarterTemplateId) => {
    setBusy(true);
    try {
      await seedStarterTemplates(tpl, settings.language);
      await updateSettings({ onboardingCompleted: true });
      await reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[var(--canvas)] px-4 py-8">
      <div className="w-card w-full min-w-0 max-w-lg space-y-6 p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <BrandMark size={32} />
            <span className="text-lg font-bold text-[var(--text)]">{isAr ? 'وَتيرة' : 'Wateera'}</span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void finish('standard')}
            className="min-h-[38px] text-xs font-medium text-[var(--secondary)] hover:text-[var(--text)]"
          >
            {isAr ? 'تخطّي والبدء فورًا' : 'Skip & start now'}
          </button>
        </div>

        <div className="flex gap-1.5" aria-hidden="true">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-1 flex-1 rounded-full"
              style={{ backgroundColor: n <= step ? 'var(--primary)' : 'var(--elevated)' }}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <h1 className="text-2xl font-bold text-[var(--text)]">
              {isAr ? 'أهلًا بك في وَتيرة' : 'Welcome to Wateera'}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--secondary)]">
              {isAr
                ? 'نظّم إيقاع أسبوعك عبر ثلاث نوافذ طاقة واضحة وأنماط أسبوعية مرنة — يعمل بالكامل أوفلاين بدون حساب إجباري.'
                : 'Architect your weekly cadence across three clear energy windows and switchable modes — 100% offline, zero forced sign-in.'}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEME_OPTIONS.map((th) => {
                const active = settings.themeMode === 'manual' && settings.themeId === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => void updateSettings({ themeMode: 'manual', themeId: th.id })}
                    className={`flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border px-3 text-xs font-medium ${
                      active
                        ? 'border-[var(--primary)] bg-[var(--elevated)] text-[var(--text)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--secondary)]'
                    }`}
                  >
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: th.swatch }} />
                    <span className="truncate">{isAr ? th.ar : th.en}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <h1 className="text-xl font-bold text-[var(--text)]">
              {isAr ? 'اختر نمط البداية' : 'Choose a starter mode'}
            </h1>
            {([
              { id: 'standard', ar: 'الأسبوع القياسي', en: 'Standard Week' },
              { id: 'focus', ar: 'وضع التركيز', en: 'Focus Mode' },
              { id: 'ramadan', ar: 'رمضان / إجازة', en: 'Ramadan / Rest' },
            ] as const).map((item) => {
              const active = template === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTemplate(item.id)}
                  className={`flex w-full min-h-[52px] items-center justify-between gap-2 rounded-[var(--radius-md)] border px-4 text-start text-sm font-medium ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--elevated)] text-[var(--text)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--secondary)]'
                  }`}
                >
                  <span>{isAr ? item.ar : item.en}</span>
                  {active && <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--primary)]" />}
                </button>
              );
            })}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[var(--done)]">
              <ShieldCheck className="h-6 w-6 shrink-0" />
              <h1 className="text-xl font-bold text-[var(--text)]">
                {isAr ? 'بياناتك ملكك وحدك' : 'Your data stays yours'}
              </h1>
            </div>
            <p className="text-sm leading-relaxed text-[var(--secondary)]">
              {isAr
                ? 'محفوظ محليًا بالكامل على جهازك مع خيار النسخ الاحتياطي المشفّر أو المزامنة عبر Google Drive الخاص بك.'
                : 'Stored locally on your device with optional AES-GCM encrypted backups or Google Drive AppData sync.'}
            </p>
            <div className="w-card-elevated p-3 text-xs text-[var(--secondary)]">
              <bdi>{isAr ? DEVELOPER_INFO.copyrightAr : DEVELOPER_INFO.copyrightEn}</bdi>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-4 text-sm font-medium"
            >
              {isAr ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
              <span>{isAr ? 'السابق' : 'Back'}</span>
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-sm font-medium text-[var(--on-primary)]"
            >
              <span>{isAr ? 'التالي' : 'Next'}</span>
              {isAr ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void finish(template)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-5 text-sm font-medium text-[var(--on-primary)]"
            >
              <span>{isAr ? 'ابدأ إيقاعي الآن' : 'Start my cadence'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
