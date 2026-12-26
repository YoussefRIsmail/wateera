/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024; // 10 MB

/**
 * Recursively strips prototype-pollution keys (__proto__, constructor, prototype).
 */
export function stripDangerousKeys<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      out[key] = stripDangerousKeys(value);
    }
    return out as T;
  }
  return input;
}

export function safeJsonParse(raw: string): unknown {
  if (raw.length > MAX_BACKUP_BYTES) {
    throw new Error('File exceeds maximum allowed size (10 MB)');
  }
  return stripDangerousKeys(JSON.parse(raw));
}

export function isSafeReleaseUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === 'https:' &&
      (u.hostname === 'github.com' || u.hostname === 'raw.githubusercontent.com') &&
      u.pathname.startsWith('/YoussefRIsmail/')
    );
  } catch {
    return false;
  }
}
