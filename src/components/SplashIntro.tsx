/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrandMark } from './BrandMark';

interface SplashIntroProps {
  isAr: boolean;
  isReady: boolean;
  requireTap: boolean;
  onFinish: () => void;
}

type BootState = 'hydrating' | 'ready' | 'exiting' | 'done';

export const SplashIntro: React.FC<SplashIntroProps> = ({
  isAr,
  isReady,
  requireTap,
  onFinish,
}) => {
  const [phase, setPhase] = useState<BootState>('hydrating');
  const [dwellDone, setDwellDone] = useState(false);
  const [fontsDone, setFontsDone] = useState(false);
  const exitedRef = useRef(false);

  const triggerExit = useCallback(() => {
    if (exitedRef.current) return;
    exitedRef.current = true;
    setPhase('exiting');
    try {
      sessionStorage.setItem('wateera_boot_done', '1');
    } catch { /* noop */ }
    window.setTimeout(() => {
      setPhase('done');
      onFinish();
    }, 300);
  }, [onFinish]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const minDwell = prefersReduced ? 600 : 1400;

    const dwellTimer = window.setTimeout(() => setDwellDone(true), minDwell);
    const failsafeTimer = window.setTimeout(() => {
      setDwellDone(true);
      setFontsDone(true);
    }, 4000);

    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready
        .then(() => {
          if (!cancelled) setFontsDone(true);
        })
        .catch(() => {
          if (!cancelled) setFontsDone(true);
        });
    } else {
      setFontsDone(true);
    }

    return () => {
      cancelled = true;
      window.clearTimeout(dwellTimer);
      window.clearTimeout(failsafeTimer);
    };
  }, []);

  useEffect(() => {
    if (phase === 'hydrating' && isReady && dwellDone && fontsDone) {
      setPhase('ready');
    }
  }, [phase, isReady, dwellDone, fontsDone]);

  useEffect(() => {
    if (phase !== 'ready' || requireTap) return;
    const id = window.setTimeout(triggerExit, 500);
    return () => window.clearTimeout(id);
  }, [phase, requireTap, triggerExit]);

  if (phase === 'done') return null;

  const canContinue = phase === 'ready';

  return (
    <div
      role="dialog"
      aria-label={isAr ? 'وَتيرة — شاشة الترحيب' : 'Wateera — Welcome'}
      onClick={() => {
        if (canContinue) triggerExit();
      }}
      className={`fixed inset-0 z-[100] flex h-dvh w-full flex-col items-center justify-center bg-[var(--canvas)] px-6 pt-[calc(1rem+var(--safe-top))] pb-[calc(1.5rem+var(--safe-bottom))] text-center transition-all duration-300 ease-out ${
        phase === 'exiting' ? 'scale-[0.985] opacity-0' : 'scale-100 opacity-100'
      } ${canContinue ? 'cursor-pointer' : 'cursor-default'}`}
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
          <h1 className="text-[length:var(--text-display)] font-bold leading-tight text-[var(--text)]">
            {isAr ? 'وَتيرة' : 'Wateera'}
          </h1>
          <p className="text-xs font-medium uppercase text-[var(--primary)]">
            {isAr ? (
              <bdi dir="ltr" className="wateera-wordmark-en">WATEERA</bdi>
            ) : (
              'وَتيرة'
            )}
          </p>
        </div>

        <p className="max-w-xs text-sm leading-relaxed text-[var(--secondary)]">
          {isAr
            ? 'نظّم إيقاع أسبوعك، لا قوائمك فقط — استمرارية هادئة تصنع فارقًا حقيقيًا.'
            : 'Architect your weekly cadence, not endless lists — calm consistency that lasts.'}
        </p>

        <div className="mt-2 flex items-center gap-1.5" aria-hidden="true">
          <span className="h-1.5 w-8 rounded-full bg-[var(--primary)]" />
          <span className="h-1.5 w-2.5 rounded-full bg-[var(--accent)]" />
          <span className="h-1.5 w-2.5 rounded-full bg-[var(--done)]" />
        </div>
      </div>

      <button
        type="button"
        disabled={!canContinue}
        onClick={(e) => {
          e.stopPropagation();
          if (canContinue) triggerExit();
        }}
        className={`mt-10 min-h-[48px] min-w-[180px] rounded-full border px-6 text-sm font-medium transition-all ${
          canContinue
            ? 'border-[var(--primary)] bg-[var(--surface)] text-[var(--text)] opacity-100 hover:bg-[var(--elevated)]'
            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--secondary)] opacity-60'
        }`}
      >
        {canContinue
          ? isAr ? 'اضغط للمتابعة' : 'Tap to continue'
          : isAr ? 'جاري التجهيز…' : 'Preparing…'}
      </button>
    </div>
  );
};
