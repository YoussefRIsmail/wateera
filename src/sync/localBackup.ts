/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { db } from '@/db';
import { backupPayloadSchema, type ValidatedBackupPayload } from '@/security/schemas';
import { safeJsonParse } from '@/security/sanitize';
import { decryptBackup, encryptBackup, type EncryptedBackupEnvelope } from '@/security/crypto';
import type { SyncMeta } from '@/core/types';

/**
 * Pure per-record Last-Write-Wins (LWW) merge with tombstone preservation.
 */
export function mergeByLww<T extends SyncMeta>(
  localList: T[],
  remoteList: T[],
  keyFn: (row: T) => string
): T[] {
  const map = new Map<string, T>();
  for (const row of localList) {
    map.set(keyFn(row), row);
  }
  for (const remote of remoteList) {
    const k = keyFn(remote);
    const local = map.get(k);
    if (!local || remote.updatedAt > local.updatedAt) {
      map.set(k, remote);
    }
  }
  return Array.from(map.values());
}

export async function createBackupPayload(): Promise<ValidatedBackupPayload> {
  const [
    blueprints,
    blueprintTasks,
    adHocTasks,
    dailyTaskLogs,
    dailyNotes,
    roadmapTracks,
    milestones,
    focusSessions,
    settings,
  ] = await Promise.all([
    db.blueprints.toArray(),
    db.blueprintTasks.toArray(),
    db.adHocTasks.toArray(),
    db.dailyTaskLogs.toArray(),
    db.dailyNotes.toArray(),
    db.roadmapTracks.toArray(),
    db.milestones.toArray(),
    db.focusSessions.toArray(),
    db.settings.toArray(),
  ]);

  return {
    app: 'wateera',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    data: {
      blueprints,
      blueprintTasks,
      adHocTasks,
      dailyTaskLogs,
      dailyNotes,
      roadmapTracks,
      milestones,
      focusSessions,
      settings: settings as unknown as ValidatedBackupPayload['data']['settings'],
    },
  };
}

export function parseAndValidateBackup(rawText: string): ValidatedBackupPayload {
  const parsed = safeJsonParse(rawText);
  return backupPayloadSchema.parse(parsed);
}

export async function createEncryptedBackupJson(password: string): Promise<string> {
  const payload = await createBackupPayload();
  const envelope = await encryptBackup(JSON.stringify(payload), password);
  return JSON.stringify(envelope, null, 2);
}

export async function parseEncryptedBackupJson(rawText: string, password: string): Promise<ValidatedBackupPayload> {
  const parsed = safeJsonParse(rawText) as EncryptedBackupEnvelope;
  const plaintext = await decryptBackup(parsed, password);
  return parseAndValidateBackup(plaintext);
}

const SYNC_CODE_PREFIX = 'WATEERA1:';

export function encodeSyncCode(payload: ValidatedBackupPayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return `${SYNC_CODE_PREFIX}${btoa(binary)}`;
}

export function decodeSyncCode(code: string): ValidatedBackupPayload {
  const trimmed = code.trim();
  if (!trimmed.startsWith(SYNC_CODE_PREFIX)) {
    return parseAndValidateBackup(trimmed);
  }
  const binary = atob(trimmed.slice(SYNC_CODE_PREFIX.length));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return parseAndValidateBackup(new TextDecoder().decode(bytes));
}

export async function applyBackupPayload(
  payload: ValidatedBackupPayload,
  mode: 'merge' | 'replace'
): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.blueprints,
      db.blueprintTasks,
      db.adHocTasks,
      db.dailyTaskLogs,
      db.dailyNotes,
      db.roadmapTracks,
      db.milestones,
      db.focusSessions,
    ],
    async () => {
      if (mode === 'replace') {
        await Promise.all([
          db.blueprints.clear(),
          db.blueprintTasks.clear(),
          db.adHocTasks.clear(),
          db.dailyTaskLogs.clear(),
          db.dailyNotes.clear(),
          db.roadmapTracks.clear(),
          db.milestones.clear(),
          db.focusSessions.clear(),
        ]);
        await db.blueprints.bulkPut(payload.data.blueprints);
        await db.blueprintTasks.bulkPut(payload.data.blueprintTasks);
        await db.adHocTasks.bulkPut(payload.data.adHocTasks);
        await db.dailyTaskLogs.bulkPut(payload.data.dailyTaskLogs);
        await db.dailyNotes.bulkPut(payload.data.dailyNotes);
        await db.roadmapTracks.bulkPut(payload.data.roadmapTracks);
        await db.milestones.bulkPut(payload.data.milestones);
        await db.focusSessions.bulkPut(payload.data.focusSessions);
        return;
      }

      const [bps, bts, ads, logs, notes, tracks, ms, fs] = await Promise.all([
        db.blueprints.toArray(),
        db.blueprintTasks.toArray(),
        db.adHocTasks.toArray(),
        db.dailyTaskLogs.toArray(),
        db.dailyNotes.toArray(),
        db.roadmapTracks.toArray(),
        db.milestones.toArray(),
        db.focusSessions.toArray(),
      ]);

      await db.blueprints.bulkPut(mergeByLww(bps, payload.data.blueprints, (x) => x.id));
      await db.blueprintTasks.bulkPut(mergeByLww(bts, payload.data.blueprintTasks, (x) => x.id));
      await db.adHocTasks.bulkPut(mergeByLww(ads, payload.data.adHocTasks, (x) => x.id));
      await db.dailyTaskLogs.bulkPut(mergeByLww(logs, payload.data.dailyTaskLogs, (x) => x.id));
      await db.dailyNotes.bulkPut(mergeByLww(notes, payload.data.dailyNotes, (x) => x.dateKey));
      await db.roadmapTracks.bulkPut(mergeByLww(tracks, payload.data.roadmapTracks, (x) => x.id));
      await db.milestones.bulkPut(mergeByLww(ms, payload.data.milestones, (x) => x.id));
      await db.focusSessions.bulkPut(mergeByLww(fs, payload.data.focusSessions, (x) => x.id));
    }
  );
}

export async function resetAllDatabaseData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.blueprints,
      db.blueprintTasks,
      db.adHocTasks,
      db.dailyTaskLogs,
      db.dailyNotes,
      db.roadmapTracks,
      db.milestones,
      db.focusSessions,
      db.settings,
    ],
    async () => {
      await Promise.all([
        db.blueprints.clear(),
        db.blueprintTasks.clear(),
        db.adHocTasks.clear(),
        db.dailyTaskLogs.clear(),
        db.dailyNotes.clear(),
        db.roadmapTracks.clear(),
        db.milestones.clear(),
        db.focusSessions.clear(),
        db.settings.clear(),
      ]);
    }
  );
}
