/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
export function parseSemver(raw: string): [number, number, number] {
  const clean = raw.trim().replace(/^v/i, '').split('-')[0];
  const parts = clean.split('.').map((n) => Number.parseInt(n, 10) || 0);
  return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
}

export function compareSemver(a: string, b: string): -1 | 0 | 1 {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  for (let i = 0; i < 3; i++) {
    if (pa[i] > pb[i]) return 1;
    if (pa[i] < pb[i]) return -1;
  }
  return 0;
}

export function isUpdateAvailable(latest: string, current: string): boolean {
  return compareSemver(latest, current) === 1;
}

export function isBelowMinimum(current: string, minSupported: string): boolean {
  return compareSemver(current, minSupported) === -1;
}
