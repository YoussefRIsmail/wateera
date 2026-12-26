# Wateera (وَتيرة) v3.0 — Master Upgrade, Security & AI Architect Build Specification

> **How to use this file:** Commit this document to `docs/WATEERA_V3_MASTER_SPEC.md` (or paste it directly into your AI coding tool: Google Antigravity, Cursor, Claude Code, or Windsurf). It is a complete, **self-contained, production-grade engineering, security, and UI/UX blueprint** that upgrades the existing Stitch prototype + v2 build instructions into a hardened, zero-cost, high-scale **Web PWA + Native Android (Capacitor)** application owned exclusively by **Eng. Youssef Reda**.

---

## 0. Audit Report — Weaknesses & Defects Found in Current Project Files

Inspection of the attached Stitch archive (`onboarding`, `today`, `blueprints`, `insights`, `roadmaps`, `vault`, `wateera_design_system.md`, and `wateera_ai_build_instructions_3e09d6.md`) uncovered the following concrete defects that **must be resolved** during the build:

| # | Area | Severity | Verified Defect in Current Files | Mandatory v3.0 Fix |
| :- | :--- | :--- | :--- | :--- |
| 1 | **Repo & Updater** | 🔴 Critical | `vault/code.html` displays `youssefreda/wateera-android` (wrong handle) and assumes direct GitHub API polling (`api.github.com` hits 60 req/hr rate limit unauthenticated). | Switch to **Private source repo** `YoussefRIsmail/wateera` + **Public releases repo** `YoussefRIsmail/wateera-releases`. Check updates via CDN-cached `version.json` with SHA-256 checksum verification. |
| 2 | **Auth Identity Mix-up** | 🔴 Critical | `vault/code.html` displays `yousefzaky25@outlook.com` inside the **Google Sign-In** card. | Strictly separate **public developer contact email** (`yousefzaky25@outlook.com`) from the **Google owner/admin analytics account** (`yousefzaky25@gmail.com`). Never hardcode either email as the signed-in user's mock profile. |
| 3 | **RTL Clipping & Overflow** | 🔴 Critical | `onboarding`, `blueprints`, and `roadmaps` screenshots clip horizontally off-screen on the right under RTL layout; `today/screen.png` is missing from the export. | Enforce `box-sizing: border-box`, `overflow-x: clip`, `min-w-0` on all flex/grid children, and responsive `w-full max-w-[430px] lg:max-w-6xl` containers. Add Playwright RTL viewport overflow test in CI. |
| 4 | **Arabic Glyph / BiDi Corruption** | 🟠 High | `roadmaps` and `vault` apply `font-mono` (`JetBrains Mono`) to mixed Arabic + numeric strings (e.g., `الهدف: 15 يناير`, `التزام 92%`, `ساعات الهدوء : 23:00-05:00`), breaking connected Arabic ligatures and spacing. | **Strict BiDi Rule:** Never apply `font-mono` or non-zero `letter-spacing` to any node containing Arabic letters. Wrap *only* pure numbers, times, percentages, and emails in `<bdi className="font-mono tabular-nums" dir="ltr">`. |
| 5 | **Physical CSS Leak** | 🟠 High | `vault/code.html` uses physical `left-0.5` positioning instead of logical CSS. | Ban `left-*`, `right-*`, `ml-*`, `mr-*`, `pl-*`, `pr-*`, `text-left`, `text-right`. Use logical Tailwind properties (`start-*`, `end-*`, `ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`). |
| 6 | **Fixed Bottom Nav Overlap** | 🟠 High | `insights` and `vault` bottom navigation (`fixed bottom-0`) overlaps mid-page interactive content during scroll/capture. | Use a true App Shell (`h-dvh overflow-hidden flex flex-col`) with scrollable `<main className="flex-1 overflow-y-auto pb-[calc(5rem+env(safe-area-inset-bottom))]">` and a docked `<nav>`. |
| 7 | **Theme Fragmentation & Missing Tokens** | 🟠 High | All 6 themes exist only inside `vault/code.html` (with `!important` `.th-*` overrides), while other 5 screens are locked to light Stone Canvas. Theme definitions also omit `--status-skipped`, `--status-danger`, `--on-accent`, and `--on-done`. | Promote all **6 curated themes** to root `:root[data-theme="..."]` CSS custom properties with complete semantic + status tokens, WCAG AA `>= 4.5:1` contrast, zero `!important`, and automatic persistence across all screens. |
| 8 | **Offline Asset Dependency** | 🟠 High | All HTML screens load Tailwind, Google Fonts, and Material Symbols from external CDNs — breaking completely offline. | Bundle `@fontsource/ibm-plex-sans-arabic`, `@fontsource/ibm-plex-sans`, `@fontsource/jetbrains-mono`, compiled Tailwind CSS, and `lucide-react` locally inside the build. Zero runtime CDN dependency. |
| 9 | **Missing Security Hardening** | 🔴 Critical | Original spec omits R8/ProGuard, `allowBackup="false"`, `usesCleartextTraffic="false"`, CSP, Zod import validation, XSS/prototype-pollution guards, Firebase App Check, APK signature verification, and encrypted backups. | Implement every control in **Section 5 (Zero-Trust Security & Hardening)** as mandatory acceptance criteria. |
| 10 | **Weak Core Engineering Depth** | 🟠 High | Missing wall-clock focus timer resilience, undo snackbar, task edit/delete/reorder, time-conflict alerts, Hijri regional offset, sync tombstones/conflict resolution, Dexie schema migrations, `ErrorBoundary`, and notification action callbacks. | Implement every module in **Section 4 (Upgraded Engineering & Feature Engine)**. |
| 11 | **Mock-Only Data in Vault** | 🟡 Medium | Hardcoded `v1.0.0 → v1.1.0`, `142 سجل`, `منذ 5 د`, and fake progress bars in `vault/code.html`. | Replace 100% of static mocks with live Dexie counts, real `package.json` version, real `lastSyncAt` timestamp, and real `version.json` fetch state. |
| 12 | **Zero Automated QA** | 🟡 Medium | No unit tests, no migration tests, no RTL visual check, no bundle-size budget, no `version.json` auto-generator in CI. | Add Vitest core logic suite, strict TypeScript/ESLint gates, bundle size check, and automated `version.json` + `SHA256SUMS.txt` release publishing. |

---

## 1. AI Architect Directive, Ownership & Zero-Cost Mandate

You are a **Principal Product Architect, Application Security Engineer, Mobile/Web Engineer (React + TypeScript + Capacitor + Android), and Arabic RTL UX Specialist**. Build **Wateera (وَتيرة)** — an original, production-ready daily cadence, weekly rhythm, and goal roadmap application targeting **Web (PWA)** and **Native Android**.

### Non-Negotiable Principles
1. **Strict Originality:** Zero notebook/paper textures, zero generic purple/indigo SaaS gradients, zero circular daily habit-ring calendars, zero `backdrop-blur` glassmorphism.
2. **Independent Mental Model:** Architectural Time Cadence — **Energy Windows** (`morning`, `midday`, `evening`) + switchable **Weekly Blueprints** + linked **Roadmap Tracks**.
3. **Zero Forced Account Wall:** Full app usability in `< 10 seconds` with **zero mandatory sign-in**. Cloud backup/sync is strictly opt-in.
4. **100% Free High-Scale Stack:** Zero paid subscriptions, zero tight rate limits:
   - **Web Hosting:** Cloudflare Pages (primary, unlimited bandwidth) + optional GitHub Pages fallback.
   - **Local Database:** Dexie.js (IndexedDB) + `navigator.storage.persist()`.
   - **Auth:** Firebase Authentication (Spark free tier) — native Google Sign-In on Android, popup + redirect fallback on Web.
   - **User Cloud Sync:** Google Drive **`appDataFolder`** scope (free, user-owned, hidden app storage).
   - **Minimal Growth Analytics:** Firestore (Spark free tier) with **24-hour client-side write throttling** + server-side owner-only security rules.
   - **Update Distribution:** CDN-cached `version.json` from `YoussefRIsmail/wateera-releases` (zero `api.github.com` polling).
   - **CI/CD:** GitHub Actions (offload all `tsc`, tests, Vite builds, and Gradle APK/AAB compilations off the AI sandbox to save platform credits).
5. **Strict IP Protection & Attribution:**
   - Source code lives in **Private** repo `YoussefRIsmail/wateera`; only compiled APKs, `SHA256SUMS.txt`, and `version.json` are published to **Public** repo `YoussefRIsmail/wateera-releases`.
   - Use strict **All Rights Reserved `LICENSE`** (never MIT/Apache) and file-header copyright notices.
   - Keep the visible **About & Developer Card** inside `/vault` crediting:
     - **Developer:** `Eng. Youssef Reda`
     - **Phone / WhatsApp:** `01019584594` (`tel:+201019584594` | `https://wa.me/201019584594`)
     - **Contact Email:** `yousefzaky25@outlook.com` (`mailto:yousefzaky25@outlook.com`)
     - **Owner/Admin Analytics Google Account (server rules only — do NOT display as public contact):** `yousefzaky25@gmail.com`
     - **Copyright (AR):** `© 2026 Eng. Youssef Reda — جميع الحقوق محفوظة.`
     - **Copyright (EN):** `© 2026 Eng. Youssef Reda. All rights reserved.`

---

## 2. Production Repository Structure

```text
wateera/                                  # Private source repository
├── .github/
│   ├── workflows/
│   │   ├── ci-web.yml                    # Typecheck, lint, Vitest, bundle budget, Cloudflare/GH Pages
│   │   └── build-android.yml             # Cap sync, signed R8 APK/AAB, SHA256, version.json -> wateera-releases
│   ├── ISSUE_TEMPLATE/
│   └── pull_request_template.md
├── android/                              # Capacitor Android project (hardened Gradle + manifest)
│   └── app/
│       ├── proguard-rules.pro            # R8 keep rules for Capacitor, Firebase, WebView bridge
│       └── src/main/res/xml/
│           ├── network_security_config.xml   # HTTPS-only, cleartext disabled
│           └── data_extraction_rules.xml     # Block unencrypted ADB/cloud extraction
├── public/
│   ├── icons/                            # PWA icons (192, 512, maskable)
│   └── favicon.svg                       # Original geometric cadence mark
├── src/
│   ├── app/                              # AppShell, router, ErrorBoundary, UndoToastProvider, AppInit
│   ├── core/                             # Pure domain logic (100% unit-testable, zero React/DOM)
│   │   ├── cadence.ts                    # Energy window resolver, time conflict detector
│   │   ├── streaks.ts                    # Consistency score, streak & grace-day engine
│   │   ├── hijri.ts                      # Dual Gregorian/Hijri formatter with regional offset (-2..+2)
│   │   ├── semver.ts                     # Safe SemVer comparator & update decision engine
│   │   └── notifications-content.ts      # Offline pool: spiritual (أذكار), encouragement, productivity
│   ├── security/
│   │   ├── schemas.ts                    # Strict Zod validation schemas (backups, version.json, storage)
│   │   ├── sanitize.ts                   # Prototype-pollution strip, file-size guard, safe URL check
│   │   ├── crypto.ts                     # Web Crypto API: SHA-256 checksum & optional AES-GCM-256 backup
│   │   └── integrity.ts                  # Native APK signature SHA-256 verifier bridge
│   ├── db/
│   │   ├── index.ts                      # Dexie v4 schema, versioned migrations, atomic transactions
│   │   ├── repository.ts                 # Typed CRUD with tombstones (`deletedAt`, `updatedAt`, `deviceId`)
│   │   └── seeds.ts                      # 3 starter blueprint templates (Standard, Focus, Ramadan/Rest)
│   ├── sync/
│   │   ├── types.ts                      # BackupProvider & SyncProvider interfaces
│   │   ├── localBackup.ts                # Plain JSON & AES-GCM encrypted `.wateera.enc` import/export
│   │   ├── driveSync.ts                  # Google Drive `appDataFolder` delta sync + LWW merge
│   │   └── telemetry.ts                  # Minimal 24h-throttled Firestore heartbeat for owner analytics
│   ├── platform/
│   │   ├── index.ts                      # Platform detector (web | android)
│   │   ├── auth.ts                       # Native @capacitor-firebase/authentication | Web Popup+Redirect
│   │   ├── notifications.ts              # LocalNotifications + actions (إنجاز / تأجيل 15 د) + quiet hours
│   │   ├── haptics.ts                    # Native haptics (no-op on web)
│   │   ├── backup.ts                     # Native Filesystem+Share | Web Blob download
│   │   ├── updater.ts                    # CDN-cached version.json checker + SHA-256 display
│   │   ├── wakeLock.ts                   # Screen Wake Lock API during active Focus Timer
│   │   └── systemUi.ts                   # StatusBar theme sync, SplashScreen, Back button stack
│   ├── components/                       # Accessible primitives (Button, Sheet, Tabs, Toast, EmptyState, BdiMono)
│   ├── features/
│   │   ├── onboarding/                   # 3-step skippable setup + theme/template preview + opt-in Google
│   │   ├── today/                        # الآن — Live windows, wall-clock Focus Timer, ad-hoc, reflection
│   │   ├── blueprints/                   # الإيقاع — Multi-mode switcher, multi-day creator, conflict alert, reorder
│   │   ├── insights/                     # السِّجل — 12w/monthly heatmap, cell drawer, peak window, per-task bars
│   │   ├── roadmaps/                     # المسارات — 4 stages, milestone CRUD, live linked habit adherence
│   │   └── vault/                        # البيانات — Auth/Sync, 6 themes, Updater, Backup/Enc, Notifs, Dev Card
│   ├── i18n/                             # Typed ar.json & en.json dictionaries (zero hardcoded strings)
│   ├── store/                            # Zustand UI state (activeModal, undoQueue, activeTimer, toasts)
│   └── styles/
│       └── tokens.css                    # All 6 themes + spacing/radius/motion + logical RTL rules
├── tests/
│   ├── core.test.ts                      # Streaks, grace days, Hijri offset, conflicts, SemVer
│   ├── security.test.ts                  # Zod rejection, prototype pollution, AES-GCM round-trip
│   └── sync.test.ts                      # LWW conflict resolution & tombstone merge
├── docs/
│   ├── WATEERA_V3_MASTER_SPEC.md         # This specification
│   ├── ARCHITECTURE.md
│   ├── PRIVACY.md                        # Bilingual local-first privacy policy
│   ├── SECURITY_RULES.md                 # Firestore owner-only rules & App Check setup
│   └── RELEASE_GUIDE.md                  # Keystore, SHA-1/SHA-256, Cloudflare Pages & Tag releases
├── capacitor.config.ts
├── firestore.rules                       # Deployable owner-only security rules
├── vite.config.ts                        # vite-plugin-pwa, strict chunking, dynamic base path
├── LICENSE                               # Strict All Rights Reserved
├── SECURITY.md
└── README.md
```

---

## 3. Upgraded Data Schema (`Dexie.js` v4 + Sync Tombstones)

All mutable entities include sync metadata (`updatedAt`, `deletedAt`, `deviceId`) so offline edits on multiple devices merge deterministically via **per-record Last-Write-Wins (LWW) with tombstones** without silently resurrecting deleted items.

```ts
export type EnergyWindow = 'morning' | 'midday' | 'evening';
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Sun ... 6 = Sat
export type TaskStatus = 'pending' | 'done' | 'skipped' | 'deferred';
export type TrackStage = 'active' | 'next' | 'deferred' | 'completed';
export type ThemeId = 'stone' | 'obsidian' | 'sand' | 'sage' | 'sapphire' | 'espresso';
export type NotificationTopic = 'spiritual' | 'encouragement' | 'productivity';

export interface SyncMeta {
  updatedAt: string;   // ISO 8601 UTC timestamp
  deletedAt?: string;  // Soft-delete tombstone (pruned after 90 days post-sync)
  deviceId: string;    // Anonymous random UUID persisted locally
}

export interface Blueprint extends SyncMeta {
  id: string;
  name: string;
  isActive: boolean;
  createdAt: string;
}

export interface BlueprintTask extends SyncMeta {
  id: string;
  blueprintId: string;
  title: string;
  daysOfWeek: DayOfWeek[];
  window: EnergyWindow;
  startTime?: string;              // "HH:mm" (24h)
  durationMinutes?: number;        // 5..480
  reminderOffsetMinutes?: number | null; // 0 | 10 | 15 | 30 | null
  priority: 'core' | 'flexible';
  linkedTrackId?: string;
  orderIndex: number;
  isArchived: boolean;
}

export interface AdHocTask extends SyncMeta {
  id: string;
  dateKey: string;                 // "YYYY-MM-DD"
  title: string;
  window: EnergyWindow;
  startTime?: string;
  durationMinutes?: number;
  priority: 'core' | 'flexible';
  status: TaskStatus;
  completedAt?: string;
  deferredFromDate?: string;
}

export interface DailyTaskLog extends SyncMeta {
  id: string;                      // `${dateKey}_${blueprintTaskId}`
  dateKey: string;
  blueprintTaskId: string;
  status: TaskStatus;
  completedAt?: string;
}

export interface FocusSession extends SyncMeta {
  id: string;
  dateKey: string;
  taskId?: string;
  taskTitle: string;
  window: EnergyWindow;
  startedAt: string;               // ISO UTC (wall-clock source of truth)
  plannedSeconds: number;
  actualSeconds: number;
  completed: boolean;
}

export interface DailyNote extends SyncMeta {
  dateKey: string;
  reflection: string;
  isGraceDay: boolean;
}

export interface RoadmapTrack extends SyncMeta {
  id: string;
  title: string;
  outcome: string;
  stage: TrackStage;
  targetDate?: string;
  createdAt: string;
}

export interface Milestone extends SyncMeta {
  id: string;
  trackId: string;
  title: string;
  isDone: boolean;
  orderIndex: number;
}

export interface NotificationScheduleRecord {
  id: number;                      // Deterministic positive 32-bit hash for Android AlarmManager
  taskId: string;
  dateKey: string;
  fireAt: string;
}

export interface UserSettings extends SyncMeta {
  id: 'singleton';
  language: 'ar' | 'en';
  themeMode: 'manual' | 'system';
  themeId: ThemeId;                // Active theme (defaults to 'stone' light / 'obsidian' dark)
  weekStart: DayOfWeek;            // Default: 6 (Saturday)
  showHijriDate: boolean;
  hijriOffsetDays: -2 | -1 | 0 | 1 | 2; // Regional moon-sighting adjustment
  graceDaysPerWeek: number;        // 0..3, default: 1
  windows: {
    morningStart: string;          // "04:00"
    middayStart: string;           // "12:00"
    eveningStart: string;          // "18:00"
  };
  notificationsEnabled: boolean;
  notificationTopics: NotificationTopic[]; // ['spiritual', 'encouragement', 'productivity']
  quietHoursStart: string;         // "23:00"
  quietHoursEnd: string;           // "05:00"
  autoCheckUpdates: boolean;
  dismissedUpdateVersion?: string;
  onboardingCompleted: boolean;
  lastBackupAt?: string;
  lastCloudSyncAt?: string;
  lastTelemetryPingAt?: string;    // Enforces 24h Firestore write throttle
}
```

### Mandatory Migration & Integrity Rules
- Initialize Dexie `version(1)` for legacy imports and `version(2)` adding `focusSessions`, `notificationSchedules`, and `SyncMeta` defaults via `.upgrade(...)`.
- Wrap multi-table operations (e.g., deleting a Blueprint + cascading tasks, importing a backup, deferring a task to tomorrow) inside `db.transaction('rw', ...)`.
- Persist storage durability on launch via `navigator.storage?.persist?.()`.

---

## 4. Upgraded Engineering & Functional Engines (Strengthening Weak Spots)

### 4.1 Wall-Clock Focus Timer (Survives App Backgrounding & Screen Lock)
- Never rely on `setInterval` decrementing a counter. Store `{ sessionId, taskId, startedAt, endAt, plannedSeconds, pausedRemainingSec }` in Zustand + `localStorage`.
- On every tick (`250ms` UI refresh) and on `visibilitychange` / Android `appStateChange('active')`, compute `remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))`.
- Schedule a single local completion notification at `endAt` (canceled automatically if paused/stopped).
- Acquire **Screen Wake Lock** (`src/platform/wakeLock.ts`) while running, gracefully releasing on pause/complete/unmount.
- On completion: trigger medium haptic feedback, write a `FocusSession` row to Dexie, and offer 1-tap "تحديد المهمة كمُنجزة" (Mark task done).

### 4.2 Undo Stack & Safe Task Operations
- Every destructive or state-changing action (`done`, `skip`, `defer`, `delete task`, `delete track`, `archive blueprint`) executes optimistically and pushes a **5-second Undo Toast** restoring the previous snapshot inside a Dexie transaction.
- Add full **Edit / Duplicate / Delete / Reorder** (`up`/`down` accessible buttons + optional pointer drag) for tasks inside each Energy Window.
- **Time-Conflict Detector (`src/core/cadence.ts`):** When creating or editing a BlueprintTask with `startTime` + `durationMinutes`, warn inline (non-blocking) if it overlaps another task on the same weekday.

### 4.3 Streak, Grace Days & Peak Window Math (`src/core/streaks.ts`)
- A day counts as **satisfied** if:
  - `(completedCoreTasks / totalScheduledCoreTasks) >= 0.7`, OR
  - the day is explicitly marked `isGraceDay: true` (consuming 1 grace day from the weekly quota `graceDaysPerWeek`), OR
  - the day had 0 scheduled tasks (rest day).
- **Peak Energy Window** computes `completed / scheduled` across the last 30 days per window, requiring a minimum of 3 scheduled occurrences before declaring a peak (prevents noisy 1/1 = 100% distortion).
- **Heatmap Cell Drawer:** Tapping any cell in the 12-week or monthly grid opens a clean bottom sheet showing that day's completed/skipped/deferred tasks, focus minutes, and reflection note.

### 4.4 Smart Notification Engine (`src/platform/notifications.ts`)
- Supports **3 opt-in topics**: `ديني وأذكار` (spiritual/remembrance), `تشجيعي` (calm encouragement — zero guilt), and `نصائح إنتاجية` (concise productivity cues).
- Respects **Quiet Hours** (`quietHoursStart` → `quietHoursEnd`, properly handling overnight spans like `23:00 → 05:00`!).
- On Android (`@capacitor/local-notifications`): registers dedicated notification channel `wateera_cadence` (`إشعارات وتيرة`) with **interactive action buttons**:
  - `mark_done` (`إنجاز`) → updates `DailyTaskLog` in Dexie directly on action callback.
  - `snooze_15m` (`تأجيل 15 د`) → reschedules notification `+15 minutes`.
- **Idempotency & Cap:** Always compute deterministic integer notification IDs and stay within Android's safe alarm window (schedule rolling **next 7 days** only; re-sync on `BOOT_COMPLETED` and app resume).

### 4.5 Zero-Cost Cloud Auth & Google Drive `appDataFolder` Sync
- **Platform Auth (`src/platform/auth.ts`):**
  - **Android:** `@capacitor-firebase/authentication` native Google Sign-In (requires `google-services.json` + registered SHA-1 and SHA-256 fingerprints in Firebase Console).
  - **Web:** Firebase Web SDK `signInWithPopup` with automatic fallback to `signInWithRedirect` when popup is blocked on mobile browsers (ensure Cloudflare Pages & GitHub Pages domains are in Firebase Authorized Domains).
- **Sync Strategy (`src/sync/driveSync.ts`):**
  - Uses Google Drive scope **`https://www.googleapis.com/auth/drive.appdata`** (hidden private app folder — user's personal Drive files are never touched).
  - Single compact compressed JSON file (`wateera_sync_v3.json`) uploaded only when local dirty flag is set + debounced (minimum 60s between writes) or manually via `"مزامنة الآن"`.
  - **Conflict Resolution:** Per-record merge comparing `updatedAt` ISO UTC timestamps; tombstones (`deletedAt`) win if newer than the counterpart edit.
  - **Zero-Loss Guarantee:** Always create an automatic local recovery snapshot before applying a remote pull or full backup import.

### 4.6 Zero-Cost Owner-Only Analytics (`src/sync/telemetry.ts`)
- Writes **at most 1 tiny document per user per 24 hours** to Firestore `activeUsers/{uid}` containing ONLY `{ lastSeenDate: 'YYYY-MM-DD', appVersion, platform: 'web' | 'android' }` — **NO** task titles, notes, names, or personal content!
- Client checks `settings.lastTelemetryPingAt`; skips write if `< 24h` old.
- **Firestore Security Rules (`firestore.rules`)** strictly enforce:
  ```javascript
  rules_version = '2';
  service cloud.firestore {
    match /databases/{database}/documents {
      // Strictly validate minimal anonymous-content heartbeat per signed-in user
      match /activeUsers/{uid} {
        allow create, update: if request.auth != null
          && request.auth.uid == uid
          && request.resource.data.keys().hasOnly(['lastSeenDate', 'appVersion', 'platform'])
          && request.resource.data.platform in ['web', 'android'];
        allow read: if request.auth != null
          && (
            request.auth.uid == uid ||
            (request.auth.token.email == 'yousefzaky25@gmail.com'
              && request.auth.token.email_verified == true)
          );
        allow delete: if request.auth != null && request.auth.uid == uid;
      }

      // Deny everything else by default
      match /{document=**} {
        allow read, write: if false;
      }
    }
  }
  ```

### 4.7 Rate-Limit-Free In-App Auto-Updater (`src/platform/updater.ts`)
- **NEVER** query `api.github.com/repos/.../releases/latest` (hits 60 req/hr limit).
- Fetch CDN-cached static JSON:
  `https://raw.githubusercontent.com/YoussefRIsmail/wateera-releases/main/version.json`
  *(Mirrorable on Cloudflare Pages for even faster global edge caching.)*
- Validate response strictly with **Zod** (`src/security/schemas.ts`):
  ```json
  {
    "latestVersion": "3.0.0",
    "minSupportedVersion": "2.1.0",
    "apkUrl": "https://github.com/YoussefRIsmail/wateera-releases/releases/download/v3.0.0/wateera-release.apk",
    "sha256": "<64-hex-chars>",
    "sizeBytes": 12450890,
    "publishedAt": "2026-12-26T00:00:00Z",
    "notesAr": ["تحسين الأداء والأمان", "إضافة 6 سمات متكاملة"],
    "notesEn": ["Security and performance upgrades", "Added 6 cohesive themes"]
  }
  ```
- Only allow `apkUrl` starting with `https://github.com/YoussefRIsmail/wateera-releases/` (prevents URL hijacking if JSON is compromised).
- Cache check result for `12 hours` unless user taps `"تحقق الآن"`. Display `sha256` verification status and release notes cleanly.

---

## 5. Zero-Trust Security & Hardening Specification

### 5.1 Android Native Security (`android/`)
1. **R8 Shrinking & Obfuscation:** In `android/app/build.gradle`:
   - `minifyEnabled true`, `shrinkResources true` on `release` buildType.
   - Maintain `proguard-rules.pro` with explicit keep rules for Capacitor plugins, Firebase Auth, and WebView `@JavascriptInterface`.
2. **Backup & Data Extraction Lockdown (`AndroidManifest.xml`):**
   - `android:allowBackup="false"`
   - `android:fullBackupContent="false"`
   - `android:dataExtractionRules="@xml/data_extraction_rules"` (exclude app database/preferences from unencrypted ADB backup and device-to-device cleartext transfer).
   - `android:usesCleartextTraffic="false"` + `network_security_config.xml` enforcing HTTPS only.
3. **Minimal Permissions Only:** `INTERNET` (for opt-in sync/updates), `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`, `WAKE_LOCK`. **ZERO** contacts, SMS, location, camera, microphone, or storage-all-files permissions.
4. **Keystore Hygiene:** Fixed release `.jks` keystore stored ONLY in GitHub Actions Secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`). Updating installed APKs seamlessly depends on keeping the **same keystore forever**.
5. **Runtime APK Signature Verification (`src/security/integrity.ts`):** Small Kotlin Capacitor plugin checks the installed APK signing certificate SHA-256 against `BuildConfig.EXPECTED_CERT_SHA256` on release builds; logs tamper flag and displays a polite non-crashing warning banner if re-signed/tampered by a third party.
6. **Firebase App Check:** Enable Play Integrity provider on Android and reCAPTCHA Enterprise / Turnstile on Web so unauthorized clones cannot abuse your Firebase project quota.

### 5.2 Web & Data Security
1. **Strict Content Security Policy (CSP)** in `index.html`:
   - `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https:; connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://raw.githubusercontent.com; frame-ancestors 'none'; base-uri 'self';`
   - Zero inline `onclick="..."` handlers. Zero `eval` / `new Function`.
2. **Zod Validation & Prototype-Pollution Defense (`src/security/schemas.ts`, `sanitize.ts`):**
   - Validate every imported JSON backup, `version.json`, and remote Drive sync payload with strict Zod schemas.
   - Reject files `> 10 MB`. Recursively strip `__proto__`, `constructor`, and `prototype` keys before parsing.
   - Zero `dangerouslySetInnerHTML` or raw `innerHTML` anywhere in `src/`.
3. **Optional Encrypted Backup (`.wateera.enc`):**
   - Uses Web Crypto API: **PBKDF2-SHA256** (`310,000` iterations, random 16-byte salt) → **AES-GCM-256** (random 12-byte IV). Stores `{ format: 'wateera-enc-v1', salt, iv, ciphertext, checksum }`. Password is never stored.
4. **ErrorBoundary & Recovery Mode:**
   - Wrap root app in React `ErrorBoundary`. On unrecoverable Dexie corruption, display a calm Arabic recovery screen offering **Export Raw Backup** before **Reset Database**.

---

## 6. Production UI/UX Design System (All 6 Themes + RTL Perfection)

### 6.1 Global 6-Theme Token Matrix (`src/styles/tokens.css`)
Apply via `<html data-theme="<id>" dir="rtl" lang="ar">`. **Zero `!important` overrides.** Every theme meets **WCAG AA `>= 4.5:1`** contrast:

| Token | `stone` (حجر معماري · Light) | `obsidian` (ليل أوبسيديان · Dark) | `sand` (رمال دافئة · Light) | `sage` (ندى الزيتون · Light) | `sapphire` (ياقوت ليلي · Dark) | `espresso` (قهوة وذهب · Dark) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `--canvas` | `#F5F6F3` | `#0E1111` | `#F7F3EC` | `#F1F5F2` | `#0D1321` | `#14110F` |
| `--surface` | `#FFFFFF` | `#161B1B` | `#FFFDF9` | `#FFFFFF` | `#161F33` | `#1E1916` |
| `--elevated` | `#ECEEE9` | `#1E2525` | `#EFE7DA` | `#E4ECE6` | `#1E2942` | `#28211D` |
| `--border` | `#DFE3DC` | `#2A3333` | `#E2D6C3` | `#D2DFD6` | `#2C3A59` | `#3B302A` |
| `--text` | `#141919` | `#F2F4F1` | `#231C16` | `#132019` | `#F0F4F8` | `#F5EFEA` |
| `--secondary` | `#525C5B` | `#9CA8A6` | `#6B5D4D` | `#4D6155` | `#9FB0CC` | `#B8A99E` |
| `--primary` | `#0F4C5C` | `#2A8C9E` | `#8C4A27` | `#1F5E4B` | `#38BDF8` | `#D4A359` |
| `--on-primary` | `#FFFFFF` | `#0E1111` | `#FFFFFF` | `#FFFFFF` | `#0D1321` | `#14110F` |
| `--accent` | `#D97706` | `#F59E0B` | `#C2820A` | `#B45309` | `#FBBF24` | `#E07A5F` |
| `--on-accent` | `#141919` | `#0E1111` | `#FFFFFF` | `#FFFFFF` | `#0D1321` | `#14110F` |
| `--done` | `#15803D` | `#22C55E` | `#2F6F4E` | `#15803D` | `#34D399` | `#4ADE80` |
| `--on-done` | `#FFFFFF` | `#0E1111` | `#FFFFFF` | `#FFFFFF` | `#0D1321` | `#14110F` |
| `--skipped` | `#B45309` | `#FBBF24` | `#9A6306` | `#B45309` | `#FBBF24` | `#F59E0B` |
| `--on-skipped` | `#FFFFFF` | `#0E1111` | `#FFFFFF` | `#FFFFFF` | `#0D1321` | `#14110F` |
| `--danger` | `#B91C1C` | `#EF4444` | `#B91C1C` | `#B91C1C` | `#F87171` | `#F87171` |
| `--on-danger` | `#FFFFFF` | `#0E1111` | `#FFFFFF` | `#FFFFFF` | `#0D1321` | `#14110F` |

Sync `<meta name="theme-color">` and `@capacitor/status-bar` style (`LIGHT`/`DARK`) dynamically whenever `themeId` changes.

### 6.2 Strict Arabic RTL & Typography Component (`<BdiMono />`)
- Self-host `@fontsource/ibm-plex-sans-arabic` (400, 500, 600, 700), `@fontsource/ibm-plex-sans` (400, 500, 600, 700), and `@fontsource/jetbrains-mono` (500, 600).
- **Zero letter-spacing (`0px`)** on Arabic text everywhere.
- Provide a dedicated `<BdiMono>` primitive for numbers, durations, percentages, dates, versions, and emails:
  ```tsx
  export const BdiMono = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
    <bdi dir="ltr" className={`font-mono tabular-nums tracking-normal inline-block ${className}`}>
      {children}
    </bdi>
  );
  ```
- **Logical layout rule:** Enforce an ESLint rule or PR checklist banning `ml-`, `mr-`, `pl-`, `pr-`, `left-`, `right-`, `text-left`, `text-right`.

### 6.3 Responsive App Shell & Accessibility
- **Mobile (`< 1024px`):** `h-dvh overflow-hidden flex flex-col`, scrollable `<main>` with bottom padding for the docked `56px + env(safe-area-inset-bottom)` 5-tab navigation bar (`>= 48px` tap targets).
- **Desktop / Tablet (`>= 1024px`):** Fixed logical-start side rail (`240px`) + centered content grid (`max-w-5xl`).
- **Accessibility & Motion:** `focus-visible` ring in `--primary`, `aria-label` on icon-only buttons, keyboard `Escape` + focus trap on sheets/modals, Android hardware back button closes topmost sheet before navigating back/exiting, respect `prefers-reduced-motion: reduce`.
- **Resilient States:** Every view implements (1) Loading skeleton, (2) First-run empty state with 1-tap action, (3) Error/recovery state, (4) Populated state.

---

## 7. Automated CI/CD & Quality Gates (GitHub-First)

### 7.1 `.github/workflows/ci-web.yml`
Runs on `push` / `pull_request` to `main`:
1. `npm ci`
2. `npx tsc --noEmit`
3. `npm run lint`
4. `npx vitest run` (unit tests: streaks, grace days, Hijri offset, conflict detection, SemVer, Zod security, AES-GCM round-trip, LWW sync merge)
5. `npm run build` with `VITE_BASE_PATH=/` (or repo base path)
6. Bundle budget check (fail if initial JS gzip exceeds `280 KB`)
7. Deploy `dist/` to **Cloudflare Pages** (recommended) or GitHub Pages.

### 7.2 `.github/workflows/build-android.yml`
Runs on tag push `v*.*.*` or `workflow_dispatch`:
1. Build web assets (`VITE_BASE_PATH=./`) + `npx cap sync android`.
2. Decode `ANDROID_KEYSTORE_BASE64` on tag builds.
3. Run `./gradlew assembleRelease bundleRelease` with R8 enabled and `-PEXPECTED_CERT_SHA256=${{ secrets.ANDROID_CERT_SHA256 }}`.
4. Verify APK signature via `apksigner verify --print-certs`.
5. Generate `SHA256SUMS.txt` and `version.json` automatically from `package.json` version + real APK SHA-256 + byte size.
6. Upload artifacts and publish APK + `SHA256SUMS.txt` + `version.json` to **`YoussefRIsmail/wateera-releases`** (using `RELEASES_REPO_TOKEN` secret) — keeping source code private!

---

## 8. Phased AI Build Prompts (Low-Credit Execution Order)

Execute **one prompt at a time** inside your AI builder (Antigravity / Cursor / Claude Code):

1. **Prompt 1 — Bootstrap, Security Foundation, 6 Themes & CI/CD**
   > "Follow `docs/WATEERA_V3_MASTER_SPEC.md`. Initialize/upgrade the `wateera` repo with React 18, TypeScript strict mode, Vite, Tailwind CSS, `vite-plugin-pwa`, Dexie.js v4, Zustand, Zod, `lucide-react`, and **self-hosted** `@fontsource/ibm-plex-sans-arabic`, `@fontsource/ibm-plex-sans`, and `@fontsource/jetbrains-mono` (zero CDN links). Implement the strict **All Rights Reserved `LICENSE`** and copyright headers for **Eng. Youssef Reda** (`01019584594`, `yousefzaky25@outlook.com`). Add `src/styles/tokens.css` with all 6 themes (`stone`, `obsidian`, `sand`, `sage`, `sapphire`, `espresso`) including status tokens (`done`, `skipped`, `danger`, `on-*`), `<BdiMono />` component, responsive App Shell fixing all RTL clipping and bottom-nav overlap bugs, strict CSP in `index.html`, `ErrorBoundary`, and both GitHub Actions workflows (`ci-web.yml` & `build-android.yml`). Run `tsc`, `lint`, and commit cleanly."

2. **Prompt 2 — Pure Core Engines, Dexie v4 Schema & Security Tests**
   > "Implement `src/core/` (`cadence.ts`, `streaks.ts`, `hijri.ts` with `-2..+2` offset, `semver.ts`, `notifications-content.ts`), `src/security/` (`schemas.ts` with Zod, `sanitize.ts` prototype-pollution guard, `crypto.ts` SHA-256 + AES-GCM-256 PBKDF2 310k backup encryption), and `src/db/` (Dexie v4 schema with `SyncMeta` tombstones, `FocusSession`, atomic transactions, v1→v2 migration, and 3 starter blueprint templates). Write comprehensive Vitest unit tests in `tests/` covering streaks, grace days, overnight quiet hours, Hijri offset, SemVer, Zod rejection, AES-GCM round-trip, and LWW tombstone merge. Commit cleanly."

3. **Prompt 3 — Onboarding, Blueprints & Live Today + Wall-Clock Timer**
   > "Build `features/onboarding/` (3-step skippable setup with template selector, theme preview, and optional Google connect), `features/blueprints/` (switchable modes, multi-day recurring task creator, time-conflict warning banner, edit/duplicate/delete/reorder, archive), and `features/today/` (dual Gregorian/Hijri date, 3 Energy Windows with amber active border, quick actions done/skip/defer + 5s Undo Toast, ad-hoc tasks, daily reflection, and resilient **wall-clock Focus Timer** using `endAt`, Wake Lock, and `FocusSession` logging). Use `<BdiMono />` for every number/time/percent and logical CSS properties only. Commit cleanly."

4. **Prompt 4 — Insights Heatmap, Roadmaps & Complete Vault**
   > "Build `features/insights/` (12-week & monthly accessible CSS Grid heatmap, day detail drawer, 30-day Consistency Score, Streak with Grace Days, Peak Energy Window with 3-task minimum guard, per-task completion bars, focus minutes summary), `features/roadmaps/` (4 stages, milestone CRUD, live linked habit adherence), and `features/vault/` with REAL Dexie/package data (zero mocks): local vs Google account card, 6-theme live switcher, CDN-cached `version.json` updater (`YoussefRIsmail/wateera-releases`) with SHA-256 display, JSON + AES-GCM encrypted backup export/import with Zod preview & merge/replace, Notification Topics (`spiritual`, `encouragement`, `productivity`) + quiet hours + test ping, Hijri offset setting, Privacy Policy, Danger-Zone reset, and visible **About & Developer Card** (`Eng. Youssef Reda`, Call/WhatsApp `01019584594`, Email `yousefzaky25@outlook.com`, `© 2026 Eng. Youssef Reda — جميع الحقوق محفوظة`). Commit cleanly."

5. **Prompt 5 — Zero-Cost Cloud Auth, Drive Sync, Telemetry & Security Rules**
   > "Implement `src/platform/auth.ts` (`@capacitor-firebase/authentication` native Android + Web `signInWithPopup` with `signInWithRedirect` fallback), `src/sync/driveSync.ts` (Google Drive `appDataFolder` delta sync with LWW + tombstones + auto pre-pull local snapshot), `src/sync/telemetry.ts` (24h-throttled minimal Firestore heartbeat), and commit `firestore.rules` restricting aggregate read access strictly to verified `yousefzaky25@gmail.com`. Keep owner analytics email completely separate from public contact email `yousefzaky25@outlook.com`. Wire Firebase App Check setup notes in `docs/SECURITY_RULES.md`. Commit cleanly."

6. **Prompt 6 — Android Hardening, Native Bridge & First Signed Release**
   > "Configure `capacitor.config.ts` and harden `android/`: enable R8 `minifyEnabled` + `shrinkResources`, write `proguard-rules.pro`, set `allowBackup="false"`, `fullBackupContent="false"`, `usesCleartextTraffic="false"`, add `network_security_config.xml` and `data_extraction_rules.xml`, wire minimal manifest permissions, implement `@capacitor/local-notifications` action handlers (`إنجاز` / `تأجيل 15 د`) + `BOOT_COMPLETED` rescheduler, `@capacitor/haptics`, `@capacitor/filesystem` + `@capacitor/share`, `@capacitor/status-bar` theme sync, hardware back button stack, and runtime APK signature SHA-256 verifier (`src/security/integrity.ts`). Update `README.md`, `SECURITY.md`, `docs/PRIVACY.md`, and `docs/RELEASE_GUIDE.md`. Commit and push to trigger GitHub Actions."

---

## 9. Final Production Acceptance Checklist

- [ ] All 6 screens render cleanly at `360px`, `390px`, `430px`, `768px`, and `1440px` in **both RTL (`ar`) and LTR (`en`)** with zero horizontal overflow and zero nav overlap.
- [ ] All 6 themes (`stone`, `obsidian`, `sand`, `sage`, `sapphire`, `espresso`) apply cleanly across **every screen**, syncing `<meta name="theme-color">` and Android StatusBar with WCAG AA `>= 4.5:1`.
- [ ] Zero broken Arabic ligatures (`<BdiMono />` used on all numbers/times/emails; zero `font-mono` or letter-spacing on Arabic nodes; zero physical `left-*`/`right-*`/`ml-*`/`mr-*`).
- [ ] 100% offline-functional (self-hosted fonts, compiled Tailwind, `lucide-react`, Dexie v4 + `storage.persist()`).
- [ ] Security checks passed: strict CSP, zero `innerHTML`/`eval`, Zod validation on imports/updates, optional AES-GCM-256 encrypted backup, Android R8 + `allowBackup="false"` + HTTPS-only + APK SHA-256 verifier + Firebase App Check.
- [ ] Zero-cost scale verified: Cloudflare Pages hosting, Google Drive `appDataFolder` sync, 24h-throttled Firestore heartbeat with owner-only rule (`yousefzaky25@gmail.com`), CDN-cached `version.json` updater (`YoussefRIsmail/wateera-releases`).
- [ ] IP & Attribution verified: strict All Rights Reserved `LICENSE`, private source repo strategy, visible in-app About & Developer Card crediting `Eng. Youssef Reda` (`01019584594`, `yousefzaky25@outlook.com`).
