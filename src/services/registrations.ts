import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { RegistrationInput, RegistrationRecord, RegistrationStatus } from '../types';
import { generatePassId, normalizeRollNumber } from '../utils/pass';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function parseStatus(value: unknown): RegistrationStatus {
  if (value === 'Checked In') return 'Checked In';
  if (value === 'Approved') return 'Approved';
  return 'Registered';
}

function fromDoc(id: string, data: DocumentData): RegistrationRecord {
  return {
    uid: String(data.uid ?? id),
    name: String(data.name ?? ''),
    rollNumber: String(data.rollNumber ?? ''),
    rollNumberNormalized: String(data.rollNumberNormalized ?? ''),
    branch: String(data.branch ?? ''),
    year: String(data.year ?? ''),
    email: String(data.email ?? ''),
    passId: String(data.passId ?? ''),
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
    status: parseStatus(data.status),
    createdAt: toDate(data.createdAt),
    approvedAt: toDate(data.approvedAt),
    approvedBy: typeof data.approvedBy === 'string' ? data.approvedBy : null,
    checkedInAt: toDate(data.checkedInAt),
    checkedInBy: typeof data.checkedInBy === 'string' ? data.checkedInBy : null,
  };
}

export function subscribeToMyRegistration(
  uid: string,
  onData: (record: RegistrationRecord | null) => void,
  onError: (err: Error) => void
) {
  if (!db) {
    onError(new Error('Firestore is not initialized.'));
    return () => {};
  }

  return onSnapshot(
    doc(db, 'registrations', uid),
    (snap) => onData(snap.exists() ? fromDoc(snap.id, snap.data()) : null),
    onError
  );
}

export function subscribeToAllRegistrations(
  onData: (records: RegistrationRecord[]) => void,
  onError: (err: Error) => void
) {
  if (!db) {
    onError(new Error('Firestore is not initialized.'));
    return () => {};
  }

  const q = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => onData(snap.docs.map((d) => fromDoc(d.id, d.data()))),
    onError
  );
}

export async function registerStudent(
  user: User,
  input: RegistrationInput,
  passPrefix: string
): Promise<RegistrationRecord> {
  if (!db) throw new Error('Firestore is not initialized.');
  if (!user.email) throw new Error('Google account email is required.');

  const rollNorm = normalizeRollNumber(input.rollNumber);
  const rollDisplay = input.rollNumber.trim().toUpperCase();
  const name = input.name.trim();
  const branch = input.branch.trim();
  const year = input.year.trim();
  const passId = generatePassId(passPrefix);

  const regRef = doc(db, 'registrations', user.uid);
  const rollRef = doc(db, 'rollIndex', rollNorm);

  await runTransaction(db, async (tx) => {
    if ((await tx.get(regRef)).exists()) throw new Error('ALREADY_REGISTERED');
    if ((await tx.get(rollRef)).exists()) throw new Error('DUPLICATE_ROLL_NUMBER');

    const now = serverTimestamp();
    tx.set(regRef, {
      uid: user.uid,
      name,
      rollNumber: rollDisplay,
      rollNumberNormalized: rollNorm,
      branch,
      year,
      email: user.email!.toLowerCase(),
      passId,
      photoURL: user.photoURL ?? null,
      status: 'Registered',
      createdAt: now,
    });
    tx.set(rollRef, { uid: user.uid, createdAt: now });
  });

  return {
    uid: user.uid,
    name,
    rollNumber: rollDisplay,
    rollNumberNormalized: rollNorm,
    branch,
    year,
    email: user.email.toLowerCase(),
    passId,
    photoURL: user.photoURL ?? null,
    status: 'Registered',
    createdAt: new Date(),
    approvedAt: null,
    approvedBy: null,
    checkedInAt: null,
    checkedInBy: null,
  };
}

export async function approveAttendee(uid: string, organizerEmail: string) {
  if (!db) throw new Error('Firestore is not initialized.');
  await updateDoc(doc(db, 'registrations', uid), {
    status: 'Approved',
    approvedAt: serverTimestamp(),
    approvedBy: organizerEmail.trim().toLowerCase(),
  });
}

export async function undoAttendeeApproval(uid: string) {
  if (!db) throw new Error('Firestore is not initialized.');
  await updateDoc(doc(db, 'registrations', uid), {
    status: 'Registered',
    approvedAt: null,
    approvedBy: null,
    checkedInAt: null,
    checkedInBy: null,
  });
}

export async function markAttendeeCheckedIn(uid: string, organizerEmail: string) {
  if (!db) throw new Error('Firestore is not initialized.');
  await updateDoc(doc(db, 'registrations', uid), {
    status: 'Checked In',
    checkedInAt: serverTimestamp(),
    checkedInBy: organizerEmail.trim().toLowerCase(),
  });
}

export async function undoAttendeeCheckIn(uid: string) {
  if (!db) throw new Error('Firestore is not initialized.');
  await updateDoc(doc(db, 'registrations', uid), {
    status: 'Approved',
    checkedInAt: null,
    checkedInBy: null,
  });
}
