/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import React, { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  Check,
  Cloud,
  Copy,
  Download,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '@/app/AppContext';
import type { DayOfWeek, NotificationTopic, ThemeId } from '@/core/types';
import { APP_VERSION, DEVELOPER_INFO } from '@/platform';
import { exportFile } from '@/platform/backup';
import { checkForUpdate, type UpdateCheckResult } from '@/platform/updater';
import {
  firebaseAuth,
  finishRedirectSignIn,
  isOwnerAnalyticsAdmin,
  registerNativeAuthDeepLinkListener,
  signInWithGoogle,
  signOutAccount,
} from '@/platform/auth';
import {
  getNotificationPermissionState,
  requestNotificationPermission,
  sendTestNotification,
  type NotificationPermState,
} from '@/platform/notifications';
import { pickNotificationLine } from '@/core/notifications-content';
import {
  applyBackupPayload,
  createBackupPayload,
  createEncryptedBackupJson,
  decodeSyncCode,
  encodeSyncCode,
  parseAndValidateBackup,
  parseEncryptedBackupJson,
  resetAllDatabaseData,
} from '@/sync/localBackup';
import { pullFromGoogleDrive, pushToGoogleDrive } from '@/sync/driveSync';
import { listActiveUsersForOwner, pingActiveUserHeartbeat, type ActiveUserHeartbeat } from '@/sync/telemetry';
import { useUiStore } from '@/store/useUiStore';
import { BdiMono } from '@/components/BdiMono';
import { BrandMark } from '@/components/BrandMark';
import { ModalSheet } from '@/components/ModalSheet';

const THEMES: Array<{ id: ThemeId; ar: string; en: string; swatch: string }> = [
  { id: 'stone', ar: 'حجر معماري', en: 'Stone', swatch: '#0F4C5C' },
  { id: 'obsidian', ar: 'ليل أوبسيديان', en: 'Obsidian', swatch: '#2A8C9E' },
  { id: 'sand', ar: 'رمال دافئة', en: 'Sand', swatch: '#8C4A27' },
  { id: 'sage', ar: 'ندى الزيتون', en: 'Sage', swatch: '#1F5E4B' },
  { id: 'sapphire', ar: 'ياقوت ليلي', en: 'Sapphire', swatch: '#38BDF8' },
  { id: 'espresso', ar: 'قهوة وذهب', en: 'Espresso', swatch: '#D4A359' },
];

export const VaultView: React.FC = () => {
  const {
    settings,
    updateSettings,
    reload,
    dailyTaskLogs,
    blueprints,
    blueprintTasks,
    scheduledReminderCount,
  } = useApp();
  const { showToast } = useUiStore();
  const isAr = settings.language === 'ar';
  const fileRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [encPassword, setEncPassword] = useState('');
  const [syncCodeModal, setSyncCodeModal] = useState(false);
  const [syncCodeText, setSyncCodeText] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [ownerStats, setOwnerStats] = useState<Array<{ uid: string } & ActiveUserHeartbeat>>([]);
  const [notifPerm, setNotifPerm] = useState<NotificationPermState>('prompt');

  useEffect(() => {
    void getNotificationPermissionState().then(setNotifPerm);
  }, [settings.notificationsEnabled]);

  useEffect(() => {
    void finishRedirectSignIn().then((res) => {
      if (res) {
        setUser(res.user);
        setDriveToken(res.driveAccessToken);
      }
    });
    const unsubDeepLink = registerNativeAuthDeepLinkListener(
      (res) => {
        setUser(res.user);
        setDriveToken(res.driveAccessToken);
        showToast(isAr ? 'تم تسجيل الدخول بـ Google بنجاح.' : 'Signed in with Google.');
      },
      () => {
        showToast(isAr ? 'تعذّر إكمال تسجيل الدخول.' : 'Could not complete sign-in.');
      }
    );
    const unsubAuth = onAuthStateChanged(firebaseAuth, (u) => {
      setUser(u);
      if (u) void pingActiveUserHeartbeat(u);
      else setDriveToken(null);
    });
    return () => {
      unsubDeepLink();
      unsubAuth();
    };
  }, [isAr, showToast]);

  useEffect(() => {
    if (!isOwnerAnalyticsAdmin(user)) return;
    void listActiveUsersForOwner().then(setOwnerStats).catch(() => {});
  }, [user]);

  const handleExportPlain = async () => {
    const payload = await createBackupPayload();
    await exportFile(`wateera-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2));
    await updateSettings({ lastBackupAt: payload.exportedAt });
    showToast(isAr ? 'تم تصدير النسخة الاحتياطية.' : 'Backup exported.');
  };

  const handleExportEncrypted = async () => {
    if (encPassword.length < 6) {
      showToast(isAr ? 'أدخل كلمة مرور من 6 أحرف على الأقل.' : 'Enter a password (min 6 chars).');
      return;
    }
    const content = await createEncryptedBackupJson(encPassword);
    await exportFile(`wateera-backup-${new Date().toISOString().slice(0, 10)}.wateera.enc`, content);
    await updateSettings({ lastBackupAt: new Date().toISOString() });
    setEncPassword('');
    showToast(isAr ? 'تم تصدير النسخة المشفّرة AES-GCM-256.' : 'Encrypted backup exported.');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const payload = file.name.endsWith('.enc')
        ? await parseEncryptedBackupJson(text, encPassword || window.prompt(isAr ? 'كلمة مرور فك التشفير:' : 'Decryption password:') || '')
        : parseAndValidateBackup(text);
      await applyBackupPayload(payload, 'merge');
      await reload();
      showToast(isAr ? 'تم استيراد البيانات ودمجها بأمان.' : 'Backup validated and merged.');
    } catch {
      showToast(isAr ? 'ملف غير صالح أو كلمة مرور خاطئة.' : 'Invalid file or wrong password.');
    }
  };

  const handleSignIn = async (withDrive = false) => {
    try {
      const res = await signInWithGoogle(withDrive);
      if (res.redirected) return;
      if (res.user) {
        setUser(res.user);
        setDriveToken(res.driveAccessToken);
        showToast(isAr ? 'تم تسجيل الدخول بـ Google.' : 'Signed in with Google.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      showToast(msg || (isAr ? 'تعذّر تسجيل الدخول بـ Google.' : 'Google sign-in failed.'));
    }
  };

  const handleDriveSync = async (dir: 'push' | 'pull') => {
    try {
      let token = driveToken;
      if (!token) {
        const res = await signInWithGoogle(true);
        if (res.redirected) return;
        token = res.driveAccessToken;
        setDriveToken(token);
      }
      if (!token) return;
      if (dir === 'push') {
        const p = await createBackupPayload();
        await pushToGoogleDrive(token, p);
        await updateSettings({ lastCloudSyncAt: p.exportedAt });
        showToast(isAr ? 'تم الرفع إلى Google Drive.' : 'Uploaded to Google Drive.');
      } else {
        const p = await pullFromGoogleDrive(token);
        if (!p) {
          showToast(isAr ? 'لا توجد نسخة على Drive بعد.' : 'No Drive backup yet.');
          return;
        }
        await applyBackupPayload(p, 'merge');
        await reload();
        showToast(isAr ? 'تم الدمج من Google Drive.' : 'Merged from Google Drive.');
      }
    } catch {
      showToast(isAr ? 'تعذّرت مزامنة Google Drive.' : 'Drive sync failed.');
    }
  };

  const toggleNotificationsMaster = async () => {
    if (!settings.notificationsEnabled) {
      const perm = await requestNotificationPermission();
      setNotifPerm(perm);
      if (perm !== 'granted') {
        showToast(
          isAr
            ? 'يرجى السماح بإذن الإشعارات من إعدادات الجهاز.'
            : 'Please allow notification permission in device settings.'
        );
        return;
      }
      await updateSettings({ notificationsEnabled: true });
      showToast(isAr ? 'تم تفعيل الإشعارات والجدولة التلقائية.' : 'Notifications enabled.');
    } else {
      await updateSettings({ notificationsEnabled: false });
      showToast(isAr ? 'تم إيقاف الإشعارات المجدولة.' : 'Notifications paused.');
    }
  };

  const toggleTopic = async (topic: NotificationTopic) => {
    const has = settings.notificationTopics.includes(topic);
    const next = has
      ? settings.notificationTopics.filter((t) => t !== topic)
      : [...settings.notificationTopics, topic];
    await updateSettings({ notificationTopics: next });
  };

  const permLabel =
    notifPerm === 'granted'
      ? isAr ? 'الإذن مفعّل' : 'Granted'
      : notifPerm === 'denied'
        ? isAr ? 'الإذن مرفوض' : 'Denied'
        : notifPerm === 'unsupported'
          ? isAr ? 'غير مدعوم' : 'Unsupported'
          : isAr ? 'بانتظار التفعيل' : 'Not enabled';

  return (
    <div className="w-full min-w-0 space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-[var(--text)]">{isAr ? 'البيانات والإعدادات' : 'Vault & Settings'}</h1>
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--done)] bg-[var(--done-soft)] px-3 py-1 text-xs font-medium text-[var(--done)]">
          <ShieldCheck className="h-4 w-4" />
          <span>{isAr ? 'محفوظ محليًا على جهازك — بدون حساب إجباري' : 'Stored locally — zero forced account'}</span>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-[var(--secondary)]">
          <span>{isAr ? 'الأنماط:' : 'Blueprints:'} <BdiMono>{blueprints.length}</BdiMono></span>
          <span>{isAr ? 'المهام:' : 'Tasks:'} <BdiMono>{blueprintTasks.length}</BdiMono></span>
          <span>{isAr ? 'السجلات:' : 'Logs:'} <BdiMono>{dailyTaskLogs.length}</BdiMono></span>
        </div>
      </header>

      {/* 6 Curated Themes */}
      <section className="w-card space-y-3 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text)]">{isAr ? 'السمات (6 أنماط كاملة)' : 'Themes (6 curated)'}</h2>
          <button
            type="button"
            onClick={() => void updateSettings({ themeMode: settings.themeMode === 'system' ? 'manual' : 'system' })}
            className="rounded-full border border-[var(--border)] bg-[var(--elevated)] px-3 py-1 text-xs text-[var(--secondary)]"
          >
            {settings.themeMode === 'system' ? (isAr ? 'تلقائي حسب النظام' : 'System Auto') : (isAr ? 'يدوي' : 'Manual')}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {THEMES.map((th) => {
            const active = settings.themeId === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => void updateSettings({ themeMode: 'manual', themeId: th.id })}
                className={`flex min-h-[46px] items-center justify-between gap-2 rounded-[var(--radius-md)] border-2 px-3 text-xs font-medium ${
                  active
                    ? 'border-[var(--primary)] bg-[var(--elevated)] text-[var(--text)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--secondary)]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ backgroundColor: th.swatch }} />
                  <span className="truncate">{isAr ? th.ar : th.en}</span>
                </span>
                {active && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Preferences & Energy Windows */}
      <section className="w-card space-y-4 p-5">
        <h2 className="text-sm font-semibold text-[var(--text)]">{isAr ? 'التفضيلات ونوافذ الطاقة' : 'Preferences & Windows'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <select className="w-input text-sm" value={settings.language} onChange={(e) => void updateSettings({ language: e.target.value as 'ar' | 'en' })}>
            <option value="ar">العربية (RTL)</option>
            <option value="en">English (LTR)</option>
          </select>
          <select className="w-input text-sm" value={settings.weekStart} onChange={(e) => void updateSettings({ weekStart: Number(e.target.value) as DayOfWeek })}>
            <option value={6}>{isAr ? 'بداية الأسبوع: السبت' : 'Start: Saturday'}</option>
            <option value={0}>{isAr ? 'بداية الأسبوع: الأحد' : 'Start: Sunday'}</option>
            <option value={1}>{isAr ? 'بداية الأسبوع: الاثنين' : 'Start: Monday'}</option>
          </select>
          <select className="w-input text-sm" value={settings.hijriOffsetDays} onChange={(e) => void updateSettings({ hijriOffsetDays: Number(e.target.value) as -2 | -1 | 0 | 1 | 2 })}>
            {[-2, -1, 0, 1, 2].map((o) => <option key={o} value={o}>{isAr ? `تعديل التاريخ الهجري: ${o}` : `Hijri offset: ${o}`}</option>)}
          </select>
          <select className="w-input text-sm" value={settings.graceDaysPerWeek} onChange={(e) => void updateSettings({ graceDaysPerWeek: Number(e.target.value) })}>
            {[0, 1, 2, 3].map((g) => <option key={g} value={g}>{isAr ? `أيام السماح أسبوعيًا: ${g}` : `Grace days/week: ${g}`}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1 text-[11px] font-medium text-[var(--secondary)]">
            <span>{isAr ? 'الصباح' : 'Morning'}</span>
            <input
              type="time"
              className="w-input px-2 font-mono text-xs"
              value={settings.windows.morningStart}
              onChange={(e) => void updateSettings({ windows: { ...settings.windows, morningStart: e.target.value } })}
            />
          </label>
          <label className="space-y-1 text-[11px] font-medium text-[var(--secondary)]">
            <span>{isAr ? 'المنتصف' : 'Midday'}</span>
            <input
              type="time"
              className="w-input px-2 font-mono text-xs"
              value={settings.windows.middayStart}
              onChange={(e) => void updateSettings({ windows: { ...settings.windows, middayStart: e.target.value } })}
            />
          </label>
          <label className="space-y-1 text-[11px] font-medium text-[var(--secondary)]">
            <span>{isAr ? 'المساء' : 'Evening'}</span>
            <input
              type="time"
              className="w-input px-2 font-mono text-xs"
              value={settings.windows.eveningStart}
              onChange={(e) => void updateSettings({ windows: { ...settings.windows, eveningStart: e.target.value } })}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void updateSettings({ showHijriDate: !settings.showHijriDate })}
            className={`min-h-[38px] rounded-full border px-3 text-xs font-medium ${settings.showHijriDate ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]' : 'border-[var(--border)] text-[var(--secondary)]'}`}
          >
            {isAr ? 'عرض التاريخ الهجري' : 'Show Hijri date'}
          </button>
          <button
            type="button"
            onClick={() => void updateSettings({ autoCheckUpdates: !settings.autoCheckUpdates })}
            className={`min-h-[38px] rounded-full border px-3 text-xs font-medium ${settings.autoCheckUpdates ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]' : 'border-[var(--border)] text-[var(--secondary)]'}`}
          >
            {isAr ? 'فحص التحديثات تلقائيًا' : 'Auto-check updates'}
          </button>
        </div>
      </section>

      {/* Google Sign-In & Drive appDataFolder Sync */}
      <section className="w-card space-y-3 border-[var(--primary)] p-5">
        <div className="flex items-center gap-2 text-[var(--primary)]">
          <Cloud className="h-4 w-4" />
          <h2 className="text-sm font-semibold text-[var(--text)]">{isAr ? 'حساب Google ومزامنة Drive (اختياري)' : 'Google Account & Drive Sync'}</h2>
        </div>
        <p className="text-xs leading-relaxed text-[var(--secondary)]">
          {isAr
            ? 'مزامنة خاصة وآمنة داخل مساحة التطبيق المخفية (appDataFolder) في Google Drive الخاص بك فقط.'
            : 'Private sync stored strictly inside your own Google Drive hidden appDataFolder.'}
        </p>
        {!user ? (
          <button
            type="button"
            onClick={() => void handleSignIn(true)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-sm font-medium text-[var(--on-primary)] sm:w-auto"
          >
            <LogIn className="h-4 w-4" />
            <span>{isAr ? 'تسجيل الدخول بـ Google' : 'Sign in with Google'}</span>
          </button>
        ) : (
          <div className="space-y-3">
            <div className="w-card-elevated flex items-center justify-between gap-2 p-3 text-xs">
              <div className="min-w-0">
                <div className="truncate font-semibold text-[var(--text)]"><bdi>{user.displayName || user.email}</bdi></div>
                <BdiMono className="text-[var(--secondary)]">{user.email}</BdiMono>
              </div>
              <button type="button" onClick={() => void signOutAccount()} className="inline-flex min-h-[36px] items-center gap-1 rounded border border-[var(--border)] px-2.5">
                <LogOut className="h-3.5 w-3.5" />
                <span>{isAr ? 'خروج' : 'Out'}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void handleDriveSync('push')} className="min-h-[42px] flex-1 rounded-[var(--radius-md)] bg-[var(--primary)] px-4 text-xs font-medium text-[var(--on-primary)] sm:flex-none">{isAr ? 'رفع إلى Drive' : 'Push to Drive'}</button>
              <button type="button" onClick={() => void handleDriveSync('pull')} className="min-h-[42px] flex-1 rounded-[var(--radius-md)] border border-[var(--primary)] px-4 text-xs font-medium text-[var(--text)] sm:flex-none">{isAr ? 'استرجاع ودمج من Drive' : 'Pull & Merge'}</button>
            </div>
          </div>
        )}
      </section>

      {/* Owner-Only Minimal Telemetry Panel */}
      {isOwnerAnalyticsAdmin(user) && (
        <section className="w-card space-y-3 border-[var(--accent)] p-5">
          <div className="flex items-center gap-2 text-[var(--accent)]">
            <Users className="h-4 w-4" />
            <h2 className="text-sm font-bold text-[var(--text)]">{isAr ? 'لوحة المالك (إحصاءات مجهولة المحتوى)' : 'Owner Analytics'} (<BdiMono>{ownerStats.length}</BdiMono>)</h2>
          </div>
          <div className="space-y-1 text-xs">
            {ownerStats.map((s) => (
              <div key={s.uid} className="w-card-elevated flex items-center justify-between px-3 py-2">
                <BdiMono>{s.uid.slice(0, 10)}</BdiMono>
                <span>{s.platform}</span>
                <BdiMono>{s.appVersion}</BdiMono>
                <BdiMono>{s.lastSeenDate}</BdiMono>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Backup, Sync Code & AES-GCM Encrypted Backup */}
      <section className="w-card space-y-3 p-5">
        <h2 className="text-sm font-semibold text-[var(--text)]">{isAr ? 'النسخ الاحتياطي والمشفّر' : 'Backup & Encryption'}</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={async () => { const code = encodeSyncCode(await createBackupPayload()); await navigator.clipboard.writeText(code); showToast(isAr ? 'تم نسخ رمز المزامنة.' : 'Sync code copied.'); }} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--primary)] px-3.5 text-xs font-medium text-[var(--on-primary)]">
            <Copy className="h-4 w-4" /><span>{isAr ? 'نسخ رمز المزامنة' : 'Copy Sync Code'}</span>
          </button>
          <button type="button" onClick={() => setSyncCodeModal(true)} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-3.5 text-xs font-medium">
            <RefreshCw className="h-4 w-4" /><span>{isAr ? 'لصق رمز' : 'Paste Code'}</span>
          </button>
          <button type="button" onClick={() => void handleExportPlain()} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-3.5 text-xs font-medium">
            <Download className="h-4 w-4" /><span>JSON</span>
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-3.5 text-xs font-medium">
            <Upload className="h-4 w-4" /><span>{isAr ? 'استيراد' : 'Import'}</span>
          </button>
          <input ref={fileRef} type="file" accept=".json,.enc,application/json" className="hidden" onChange={(e) => void handleFileImport(e)} />
        </div>
        <div className="space-y-2 pt-1">
          <input
            type="password"
            className="w-input w-full text-xs"
            placeholder={isAr ? 'كلمة مرور للتشفير (AES-GCM-256 — 6 أحرف فأكثر)' : 'Encryption password (AES-GCM-256, min 6)'}
            value={encPassword}
            onChange={(e) => setEncPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => void handleExportEncrypted()}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--accent)] px-3.5 text-xs font-medium text-[var(--accent)] sm:w-auto"
          >
            <Lock className="h-4 w-4" /><span>{isAr ? 'تصدير نسخة مشفّرة (.enc)' : 'Export encrypted (.enc)'}</span>
          </button>
        </div>
      </section>

      {/* Full Notifications Scheduler & Quiet Hours */}
      <section className="w-card space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text)]">{isAr ? 'التذكيرات والمحتوى الهادئ' : 'Notifications & Quiet Hours'}</h2>
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: notifPerm === 'granted' ? 'var(--done-soft)' : 'var(--elevated)',
              color: notifPerm === 'granted' ? 'var(--done)' : 'var(--secondary)',
            }}
          >
            {permLabel}
          </span>
        </div>

        <button
          type="button"
          onClick={() => void toggleNotificationsMaster()}
          className={`flex min-h-[46px] w-full items-center justify-between rounded-[var(--radius-md)] border px-4 text-xs font-semibold ${
            settings.notificationsEnabled
              ? 'border-[var(--done)] bg-[var(--done-soft)] text-[var(--done)]'
              : 'border-[var(--border)] bg-[var(--elevated)] text-[var(--text)]'
          }`}
        >
          <span>
            {settings.notificationsEnabled
              ? isAr ? 'التذكيرات التلقائية مُفعّلة' : 'Scheduled reminders active'
              : isAr ? 'تفعيل التذكيرات التلقائية' : 'Enable scheduled reminders'}
          </span>
          <BdiMono>
            {settings.notificationsEnabled ? scheduledReminderCount : 0}
          </BdiMono>
        </button>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-[11px] font-medium text-[var(--secondary)]">
            <span>{isAr ? 'بداية ساعات الهدوء' : 'Quiet hours start'}</span>
            <input
              type="time"
              className="w-input font-mono text-xs"
              value={settings.quietHoursStart}
              onChange={(e) => void updateSettings({ quietHoursStart: e.target.value })}
            />
          </label>
          <label className="space-y-1 text-[11px] font-medium text-[var(--secondary)]">
            <span>{isAr ? 'نهاية ساعات الهدوء' : 'Quiet hours end'}</span>
            <input
              type="time"
              className="w-input font-mono text-xs"
              value={settings.quietHoursEnd}
              onChange={(e) => void updateSettings({ quietHoursEnd: e.target.value })}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            { id: 'spiritual', ar: 'ديني وأذكار', en: 'Spiritual' },
            { id: 'encouragement', ar: 'تشجيعي هادئ', en: 'Calm cues' },
            { id: 'productivity', ar: 'إنتاجية', en: 'Productivity' },
          ] as const).map((tp) => {
            const active = settings.notificationTopics.includes(tp.id);
            return (
              <button key={tp.id} type="button" onClick={() => void toggleTopic(tp.id)} className={`min-h-[38px] rounded-full border px-3 text-xs font-medium ${active ? 'border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]' : 'border-[var(--border)] text-[var(--secondary)]'}`}>
                {isAr ? tp.ar : tp.en}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={async () => {
            const ok = await sendTestNotification(
              isAr ? 'وَتيرة' : 'Wateera',
              pickNotificationLine(settings.notificationTopics)
            );
            setNotifPerm(await getNotificationPermissionState());
            showToast(ok ? (isAr ? 'تم إرسال الإشعار التجريبي.' : 'Test notification sent.') : (isAr ? 'فعّل إذن الإشعارات أولًا.' : 'Enable permission first.'));
          }}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-3.5 text-xs font-medium sm:w-auto"
        >
          <Bell className="h-4 w-4" /><span>{isAr ? 'إرسال إشعار تجريبي' : 'Send test ping'}</span>
        </button>
      </section>

      {/* Updater & Brand / Developer Card */}
      <section className="w-card space-y-4 border-[var(--primary)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandMark size={38} />
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">وَتيرة (<bdi>Wateera</bdi>)</h2>
              <p className="text-xs text-[var(--secondary)]">{isAr ? 'الإصدار:' : 'Version:'} <BdiMono>v{APP_VERSION}</BdiMono></p>
            </div>
          </div>
          <button type="button" onClick={async () => { const r = await checkForUpdate(true); setUpdateInfo(r); showToast(r.status === 'update-available' ? `v${r.latestVersion}` : r.status === 'up-to-date' ? (isAr ? 'أنت على أحدث إصدار' : 'Up to date') : (isAr ? 'تعذّر الفحص' : 'Check failed')); }} className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--elevated)] px-3 text-xs font-medium text-[var(--primary)]">
            <RefreshCw className="h-3.5 w-3.5" /><span>{isAr ? 'تحقق من التحديث' : 'Check update'}</span>
          </button>
        </div>

        {updateInfo?.status === 'update-available' && updateInfo.manifest && (
          <div className="w-card-elevated space-y-2 p-3 text-xs">
            <div className="font-semibold text-[var(--done)]">{isAr ? 'يتوفر إصدار جديد:' : 'Update available:'} <BdiMono>v{updateInfo.latestVersion}</BdiMono></div>
            <div className="truncate text-[var(--secondary)]">SHA-256: <BdiMono>{updateInfo.manifest.sha256.slice(0, 20)}…</BdiMono></div>
            <a href={updateInfo.manifest.apkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[36px] items-center rounded bg-[var(--done)] px-3 font-medium text-[var(--on-done)]">{isAr ? 'تنزيل APK' : 'Download APK'}</a>
          </div>
        )}

        <div className="grid gap-2 sm:grid-cols-3">
          <a href={DEVELOPER_INFO.phoneHref} className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium">
            <Phone className="h-4 w-4 text-[var(--primary)]" /><BdiMono>{DEVELOPER_INFO.phoneDisplay}</BdiMono>
          </a>
          <a href={DEVELOPER_INFO.whatsappHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium">
            <MessageCircle className="h-4 w-4 text-[var(--done)]" /><span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
          </a>
          <a href={DEVELOPER_INFO.emailHref} className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium">
            <Mail className="h-4 w-4 text-[var(--accent)]" /><BdiMono className="truncate">{DEVELOPER_INFO.email}</BdiMono>
          </a>
        </div>

        <footer className="border-t border-[var(--border)] pt-3 text-center text-xs text-[var(--secondary)]">
          <bdi>{isAr ? DEVELOPER_INFO.copyrightAr : DEVELOPER_INFO.copyrightEn}</bdi>
        </footer>
      </section>

      <section className="w-card border-[var(--danger)] p-4">
        <button type="button" onClick={() => setResetOpen(true)} className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--danger)] bg-[var(--danger-soft)] px-4 text-xs font-semibold text-[var(--danger)] sm:w-auto">
          <Trash2 className="h-4 w-4" /><span>{isAr ? 'مسح جميع البيانات المحلية' : 'Reset all local data'}</span>
        </button>
      </section>

      <ModalSheet open={syncCodeModal} onClose={() => setSyncCodeModal(false)} title={isAr ? 'لصق رمز المزامنة' : 'Paste Sync Code'} closeLabel={isAr ? 'إغلاق' : 'Close'}>
        <div className="space-y-3">
          <textarea rows={4} dir="ltr" className="w-input font-mono text-xs" value={syncCodeText} onChange={(e) => setSyncCodeText(e.target.value)} placeholder="WATEERA1:..." />
          <button type="button" onClick={async () => { try { await applyBackupPayload(decodeSyncCode(syncCodeText), 'merge'); await reload(); setSyncCodeModal(false); setSyncCodeText(''); showToast(isAr ? 'تم الدمج بنجاح.' : 'Merged.'); } catch { showToast(isAr ? 'رمز غير صالح.' : 'Invalid code.'); } }} className="min-h-[44px] w-full rounded-[var(--radius-md)] bg-[var(--primary)] text-sm font-medium text-[var(--on-primary)]">
            {isAr ? 'دمج البيانات' : 'Merge'}
          </button>
        </div>
      </ModalSheet>

      <ModalSheet open={resetOpen} onClose={() => setResetOpen(false)} title={isAr ? 'مسح جميع البيانات؟' : 'Reset all data?'} closeLabel={isAr ? 'إغلاق' : 'Close'}>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setResetOpen(false)} className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--border)] px-4 text-sm">{isAr ? 'إلغاء' : 'Cancel'}</button>
          <button type="button" onClick={async () => { await resetAllDatabaseData(); setResetOpen(false); await reload(); }} className="min-h-[44px] rounded-[var(--radius-md)] bg-[var(--danger)] px-4 text-sm font-medium text-[var(--on-danger)]">{isAr ? 'مسح الكل' : 'Reset'}</button>
        </div>
      </ModalSheet>
    </div>
  );
};
