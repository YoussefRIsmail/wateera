/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createDefaultSettings, db, ensureSettings, getOrCreateDeviceId, requestPersistentStorage } from '@/db';
import type {
  AdHocTask,
  Blueprint,
  BlueprintTask,
  DailyNote,
  DailyTaskLog,
  FocusSession,
  Milestone,
  RoadmapTrack,
  ThemeId,
  UserSettings,
} from '@/core/types';
import { hideSplashScreen, syncSystemTheme } from '@/platform/systemUi';
import { syncScheduledNotifications } from '@/platform/notifications';

export interface AppSnapshot {
  ready: boolean;
  settings: UserSettings;
  blueprints: Blueprint[];
  blueprintTasks: BlueprintTask[];
  adHocTasks: AdHocTask[];
  dailyTaskLogs: DailyTaskLog[];
  dailyNotes: DailyNote[];
  roadmapTracks: RoadmapTrack[];
  milestones: Milestone[];
  focusSessions: FocusSession[];
  scheduledReminderCount: number;
  reload: () => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
}

const AppContext = createContext<AppSnapshot | null>(null);

function resolveEffectiveTheme(settings: UserSettings): ThemeId {
  if (settings.themeMode === 'system') {
    const isDark =
      typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return isDark ? 'obsidian' : 'stone';
  }
  return settings.themeId;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<UserSettings>(createDefaultSettings);
  const [blueprints, setBlueprints] = useState<Blueprint[]>([]);
  const [blueprintTasks, setBlueprintTasks] = useState<BlueprintTask[]>([]);
  const [adHocTasks, setAdHocTasks] = useState<AdHocTask[]>([]);
  const [dailyTaskLogs, setDailyTaskLogs] = useState<DailyTaskLog[]>([]);
  const [dailyNotes, setDailyNotes] = useState<DailyNote[]>([]);
  const [roadmapTracks, setRoadmapTracks] = useState<RoadmapTrack[]>([]);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [scheduledReminderCount, setScheduledReminderCount] = useState(0);

  const applyDoc = useCallback((s: UserSettings) => {
    document.documentElement.lang = s.language;
    document.documentElement.dir = s.language === 'ar' ? 'rtl' : 'ltr';
    void syncSystemTheme(resolveEffectiveTheme(s));
  }, []);

  const reload = useCallback(async () => {
    const [s, bps, bts, ads, logs, notes, tracks, ms, fs] = await Promise.all([
      ensureSettings(),
      db.blueprints.toArray(),
      db.blueprintTasks.toArray(),
      db.adHocTasks.toArray(),
      db.dailyTaskLogs.toArray(),
      db.dailyNotes.toArray(),
      db.roadmapTracks.toArray(),
      db.milestones.toArray(),
      db.focusSessions.toArray(),
    ]);
    setSettings(s);
    setBlueprints(bps.filter((x) => !x.deletedAt));
    setBlueprintTasks(bts.filter((x) => !x.deletedAt));
    setAdHocTasks(ads.filter((x) => !x.deletedAt));
    setDailyTaskLogs(logs.filter((x) => !x.deletedAt));
    setDailyNotes(notes.filter((x) => !x.deletedAt));
    setRoadmapTracks(tracks.filter((x) => !x.deletedAt));
    setMilestones(ms.filter((x) => !x.deletedAt));
    setFocusSessions(fs.filter((x) => !x.deletedAt));
    applyDoc(s);
  }, [applyDoc]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      await requestPersistentStorage();
      await reload();
      if (mounted) {
        setReady(true);
        void hideSplashScreen();
      }
    })();
    return () => {
      mounted = false;
    };
  }, [reload]);

  useEffect(() => {
    if (settings.themeMode !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => void syncSystemTheme(mq.matches ? 'obsidian' : 'stone');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings.themeMode]);

  useEffect(() => {
    if (!ready) return;
    const activeBp = blueprints.find((b) => b.isActive) ?? blueprints[0] ?? null;
    const activeTasks = activeBp
      ? blueprintTasks.filter((t) => t.blueprintId === activeBp.id && !t.isArchived)
      : [];
    let cancelled = false;
    void syncScheduledNotifications(settings, activeTasks, adHocTasks).then((count) => {
      if (!cancelled) setScheduledReminderCount(count);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, settings, blueprints, blueprintTasks, adHocTasks]);

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      const next: UserSettings = {
        ...settings,
        ...patch,
        id: 'singleton',
        updatedAt: new Date().toISOString(),
        deviceId: getOrCreateDeviceId(),
      };
      await db.settings.put(next);
      setSettings(next);
      applyDoc(next);
    },
    [settings, applyDoc]
  );

  return (
    <AppContext.Provider
      value={{
        ready,
        settings,
        blueprints,
        blueprintTasks,
        adHocTasks,
        dailyTaskLogs,
        dailyNotes,
        roadmapTracks,
        milestones,
        focusSessions,
        scheduledReminderCount,
        reload,
        updateSettings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppSnapshot {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
