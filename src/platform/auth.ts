/**
 * Wateera (وتيرة) — Copyright (c) 2026 Eng. Youssef Reda. All rights reserved.
 */
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { isNativePlatform } from './index';

export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const OWNER_ANALYTICS_EMAIL = 'yousefzaky25@gmail.com';

const app = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);
export const firestoreDb = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export function isOwnerAnalyticsAdmin(user: User | null): boolean {
  return Boolean(
    user && user.emailVerified && user.email?.toLowerCase() === OWNER_ANALYTICS_EMAIL
  );
}

export async function signInWithGoogle(includeDriveScope = false): Promise<{
  user: User | null;
  driveAccessToken: string | null;
  redirected?: boolean;
}> {
  if (isNativePlatform()) {
    const err = new Error('auth/native-requires-google-services');
    (err as Error & { code?: string }).code = 'auth/native-requires-google-services';
    throw err;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  if (includeDriveScope) provider.addScope(DRIVE_APPDATA_SCOPE);

  try {
    const result = await signInWithPopup(firebaseAuth, provider);
    const cred = GoogleAuthProvider.credentialFromResult(result);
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
    return { user: result.user, driveAccessToken: cred?.accessToken ?? null };
  } catch {
    return null;
  }
}

export async function signOutAccount(): Promise<void> {
  await signOut(firebaseAuth);
}
