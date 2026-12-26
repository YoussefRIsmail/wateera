/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 * Reproducible Android native overlay applied after `npx cap add android` / `cap sync android`.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const manifestPath = path.join(root, 'android/app/src/main/AndroidManifest.xml');
const resDir = path.join(root, 'android/app/src/main/res');
const variablesPath = path.join(root, 'android/variables.gradle');
const appGradlePath = path.join(root, 'android/app/build.gradle');
const proguardPath = path.join(root, 'android/app/proguard-rules.pro');
const mainActivityPath = path.join(
  root,
  'android/app/src/main/java/app/wateera/mobile/MainActivity.java'
);

if (!fs.existsSync(manifestPath)) {
  console.error('android/app/src/main/AndroidManifest.xml not found. Run cap add android first.');
  process.exit(1);
}

// 1. AndroidManifest.xml hardening, adjustResize, configChanges, permissions & deep link
let manifest = fs.readFileSync(manifestPath, 'utf8');

if (!manifest.includes('android:allowBackup="false"')) {
  manifest = manifest.replace(
    'android:allowBackup="true"',
    'android:allowBackup="false" android:fullBackupContent="false" android:usesCleartextTraffic="false" android:networkSecurityConfig="@xml/network_security_config" android:dataExtractionRules="@xml/data_extraction_rules"'
  );
}

const fullConfigChanges =
  'fontScale|screenLayout|density|uiMode|orientation|screenSize|smallestScreenSize|keyboardHidden|keyboard|locale|layoutDirection';

if (/android:configChanges="[^"]*"/.test(manifest)) {
  manifest = manifest.replace(
    /android:configChanges="[^"]*"/,
    `android:configChanges="${fullConfigChanges}"`
  );
}

if (!manifest.includes('android:windowSoftInputMode=')) {
  manifest = manifest.replace(
    '<activity',
    '<activity\n            android:windowSoftInputMode="adjustResize"\n            android:resizeableActivity="true"'
  );
} else {
  manifest = manifest.replace(
    /android:windowSoftInputMode="[^"]*"/,
    'android:windowSoftInputMode="adjustResize"'
  );
  if (!manifest.includes('android:resizeableActivity=')) {
    manifest = manifest.replace('<activity', '<activity\n            android:resizeableActivity="true"');
  }
}

const perms = [
  'POST_NOTIFICATIONS',
  'SCHEDULE_EXACT_ALARM',
  'RECEIVE_BOOT_COMPLETED',
  'VIBRATE',
  'WAKE_LOCK',
];
for (const p of perms) {
  if (!manifest.includes(`android.permission.${p}`)) {
    manifest = manifest.replace(
      '</manifest>',
      `    <uses-permission android:name="android.permission.${p}" />\n</manifest>`
    );
  }
}

if (!manifest.includes('android:scheme="app.wateera.mobile"')) {
  const deepLink = [
    '            <intent-filter>',
    '                <action android:name="android.intent.action.VIEW" />',
    '                <category android:name="android.intent.category.DEFAULT" />',
    '                <category android:name="android.intent.category.BROWSABLE" />',
    '                <data android:scheme="app.wateera.mobile" android:host="auth" />',
    '            </intent-filter>',
  ].join('\n');
  manifest = manifest.replace('</activity>', `${deepLink}\n        </activity>`);
}

fs.writeFileSync(manifestPath, manifest, 'utf8');

// 2. Network security config & data extraction rules
fs.mkdirSync(path.join(resDir, 'xml'), { recursive: true });
fs.writeFileSync(
  path.join(resDir, 'xml/network_security_config.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<network-security-config><base-config cleartextTrafficPermitted="false" /></network-security-config>\n',
  'utf8'
);
fs.writeFileSync(
  path.join(resDir, 'xml/data_extraction_rules.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<data-extraction-rules><cloud-backup><exclude domain="root" path="." /></cloud-backup><device-transfer><exclude domain="root" path="." /></device-transfer></data-extraction-rules>\n',
  'utf8'
);

// 3. Arabic app name
fs.mkdirSync(path.join(resDir, 'values-ar'), { recursive: true });
fs.writeFileSync(
  path.join(resDir, 'values-ar/strings.xml'),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources><string name="app_name">وَتيرة</string><string name="title_activity_main">وَتيرة</string><string name="package_name">app.wateera.mobile</string><string name="custom_url_scheme">app.wateera.mobile</string></resources>\n',
  'utf8'
);

// 4. Legacy pre-12 window background (#0E1111 — eliminates white flash)
const valuesStylesPath = path.join(resDir, 'values/styles.xml');
if (fs.existsSync(valuesStylesPath)) {
  let styles = fs.readFileSync(valuesStylesPath, 'utf8');
  if (!styles.includes('android:windowBackground')) {
    styles = styles.replace(
      /(<style[^>]*name="AppTheme\.NoActionBar"[^>]*>)/,
      '$1\n        <item name="android:windowBackground">#0E1111</item>'
    );
  }
  fs.writeFileSync(valuesStylesPath, styles, 'utf8');
}

// 5. Android 12+ Splash Screen theme (values-v31/styles.xml)
fs.mkdirSync(path.join(resDir, 'values-v31'), { recursive: true });
fs.writeFileSync(
  path.join(resDir, 'values-v31/styles.xml'),
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:windowBackground">#0E1111</item>
        <item name="windowSplashScreenBackground">#0E1111</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>
    </style>
</resources>
`,
  'utf8'
);

// 6. MainActivity edge-to-edge & gentle textZoom clamp (0.90f..1.15f)
if (fs.existsSync(mainActivityPath)) {
  const mainActivity = `package app.wateera.mobile;

import android.os.Bundle;
import android.webkit.WebSettings;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        applySafeTextZoom();
    }

    @Override
    public void onResume() {
        super.onResume();
        applySafeTextZoom();
    }

    private void applySafeTextZoom() {
        if (getBridge() == null || getBridge().getWebView() == null) return;
        float scale = getResources().getConfiguration().fontScale;
        float clamped = Math.max(0.90f, Math.min(1.15f, scale));
        WebSettings settings = getBridge().getWebView().getSettings();
        settings.setTextZoom(Math.round(clamped * 100));
    }
}
`;
  fs.writeFileSync(mainActivityPath, mainActivity, 'utf8');
}

// 7. minSdkVersion 24
if (fs.existsSync(variablesPath)) {
  const vars = fs.readFileSync(variablesPath, 'utf8').replace(
    /minSdkVersion\s*=\s*\d+/,
    'minSdkVersion = 24'
  );
  fs.writeFileSync(variablesPath, vars, 'utf8');
}

// 8. Release R8 minification & shrinkResources + Capacitor ProGuard keep rules
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, 'utf8');
  gradle = gradle.replace(
    /buildTypes\s*\{\s*release\s*\{([\s\S]*?)minifyEnabled\s+false/,
    (match) => match.replace('minifyEnabled false', 'minifyEnabled true\n            shrinkResources true')
  );
  if (!gradle.includes('shrinkResources true')) {
    gradle = gradle.replace('minifyEnabled true', 'minifyEnabled true\n            shrinkResources true');
  }
  fs.writeFileSync(appGradlePath, gradle, 'utf8');
}

if (fs.existsSync(proguardPath)) {
  const existing = fs.readFileSync(proguardPath, 'utf8');
  const marker = '# Wateera Capacitor keep rules';
  if (!existing.includes(marker)) {
    const rules = `
${marker}
-keep class com.getcapacitor.** { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
}
-keep class com.capacitorjs.** { *; }
-dontwarn com.getcapacitor.**
`;
    fs.writeFileSync(proguardPath, existing + rules, 'utf8');
  }
}

console.log('Successfully applied Wateera v1.2.0 Android native hardening overlay.');
