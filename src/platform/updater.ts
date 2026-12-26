/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { APP_VERSION } from './index';
import { isUpdateAvailable, isBelowMinimum } from '@/core/semver';
import { versionManifestSchema, type VersionManifest } from '@/security/schemas';

const VERSION_URL = './version.json';
const CACHE_KEY = 'wateera-update-cache-v3';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export interface UpdateCheckResult {
  status: 'up-to-date' | 'update-available' | 'error';
  currentVersion: string;
  latestVersion: string;
  mandatory: boolean;
  manifest: VersionManifest | null;
}

export async function checkForUpdate(force = false): Promise<UpdateCheckResult> {
  const errResult: UpdateCheckResult = {
    status: 'error',
    currentVersion: APP_VERSION,
    latestVersion: APP_VERSION,
    mandatory: false,
    manifest: null,
  };

  if (typeof window === 'undefined' || typeof fetch === 'undefined') return errResult;

  if (!force) {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as { ts: number; result: UpdateCheckResult };
        if (Date.now() - cached.ts < CACHE_TTL_MS && cached.result.currentVersion === APP_VERSION) {
          return cached.result;
        }
      }
    } catch { /* ignore */ }
  }

  try {
    const bucket = Math.floor(Date.now() / 3600000);
    const res = await fetch(`${VERSION_URL}?t=${bucket}`, { cache: 'no-cache' });
    if (!res.ok) return errResult;
    const raw = await res.json();
    const manifest = versionManifestSchema.parse(raw);
    const hasUpdate = isUpdateAvailable(manifest.latestVersion, APP_VERSION);
    const mandatory = manifest.minSupportedVersion
      ? isBelowMinimum(APP_VERSION, manifest.minSupportedVersion)
      : false;
    const result: UpdateCheckResult = {
      status: hasUpdate ? 'update-available' : 'up-to-date',
      currentVersion: APP_VERSION,
      latestVersion: manifest.latestVersion,
      mandatory,
      manifest,
    };
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), result }));
    } catch { /* ignore */ }
    return result;
  } catch {
    return errResult;
  }
}
