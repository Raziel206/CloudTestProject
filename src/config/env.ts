export interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId: string;
}

export interface EventInfo {
  name: string;
  clubName: string;
  date: string;
  venue: string;
  passPrefix: string;
}

const rawEnv = import.meta.env;

export const firebaseConfig: FirebaseEnvConfig = {
  apiKey: (rawEnv.VITE_FIREBASE_API_KEY ?? '').trim(),
  authDomain: (rawEnv.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim(),
  projectId: (rawEnv.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
  storageBucket: (rawEnv.VITE_FIREBASE_STORAGE_BUCKET ?? '').trim(),
  messagingSenderId: (rawEnv.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim(),
  appId: (rawEnv.VITE_FIREBASE_APP_ID ?? '').trim(),
  measurementId: (rawEnv.VITE_FIREBASE_MEASUREMENT_ID ?? '').trim(),
};

const REQUIRED_FIREBASE_KEYS: Array<{ envKey: string; prop: keyof FirebaseEnvConfig }> = [
  { envKey: 'VITE_FIREBASE_API_KEY', prop: 'apiKey' },
  { envKey: 'VITE_FIREBASE_AUTH_DOMAIN', prop: 'authDomain' },
  { envKey: 'VITE_FIREBASE_PROJECT_ID', prop: 'projectId' },
  { envKey: 'VITE_FIREBASE_APP_ID', prop: 'appId' },
];

export const missingFirebaseKeys: string[] = REQUIRED_FIREBASE_KEYS.filter(
  ({ prop }) => !firebaseConfig[prop]
).map(({ envKey }) => envKey);

export const isFirebaseConfigured = missingFirebaseKeys.length === 0;

export function parseOrganizerEmails(raw: string | undefined): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split(',')
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean)
    )
  );
}

export const organizerEmails: string[] = parseOrganizerEmails(rawEnv.VITE_ORGANIZER_EMAILS);

export function isOrganizerEmail(
  email: string | null | undefined,
  allowlist: string[] = organizerEmails
): boolean {
  if (!email) return false;
  return allowlist.includes(email.trim().toLowerCase());
}

export const eventInfo: EventInfo = {
  name: (rawEnv.VITE_EVENT_NAME ?? '').trim(),
  clubName: (rawEnv.VITE_CLUB_NAME ?? '').trim() || 'GDG on Campus MSIT',
  date: (rawEnv.VITE_EVENT_DATE ?? '').trim() || 'December 19, 2026 · 10:00 AM IST',
  venue: (rawEnv.VITE_EVENT_VENUE ?? '').trim() || 'Main Auditorium, Campus Tech Block',
  passPrefix: ((rawEnv.VITE_PASS_PREFIX ?? '').trim() || 'GDGC')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'GDGC',
};

