import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig, isFirebaseConfigured } from '../config/env';

const app = isFirebaseConfigured
  ? getApps()[0] ?? initializeApp(firebaseConfig)
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

const provider = app ? new GoogleAuthProvider() : null;
provider?.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle() {
  if (!auth || !provider) {
    throw new Error('Firebase is not configured yet. Fill in .env first.');
  }
  try {
    return await signInWithPopup(auth, provider);
  } catch (err: unknown) {
    if ((err as { code?: string })?.code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, provider);
      return;
    }
    throw err;
  }
}

export async function signOutUser() {
  if (auth) await signOut(auth);
}
