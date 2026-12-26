/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { Capacitor } from '@capacitor/core';

export const isNativePlatform = (): boolean => Capacitor.isNativePlatform();
export const getPlatformName = (): 'android' | 'web' =>
  Capacitor.getPlatform() === 'android' ? 'android' : 'web';

export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';

export const DEVELOPER_INFO = {
  name: 'Eng. Youssef Reda',
  phoneDisplay: '01019584594',
  phoneHref: 'tel:+201019584594',
  whatsappHref: 'https://wa.me/201019584594',
  email: 'yousefzaky25@outlook.com',
  emailHref: 'mailto:yousefzaky25@outlook.com',
  copyrightAr: '© 2026 Eng. Youssef Reda — جميع الحقوق محفوظة.',
  copyrightEn: '© 2026 Eng. Youssef Reda. All rights reserved.',
} as const;
