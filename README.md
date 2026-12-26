<p align="center">
  <img src="public/icons/icon-512.png" alt="Wateera — وَتيرة" width="96" height="96" />
</p>

<h1 align="center">وَتيرة — Wateera</h1>

**نظّم إيقاع أسبوعك، لا قوائمك فقط.**  
*Architect your weekly cadence, not endless lists.*

[![Web CI](https://img.shields.io/badge/CI-GitHub%20Actions-0F4C5C?style=flat-square)](.github/workflows/ci-web.yml)
[![Version](https://img.shields.io/badge/Release-v1.0.0-2A8C9E?style=flat-square)](#)
[![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-B91C1C?style=flat-square)](LICENSE)

> **تنبيه ملكية فكرية هام (© 2026 Eng. Youssef Reda — جميع الحقوق محفوظة):**  
> هذا المستودع عام مؤقتًا لأغراض البناء والاستضافة عبر GitHub Actions فقط. **يُمنع منعًا باتًا** نسخ أو تعديل أو إعادة توزيع أو استخدام هذا التطبيق أو أي جزء من الكود المصدري أو الهوية البصرية **دون إذن خطي مسبق** من **Eng. Youssef Reda**.

---

## المميزات الرئيسية (الإصدار الواحد `v1.0.0`)
- **6 سمات كاملة ومتناسقة:** `حجر معماري`، `ليل أوبسيديان`، `رمال دافئة`، `ندى الزيتون`، `ياقوت ليلي`، `قهوة وذهب` — مع تباين WCAG AA ودعم وضع النظام التلقائي.
- **عمل أوفلاين 100%:** خطوط ذاتية الاستضافة (`@fontsource/ibm-plex-sans-arabic`, `@fontsource/ibm-plex-sans`, `@fontsource/jetbrains-mono`) بدون أي اعتماد على CDN.
- **محرك إيقاع قوي:** نوافذ الطاقة (`صباح`، `منتصف اليوم`، `مساء`)، أنماط أسبوعية قابلة للتبديل، كاشف تعارض الوقت، إعادة الترتيب، و**تراجع 5 ثوانٍ (`Undo Toast`)**.
- **مؤقّت تركيز Wall-Clock:** يعتمد على `endAt` ليبقى دقيقًا حتى عند قفل الشاشة أو إغلاق التطبيق، مع `Wake Lock` وحفظ الجلسات (`FocusSession`).
- **الأمان والمزامنة:** تحقق **Zod** صارم، حماية ضد تلوث الـ prototype، نسخ احتياطي مشفّر اختياريًا **AES-GCM-256 (PBKDF2 310,000)**، مزامنة **Google Drive (`appDataFolder`)**، دمج LWW مع tombstones، ونظام تحديثات عبر `version.json`.

## الملكية والتواصل
- **المطوّر:** Eng. Youssef Reda
- **الهاتف / واتساب:** [`01019584594`](tel:+201019584594) · [WhatsApp](https://wa.me/201019584594)
- **البريد:** [`yousefzaky25@outlook.com`](mailto:yousefzaky25@outlook.com)
