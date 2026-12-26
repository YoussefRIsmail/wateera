/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useEffect } from 'react';
import { BrandMark } from './BrandMark';

interface SplashIntroProps {
  isAr: boolean;
  onFinish: () => void;
}

export const SplashIntro: React.FC<SplashIntroProps> = ({ isAr, onFinish }) => {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const id = window.setTimeout(onFinish, prefersReduced ? 600 : 1900);
    return () => window.clearTimeout(id);
  }, [onFinish]);

  return (
    <div
      role="dialog"
      aria-label={isAr ? 'وَتيرة — شاشة الترحيب' : 'Wateera — Welcome'}
      onClick={onFinish}
      className="fixed inset-0 z-[100] flex min-h-dvh w-full cursor-pointer flex-col items-center justify-center bg-[var(--canvas)] px-6 text-center"
    >
      <div className="flex flex-col items-center gap-5 animate-[fadeIn_0.5s_ease-out]">
        <div
          className="flex h-24 w-24 items-center justify-center rounded-[26px] border border-[var(--border)] bg-[var(--surface)] shadow-xl"
          style={{
            boxShadow: '0 20px 50px -12px color-mix(in srgb, var(--primary) 38%, transparent)',
          }}
        >
          <BrandMark size={64} />
        </div>

        <div className="space-y-1.5">
          <h1 className="text-4xl font-bold tracking-tight text-[var(--text)]">
            {isAr ? 'وَتيرة' : 'Wateera'}
          </h1>
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[var(--primary)]">
            {isAr ? 'WATEERA' : 'وَتيرة'}
          </p>
        </div>

        <p className="max-w-xs text-sm leading-relaxed text-[var(--secondary)]">
          {isAr
            ? 'نظّم إيقاع أسبوعك، لا قوائمك فقط — استمرارية هادئة تصنع فارقًا حقيقيًا.'
            : 'Architect your weekly cadence, not endless lists — calm consistency that lasts.'}
        </p>

        <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-8 rounded-full bg-[var(--primary)]" />
          <span className="h-1.5 w-2.5 rounded-full bg-[var(--accent)]" />
          <span className="h-1.5 w-2.5 rounded-full bg-[var(--done)]" />
        </div>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onFinish();
        }}
        className="mt-12 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2 text-xs font-medium text-[var(--secondary)] hover:text-[var(--text)]"
      >
        {isAr ? 'اضغط للمتابعة' : 'Tap to continue'}
      </button>
    </div>
  );
};
