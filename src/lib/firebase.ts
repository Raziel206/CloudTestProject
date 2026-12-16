import { getAnalytics, isSupported as isAnalyticsSupported, logEvent, type Analytics } from 'firebase/analytics';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { ReCaptchaEnterpriseProvider, initializeAppCheck } from 'firebase/app-check';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import { getPerformance } from 'firebase/performance';
import {
  fetchAndActivate,
  getBoolean,
  getNumber,
  getRemoteConfig,
  getString,
  type RemoteConfig,
} from 'firebase/remote-config';
import { firebaseConfig, isFirebaseConfigured, recaptchaSiteKey } from '../config/env';
import type { RemoteEventConfig } from '../types';

export const DEFAULT_REMOTE_CONFIG: RemoteEventConfig = {
  registrationOpen: true,
  announcementBanner: '',
  maxCapacity: 0,
};

function initFirestore(firebaseApp: FirebaseApp) {
  try {
    return initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    return getFirestore(firebaseApp);
  }
}

const app = isFirebaseConfigured
  ? getApps()[0] ?? initializeApp(firebaseConfig)
  : null;

export const auth = app ? getAuth(app) : null;
export const db = app ? initFirestore(app) : null;

export const isAppCheckEnabled = Boolean(
  app && typeof window !== 'undefined' && recaptchaSiteKey
);

if (app && typeof window !== 'undefined' && recaptchaSiteKey) {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
  }
}

let analyticsInstance: Analytics | null = null;
if (app && typeof window !== 'undefined' && firebaseConfig.measurementId) {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported && app) {
        analyticsInstance = getAnalytics(app);
      }
    })
    .catch(() => {});
}

if (app && typeof window !== 'undefined') {
  try {
    getPerformance(app);
  } catch {
  }
}

let remoteConfigInstance: RemoteConfig | null = null;
if (app && typeof window !== 'undefined') {
  try {
    remoteConfigInstance = getRemoteConfig(app);
    remoteConfigInstance.settings.minimumFetchIntervalMillis = import.meta.env.DEV
      ? 10_000
      : 60_000;
    remoteConfigInstance.defaultConfig = {
      registration_open: DEFAULT_REMOTE_CONFIG.registrationOpen,
      announcement_banner: DEFAULT_REMOTE_CONFIG.announcementBanner,
      max_capacity: DEFAULT_REMOTE_CONFIG.maxCapacity,
    };
  } catch {
    remoteConfigInstance = null;
  }
}

export async function loadRemoteEventConfig(): Promise<RemoteEventConfig> {
  if (!remoteConfigInstance) return DEFAULT_REMOTE_CONFIG;
  try {
    await fetchAndActivate(remoteConfigInstance);
  } catch {
  }
  return {
    registrationOpen: getBoolean(remoteConfigInstance, 'registration_open'),
    announcementBanner: getString(remoteConfigInstance, 'announcement_banner').trim(),
    maxCapacity: Math.max(0, Math.floor(getNumber(remoteConfigInstance, 'max_capacity'))),
  };
}

export function trackEvent(
  name: string,
  params?: Record<string, string | number | boolean>
) {
  if (!analyticsInstance) return;
  try {
    logEvent(analyticsInstance, name, params);
  } catch {
  }
}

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
