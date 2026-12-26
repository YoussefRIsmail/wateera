/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useEffect, useState } from 'react';
import { BarChart3, CalendarClock, Download, Flag, Layers, Shield, X } from 'lucide-react';
import { useApp } from './AppContext';
import { useUiStore, type RouteId } from '@/store/useUiStore';
import { BrandMark } from '@/components/BrandMark';
import { SplashIntro } from '@/components/SplashIntro';
import { FocusTimerSheet } from '@/components/FocusTimerSheet';
import { OnboardingView } from '@/features/onboarding/OnboardingView';
import { TodayView } from '@/features/today/TodayView';
import { BlueprintsView } from '@/features/blueprints/BlueprintsView';
import { InsightsView } from '@/features/insights/InsightsView';
import { RoadmapsView } from '@/features/roadmaps/RoadmapsView';
import { VaultView } from '@/features/vault/VaultView';
import { hideSplashScreen, registerBackButtonHandler } from '@/platform/systemUi';
import { checkForUpdate, type UpdateCheckResult } from '@/platform/updater';
import { DEVELOPER_INFO } from '@/platform';

export const App: React.FC = () => {
  const { ready, settings, reload, updateSettings } = useApp();
  const { activeRoute, setActiveRoute, timer, closeTimer, toast, clearToast } = useUiStore();
  const isAr = settings.language === 'ar';
  const [showSplash, setShowSplash] = useState(() => {
    try {
      return sessionStorage.getItem('wateera_boot_done') !== '1';
    } catch {
      return true;
    }
  });
  const [updateBanner, setUpdateBanner] = useState<UpdateCheckResult | null>(null);

  // Dismiss native splash strictly after first WebView frame paints (zero flash).
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        void hideSplashScreen(220);
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(clearToast, 5000);
    return () => window.clearTimeout(id);
  }, [toast, clearToast]);

  useEffect(() => {
    return registerBackButtonHandler(() => {
      if (timer.isOpen) { closeTimer(); return true; }
      if (activeRoute !== 'today') { setActiveRoute('today'); return true; }
      return false;
    });
  }, [timer.isOpen, activeRoute, closeTimer, setActiveRoute]);

  useEffect(() => {
    if (!ready || !settings.autoCheckUpdates || !settings.onboardingCompleted) return;
    let alive = true;
    void checkForUpdate(false).then((res) => {
      if (!alive) return;
      if (
        res.status === 'update-available' &&
        res.latestVersion !== settings.dismissedUpdateVersion
      ) {
        setUpdateBanner(res);
      }
    });
    return () => {
      alive = false;
    };
  }, [ready, settings.autoCheckUpdates, settings.onboardingCompleted, settings.dismissedUpdateVersion]);

  // Unified single boot screen: covers both !ready hydration and SplashIntro cleanly.
  if (showSplash || !ready) {
    return (
      <SplashIntro
        isAr={isAr}
        isReady={ready}
        requireTap={!settings.onboardingCompleted}
        onFinish={() => setShowSplash(false)}
      />
    );
  }

  if (!settings.onboardingCompleted) return <OnboardingView />;

  const navItems: Array<{ id: RouteId; label: string; icon: React.ReactNode }> = [
    { id: 'today', label: isAr ? 'الآن' : 'Today', icon: <CalendarClock className="h-5 w-5" /> },
    { id: 'blueprints', label: isAr ? 'الإيقاع' : 'Blueprints', icon: <Layers className="h-5 w-5" /> },
    { id: 'insights', label: isAr ? 'السِّجل' : 'Insights', icon: <BarChart3 className="h-5 w-5" /> },
    { id: 'roadmaps', label: isAr ? 'المسارات' : 'Roadmaps', icon: <Flag className="h-5 w-5" /> },
    { id: 'vault', label: isAr ? 'البيانات' : 'Vault', icon: <Shield className="h-5 w-5" /> },
  ];

  const renderView = () => {
    switch (activeRoute) {
      case 'today': return <TodayView />;
      case 'blueprints': return <BlueprintsView />;
      case 'insights': return <InsightsView />;
      case 'roadmaps': return <RoadmapsView />;
      case 'vault': return <VaultView />;
    }
  };

  return (
    <div className="flex h-dvh w-full max-w-full flex-col overflow-hidden bg-[var(--canvas)] text-[var(--text)] lg:flex-row">
      {/* Desktop logical-start side rail */}
      <aside className="hidden w-[240px] shrink-0 flex-col border-e border-[var(--border)] bg-[var(--surface)] lg:flex">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-5 py-5">
          <BrandMark size={30} />
          <div className="min-w-0">
            <div className="text-base font-bold leading-tight">{isAr ? 'وَتيرة' : 'Wateera'}</div>
            <div className="truncate text-[11px] text-[var(--secondary)]">{isAr ? 'Wateera' : 'وَتيرة'}</div>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label={isAr ? 'التنقل الرئيسي' : 'Main navigation'}>
          {navItems.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveRoute(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-[var(--radius-md)] px-3.5 text-sm font-medium ${active ? 'bg-[var(--elevated)] text-[var(--primary)]' : 'text-[var(--secondary)] hover:bg-[var(--elevated)] hover:text-[var(--text)]'}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="border-t border-[var(--border)] px-4 py-3 text-[11px] text-[var(--secondary)]">
          <bdi>{DEVELOPER_INFO.name}</bdi>
        </div>
      </aside>

      {/* Scrollable main viewport (zero overlap with docked bottom nav!) */}
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto px-[var(--page-px)] pt-[calc(1rem+var(--safe-top))] pb-[calc(5rem+var(--safe-bottom))] lg:px-10 lg:py-8">
        <div className="mx-auto w-full min-w-0 max-w-5xl space-y-4">
          {updateBanner?.status === 'update-available' && updateBanner.manifest && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--done)] bg-[var(--done-soft)] px-4 py-3 text-xs"
            >
              <div className="font-semibold text-[var(--done)]">
                {isAr
                  ? `يتوفر تحديث جديد: v${updateBanner.latestVersion}`
                  : `Update available: v${updateBanner.latestVersion}`}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={updateBanner.manifest.apkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--done)] px-3 font-medium text-[var(--on-done)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{isAr ? 'تنزيل التحديث' : 'Download'}</span>
                </a>
                <button
                  type="button"
                  aria-label={isAr ? 'إغلاق إشعار التحديث' : 'Dismiss update notice'}
                  onClick={() => {
                    const ver = updateBanner.latestVersion;
                    setUpdateBanner(null);
                    if (ver) void updateSettings({ dismissedUpdateVersion: ver });
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded text-[var(--secondary)] hover:bg-[var(--surface)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {renderView()}
        </div>
      </main>

      {/* Docked Mobile bottom nav (never overlaps mid-page content!) */}
      <nav
        aria-label={isAr ? 'التنقل السفلي' : 'Mobile navigation'}
        className="flex shrink-0 border-t border-[var(--border)] bg-[var(--surface)] pb-[var(--safe-bottom)] lg:hidden"
      >
        {navItems.map((item) => {
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveRoute(item.id)}
              className={`flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? 'text-[var(--primary)]' : 'text-[var(--secondary)]'}`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <FocusTimerSheet isAr={isAr} onSessionSaved={reload} />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-[calc(4.75rem+var(--safe-bottom))] z-50 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-[var(--radius-md)] bg-[var(--text)] px-4 py-3 text-xs font-medium text-[var(--canvas)] shadow-lg lg:bottom-6"
        >
          <span>{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                const fn = toast.undo;
                clearToast();
                void fn?.();
              }}
              className="shrink-0 font-bold text-[var(--accent)] underline"
            >
              {isAr ? 'تراجع' : 'Undo'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
