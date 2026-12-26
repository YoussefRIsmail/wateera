import { describe, expect, it } from 'vitest';
import { isSafeReleaseUrl, stripDangerousKeys } from '@/security/sanitize';
import { versionManifestSchema } from '@/security/schemas';
import { decryptBackup, encryptBackup } from '@/security/crypto';

describe('security layer', () => {
  it('strips prototype-pollution keys recursively', () => {
    const raw = JSON.parse('{"ok":1,"__proto__":{"polluted":true},"nested":{"constructor":"bad"}}');
    const clean = stripDangerousKeys(raw) as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean.nested as object, 'constructor')).toBe(false);
  });

  it('rejects untrusted APK release URLs', () => {
    expect(isSafeReleaseUrl('https://github.com/YoussefRIsmail/wateera/releases/download/v1.0.0/app.apk')).toBe(true);
    expect(isSafeReleaseUrl('https://evil.example.com/app.apk')).toBe(false);
    expect(
      versionManifestSchema.safeParse({
        latestVersion: '1.0.1',
        apkUrl: 'https://evil.example.com/app.apk',
        sha256: 'a'.repeat(64),
      }).success
    ).toBe(false);
  });

  it('round-trips AES-GCM-256 encrypted backup', async () => {
    const secret = JSON.stringify({ hello: 'وَتيرة' });
    const env = await encryptBackup(secret, 'StrongPass!123');
    const dec = await decryptBackup(env, 'StrongPass!123');
    expect(dec).toBe(secret);
  });
});
