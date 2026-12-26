import { describe, expect, it } from 'vitest';
import { mergeByLww } from '@/sync/localBackup';
import type { SyncMeta } from '@/core/types';

interface Row extends SyncMeta {
  id: string;
  value: string;
}

describe('LWW sync merge with tombstones', () => {
  it('prefers newer updatedAt and respects tombstones', () => {
    const local: Row[] = [
      { id: '1', value: 'old', updatedAt: '2026-12-25T10:00:00Z', deviceId: 'A' },
      { id: '2', value: 'keep', updatedAt: '2026-12-25T12:00:00Z', deviceId: 'A' },
    ];
    const remote: Row[] = [
      { id: '1', value: 'deleted', updatedAt: '2026-12-26T10:00:00Z', deletedAt: '2026-12-26T10:00:00Z', deviceId: 'B' },
      { id: '2', value: 'stale', updatedAt: '2026-12-24T12:00:00Z', deviceId: 'B' },
    ];
    const merged = mergeByLww(local, remote, (r) => r.id);
    expect(merged.find((r) => r.id === '1')?.deletedAt).toBeDefined();
    expect(merged.find((r) => r.id === '2')?.value).toBe('keep');
  });
});
