export interface EventInfo {
  name: string;
  clubName: string;
  date: string;
  venue: string;
  passPrefix: string;
}

const env = import.meta.env;

export const firebaseConfig = {
  apiKey: (env.VITE_FIREBASE_API_KEY ?? '').trim(),
  authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim(),
  projectId: (env.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
  storageBucket: (env.VITE_FIREBASE_STORAGE_BUCKET ?? '').trim(),
  messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim(),
  appId: (env.VITE_FIREBASE_APP_ID ?? '').trim(),
  measurementId: (env.VITE_FIREBASE_MEASUREMENT_ID ?? '').trim(),
};

export const recaptchaSiteKey = (env.VITE_RECAPTCHA_SITE_KEY ?? '').trim();

const requiredMap = [
  ['VITE_FIREBASE_API_KEY', firebaseConfig.apiKey],
  ['VITE_FIREBASE_AUTH_DOMAIN', firebaseConfig.authDomain],
  ['VITE_FIREBASE_PROJECT_ID', firebaseConfig.projectId],
  ['VITE_FIREBASE_APP_ID', firebaseConfig.appId],
] as const;

export const missingFirebaseKeys = requiredMap
  .filter(([, val]) => !val)
  .map(([key]) => key);

export const isFirebaseConfigured = missingFirebaseKeys.length === 0;

export function parseOrganizerEmails(raw?: string): string[] {
  if (!raw) return [];
  return [
    ...new Set(
      raw
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
    ),
  ];
}

export const organizerEmails = parseOrganizerEmails(env.VITE_ORGANIZER_EMAILS);

export function isOrganizerEmail(
  email: string | null | undefined,
  allowlist = organizerEmails
): boolean {
  return Boolean(email && allowlist.includes(email.trim().toLowerCase()));
}

export const eventInfo: EventInfo = {
  name: (env.VITE_EVENT_NAME ?? '').trim(),
  clubName: (env.VITE_CLUB_NAME ?? '').trim() || 'GDG on Campus MSIT',
  date: (env.VITE_EVENT_DATE ?? '').trim() || 'December 19, 2026 · 10:00 AM IST',
  venue: (env.VITE_EVENT_VENUE ?? '').trim() || 'Main Auditorium, Campus Tech Block',
  passPrefix:
    (env.VITE_PASS_PREFIX ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6) || 'GDGC',
};
