/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { App as CapApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import firebaseConfig from '../../firebase-applet-config.json';
import { isNativePlatform } from './index';

export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const OWNER_ANALYTICS_EMAIL = 'yousefzaky25@gmail.com';
const NATIVE_AUTH_WEB_BRIDGE = 'https://youssefrismail.github.io/wateera/';
const NATIVE_STATE_KEY = 'wateera_native_auth_state';
const NATIVE_CALLBACK_SCHEME = 'app.wateera.mobile://auth/callback';

const app = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);
export const firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export function isOwnerAnalyticsAdmin(user: User | null): boolean {
  return Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL
  );
}

function createNonce(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function parseNativeAuthCallbackUrl(url: string): {
  state: string;
  idToken: string;
  accessToken: string | null;
} | null {
  if (!url.startsWith(NATIVE_CALLBACK_SCHEME)) return null;
  try {
    const qIndex = url.indexOf('?');
    const query = qIndex >= 0 ? url.slice(qIndex + 1) : '';
    const params = new URLSearchParams(query);
    const state = params.get('state') ?? '';
    const idToken = params.get('id_token') ?? '';
    const accessToken = params.get('access_token');
    if (!state || !idToken) return null;
    return { state, idToken, accessToken: accessToken || null };
  } catch {
    return null;
  }
}

export function registerNativeAuthDeepLinkListener(
  onSignedIn: (res: { user: User; driveAccessToken: string | null }) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isNativePlatform()) return () => {};
  let removeFn: (() => void) | null = null;
  let active = true;

  void CapApp.addListener('appUrlOpen', async ({ url }) => {
    const parsed = parseNativeAuthCallbackUrl(url);
    if (!parsed) return;
    try {
      const expected = localStorage.getItem(NATIVE_STATE_KEY) ?? '';
      localStorage.removeItem(NATIVE_STATE_KEY);
      await Browser.close().catch(() => {});
      if (!expected || parsed.state !== expected) {
        throw new Error('Invalid OAuth state');
      }
      const cred = GoogleAuthProvider.credential(parsed.idToken, parsed.accessToken ?? undefined);
      const userCred = await signInWithCredential(firebaseAuth, cred);
      if (active) {
        onSignedIn({ user: userCred.user, driveAccessToken: parsed.accessToken });
      }
    } catch (err) {
      if (onError) onError(err instanceof Error ? err : new Error(String(err)));
    }
  }).then((handle) => {
    removeFn = () => void handle.remove();
  });

  return () => {
    active = false;
    removeFn?.();
  };
}

export function isWebNativeAuthBridgeRequested(): { state: string; includeDrive: boolean } | null {
  if (isNativePlatform() || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  if (params.get('native_auth') !== '1') return null;
  const state = params.get('state') ?? '';
  if (!state) return null;
  return { state, includeDrive: params.get('drive') === '1' };
}

export async function signInWithGoogle(includeDriveScope = false): Promise<{
  user: User | null;
  driveAccessToken: string | null;
  redirected?: boolean;
}> {
  if (isNativePlatform()) {
    // 1. Try true native in-app system account picker first (requires google-services.json + SHA-1)
    try {
      const res = await FirebaseAuthentication.signInWithGoogle({
        scopes: includeDriveScope ? [DRIVE_APPDATA_SCOPE] : [],
      });
      const idToken = res.credential?.idToken;
      const accessToken = res.credential?.accessToken ?? null;
      if (idToken) {
        const cred = GoogleAuthProvider.credential(idToken, accessToken ?? undefined);
        const userCred = await signInWithCredential(firebaseAuth, cred);
        return { user: userCred.user, driveAccessToken: accessToken };
      }
    } catch {
      // Fallback below when google-services.json is not yet bundled in the APK
    }

    // 2. Seamless Chrome Custom Tab redirect -> automatic Deep Link return into app (zero manual copy)
    const state = createNonce();
    localStorage.setItem(NATIVE_STATE_KEY, state);
    const bridgeUrl = `${NATIVE_AUTH_WEB_BRIDGE}?native_auth=1&state=${encodeURIComponent(state)}&drive=${includeDriveScope ? '1' : '0'}`;
    await Browser.open({ url: bridgeUrl, presentationStyle: 'popover' });
    return { user: null, driveAccessToken: null, redirected: true };
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  if (includeDriveScope) provider.addScope(DRIVE_APPDATA_SCOPE);

  try {
    const result = await signInWithPopup(firebaseAuth, provider);
    const cred = GoogleAuthProvider.credentialFromResult(result);
    const bridge = isWebNativeAuthBridgeRequested();
    if (bridge && cred?.idToken) {
      const qs = new URLSearchParams({
        state: bridge.state,
        id_token: cred.idToken,
      });
      if (cred.accessToken) qs.set('access_token', cred.accessToken);
      window.location.href = `${NATIVE_CALLBACK_SCHEME}?${qs.toString()}`;
      return { user: result.user, driveAccessToken: cred.accessToken ?? null, redirected: true };
    }
    return { user: result.user, driveAccessToken: cred?.accessToken ?? null };
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment'
    ) {
      await signInWithRedirect(firebaseAuth, provider);
      return { user: null, driveAccessToken: null, redirected: true };
    }
    throw err;
  }
}

export async function finishRedirectSignIn(): Promise<{
  user: User;
  driveAccessToken: string | null;
} | null> {
  if (isNativePlatform()) return null;
  try {
    const result = await getRedirectResult(firebaseAuth);
    if (!result) return null;
    const cred = GoogleAuthProvider.credentialFromResult(result);
    const bridge = isWebNativeAuthBridgeRequested();
    if (bridge && cred?.idToken) {
      const qs = new URLSearchParams({
        state: bridge.state,
        id_token: cred.idToken,
      });
      if (cred.accessToken) qs.set('access_token', cred.accessToken);
      window.location.href = `${NATIVE_CALLBACK_SCHEME}?${qs.toString()}`;
    }
    return { user: result.user, driveAccessToken: cred?.accessToken ?? null };
  } catch {
    return null;
  }
}

export async function signOutAccount(): Promise<void> {
  if (isNativePlatform()) {
    await FirebaseAuthentication.signOut().catch(() => {});
  }
  await signOut(firebaseAuth);
}
