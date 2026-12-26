/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { parseAndValidateBackup } from './localBackup';
import type { ValidatedBackupPayload } from '@/security/schemas';

const BACKUP_FILE_NAME = 'wateera_sync_v3.json';
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';

async function findBackupId(token: string): Promise<string | null> {
  const params = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name = '${BACKUP_FILE_NAME}' and trashed = false`,
    fields: 'files(id, modifiedTime)',
    pageSize: '1',
  });
  const res = await fetch(`${DRIVE_FILES_URL}?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Drive search failed (${res.status})`);
  const data = (await res.json()) as { files?: Array<{ id: string }> };
  return data.files?.[0]?.id ?? null;
}

export async function pushToGoogleDrive(token: string, payload: ValidatedBackupPayload): Promise<void> {
  const existingId = await findBackupId(token);
  const content = JSON.stringify(payload);
  if (existingId) {
    const res = await fetch(`${DRIVE_UPLOAD_URL}/${existingId}?uploadType=media`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
      body: content,
    });
    if (!res.ok) throw new Error(`Drive update failed (${res.status})`);
    return;
  }

  const boundary = '-------wateera_drive_v3';
  const metadata = { name: BACKUP_FILE_NAME, parents: ['appDataFolder'], mimeType: 'application/json' };
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${content}\r\n--${boundary}--`;
  const res = await fetch(`${DRIVE_UPLOAD_URL}?uploadType=multipart`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  if (!res.ok) throw new Error(`Drive create failed (${res.status})`);
}

export async function pullFromGoogleDrive(token: string): Promise<ValidatedBackupPayload | null> {
  const id = await findBackupId(token);
  if (!id) return null;
  const res = await fetch(`${DRIVE_FILES_URL}/${id}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`Drive download failed (${res.status})`);
  return parseAndValidateBackup(await res.text());
}
