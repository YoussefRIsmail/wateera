/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
export function formatGregorianDate(date: Date, lang: 'ar' | 'en'): string {
  try {
    return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatHijriDate(
  date: Date,
  lang: 'ar' | 'en',
  offsetDays: -2 | -1 | 0 | 1 | 2 = 0
): string | null {
  try {
    const adjusted = new Date(date.getTime());
    if (offsetDays !== 0) {
      adjusted.setDate(adjusted.getDate() + offsetDays);
    }
    const supported =
      typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('calendar') : null;
    if (supported && !supported.includes('islamic-umalqura') && !supported.includes('islamic')) {
      return null;
    }
    const cal = !supported || supported.includes('islamic-umalqura') ? 'islamic-umalqura' : 'islamic';
    const locale = lang === 'ar' ? `ar-SA-u-ca-${cal}` : `en-u-ca-${cal}`;
    return new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(adjusted);
  } catch {
    return null;
  }
}
