import { describe, expect, it } from 'vitest';
import { isOrganizerEmail, parseOrganizerEmails } from '../config/env';
import type { RegistrationRecord } from '../types';
import {
  buildAttendanceCsv,
  computeMetrics,
  decodeQrPayload,
  encodeQrPayload,
  findAttendeeFromScan,
  generatePassId,
  normalizeRollNumber,
  validateRegistrationInput,
} from './pass';

function makeRecord(overrides: Partial<RegistrationRecord> = {}): RegistrationRecord {
  return {
    uid: 'uid-1',
    name: 'Aarav Sharma',
    rollNumber: '23CS10045',
    rollNumberNormalized: '23CS10045',
    branch: 'Computer Science & Engineering (CSE)',
    year: '2nd Year',
    institution: 'MSIT',
    email: 'aarav@campus.edu',
    passId: 'GDGC-AB12CD',
    photoURL: null,
    status: 'Registered',
    createdAt: new Date('2026-12-16T10:00:00Z'),
    approvedAt: null,
    approvedBy: null,
    checkedInAt: null,
    checkedInBy: null,
    ...overrides,
  };
}

describe('normalizeRollNumber & validation', () => {
  it('normalizes spaces and casing into safe Firestore IDs', () => {
    expect(normalizeRollNumber(' 23cs 10045 ')).toBe('23CS-10045');
    expect(normalizeRollNumber('b22/cs/091')).toBe('B22CS091');
  });

  it('validates registration fields cleanly', () => {
    const invalid = validateRegistrationInput({
      name: 'A',
      rollNumber: '!',
      branch: '',
      year: '',
      institution: '',
    });
    expect(invalid.name).toBeDefined();
    expect(invalid.rollNumber).toBeDefined();
    expect(invalid.branch).toBeDefined();
    expect(invalid.year).toBeDefined();
    expect(invalid.institution).toBeDefined();

    const valid = validateRegistrationInput({
      name: 'Diya Patel',
      rollNumber: '24ECE019',
      branch: 'ECE',
      year: '1st Year',
      institution: 'MSIT',
    });
    expect(valid).toEqual({});
  });
});

describe('Pass ID & QR payload resolution', () => {
  it('generates prefixed Pass IDs without ambiguous characters', () => {
    const id = generatePassId('gdgc');
    expect(id).toMatch(/^GDGC-[A-HJ-NP-Z2-9]{6}$/);
  });

  it('encodes and decodes QR payloads and resolves attendees', () => {
    const records = [
      makeRecord(),
      makeRecord({
        uid: 'uid-2',
        name: 'Meera Nair',
        rollNumber: '23IT009',
        rollNumberNormalized: '23IT009',
        passId: 'GDGC-ZX98QP',
      }),
    ];

    const qr = encodeQrPayload(records[1]);
    expect(decodeQrPayload(qr)?.passId).toBe('GDGC-ZX98QP');
    expect(findAttendeeFromScan(records, qr)?.uid).toBe('uid-2');
    expect(findAttendeeFromScan(records, 'gdgc-ab12cd')?.uid).toBe('uid-1');
    expect(findAttendeeFromScan(records, '23it009')?.uid).toBe('uid-2');
    expect(findAttendeeFromScan(records, 'UNKNOWN')).toBeNull();
  });
});

describe('Organizer metrics, CSV export & allowlist', () => {
  it('computes live attendance counts and branch breakdowns', () => {
    const metrics = computeMetrics([
      makeRecord({ uid: '1', branch: 'CSE', status: 'Checked In' }),
      makeRecord({ uid: '2', branch: 'CSE', status: 'Registered' }),
      makeRecord({ uid: '3', branch: 'ECE', status: 'Checked In' }),
    ]);

    expect(metrics.total).toBe(3);
    expect(metrics.checkedIn).toBe(2);
    expect(metrics.pending).toBe(1);
    expect(metrics.rate).toBe(67);
    expect(metrics.byBranch).toEqual([
      { branch: 'CSE', total: 2, checkedIn: 1 },
      { branch: 'ECE', total: 1, checkedIn: 1 },
    ]);
  });

  it('escapes commas and spreadsheet formulas in CSV exports', () => {
    const csv = buildAttendanceCsv([
      makeRecord({ name: '=SUM(A1)', branch: 'CSE, AI' }),
    ]);
    expect(csv).toContain("'=SUM(A1)");
    expect(csv).toContain('"CSE, AI"');
  });

  it('parses organizer emails case-insensitively', () => {
    const list = parseOrganizerEmails(' Lead@Gmail.com , colead@campus.edu, lead@gmail.com ');
    expect(list).toEqual(['lead@gmail.com', 'colead@campus.edu']);
    expect(isOrganizerEmail('LEAD@gmail.com', list)).toBe(true);
    expect(isOrganizerEmail('student@gmail.com', list)).toBe(false);
  });
});

