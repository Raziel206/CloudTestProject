import type {
  AttendanceMetrics,
  QrPassPayload,
  RegistrationInput,
  RegistrationRecord,
} from '../types';

const PASS_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeRollNumber(roll: string): string {
  return roll
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9_-]/g, '');
}

export function validateRegistrationInput(
  input: RegistrationInput
): Partial<Record<keyof RegistrationInput, string>> {
  const errors: Partial<Record<keyof RegistrationInput, string>> = {};
  const name = input.name.trim();
  const rawRoll = input.rollNumber.trim();
  const normalizedRoll = normalizeRollNumber(rawRoll);

  if (name.length < 2 || name.length > 100) {
    errors.name = 'Enter your full name (2 to 100 characters).';
  }
  if (rawRoll.length < 2 || rawRoll.length > 32) {
    errors.rollNumber = 'Roll number must be 2 to 32 characters.';
  } else if (normalizedRoll.length < 2) {
    errors.rollNumber = 'Roll number must include at least 2 letters or digits.';
  }
  if (input.branch.trim().length < 2 || input.branch.trim().length > 80) {
    errors.branch = 'Select or enter your branch/department.';
  }
  if (input.year.trim().length < 1 || input.year.trim().length > 30) {
    errors.year = 'Select your academic year or program.';
  }
  if (input.institution.trim().length < 2 || input.institution.trim().length > 100) {
    errors.institution = 'Enter your institution or organization (2 to 100 characters).';
  }

  return errors;
}

export function generatePassId(prefix: string): string {
  const cleanPrefix =
    prefix
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 6) || 'GDGC';

  const bytes = new Uint8Array(6);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += PASS_CHARS[bytes[i] % PASS_CHARS.length];
  }
  return `${cleanPrefix}-${code}`;
}

export function encodeQrPayload(
  record: Pick<RegistrationRecord, 'uid' | 'passId' | 'rollNumberNormalized'>
): string {
  const payload: QrPassPayload = {
    v: 1,
    uid: record.uid,
    passId: record.passId,
    roll: record.rollNumberNormalized,
  };
  return JSON.stringify(payload);
}

export function decodeQrPayload(rawText: string) {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Partial<QrPassPayload>;
      if (parsed && (parsed.uid || parsed.passId || parsed.roll)) {
        return {
          uid: typeof parsed.uid === 'string' ? parsed.uid.trim() : undefined,
          passId: typeof parsed.passId === 'string' ? parsed.passId.trim().toUpperCase() : undefined,
          roll: typeof parsed.roll === 'string' ? normalizeRollNumber(parsed.roll) : undefined,
          raw: trimmed,
        };
      }
    } catch {
      return {
        passId: trimmed.toUpperCase(),
        roll: normalizeRollNumber(trimmed),
        raw: trimmed,
      };
    }
  }

  const upper = trimmed.toUpperCase();
  return {
    passId: upper,
    roll: normalizeRollNumber(upper),
    raw: trimmed,
  };
}

export function findAttendeeFromScan(
  registrations: RegistrationRecord[],
  rawScan: string
): RegistrationRecord | null {
  const query = decodeQrPayload(rawScan);
  if (!query) return null;

  if (query.uid) {
    const match = registrations.find((r) => r.uid === query.uid);
    if (match) return match;
  }
  if (query.passId) {
    const match = registrations.find((r) => r.passId.toUpperCase() === query.passId);
    if (match) return match;
  }
  if (query.roll) {
    const match = registrations.find((r) => r.rollNumberNormalized === query.roll);
    if (match) return match;
  }

  return null;
}

export function computeMetrics(registrations: RegistrationRecord[]): AttendanceMetrics {
  let approved = 0;
  let checkedIn = 0;
  const counts = new Map<string, { total: number; checkedIn: number }>();

  for (const reg of registrations) {
    const isCheckedIn = reg.status === 'Checked In';
    const isApproved = reg.status === 'Approved' || isCheckedIn;
    if (isApproved) approved += 1;
    if (isCheckedIn) checkedIn += 1;

    const branch = reg.branch.trim() || 'Other';
    const entry = counts.get(branch) ?? { total: 0, checkedIn: 0 };
    entry.total += 1;
    if (isCheckedIn) entry.checkedIn += 1;
    counts.set(branch, entry);
  }

  const total = registrations.length;
  const byBranch = [...counts.entries()]
    .map(([branch, stats]) => ({ branch, ...stats }))
    .sort((a, b) => b.total - a.total || a.branch.localeCompare(b.branch));

  return {
    total,
    approved,
    checkedIn,
    pending: total - approved,
    rate: total === 0 ? 0 : Math.round((checkedIn / total) * 100),
    byBranch,
  };
}

function escapeCsv(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function buildAttendanceCsv(registrations: RegistrationRecord[]): string {
  const header = [
    'Pass ID',
    'Name',
    'Roll Number',
    'Branch',
    'Year',
    'Institution',
    'Email',
    'Status',
    'Registered At',
    'Checked In At',
    'Checked In By',
  ].join(',');

  const lines = registrations.map((r) =>
    [
      r.passId,
      r.name,
      r.rollNumber,
      r.branch,
      r.year,
      r.institution,
      r.email,
      r.status,
      r.createdAt ? r.createdAt.toISOString() : '',
      r.checkedInAt ? r.checkedInAt.toISOString() : '',
      r.checkedInBy ?? '',
    ]
      .map((cell) => escapeCsv(String(cell)))
      .join(',')
  );

  return [header, ...lines].join('\r\n');
}

export function formatDateTime(date: Date | null): string {
  if (!date) return 'Just now';
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
