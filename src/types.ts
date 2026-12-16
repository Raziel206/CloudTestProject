export type RegistrationStatus = 'Registered' | 'Approved' | 'Checked In';

export interface RegistrationRecord {
  uid: string;
  name: string;
  rollNumber: string;
  rollNumberNormalized: string;
  branch: string;
  year: string;
  institution: string;
  email: string;
  passId: string;
  photoURL: string | null;
  status: RegistrationStatus;
  createdAt: Date | null;
  approvedAt: Date | null;
  approvedBy: string | null;
  checkedInAt: Date | null;
  checkedInBy: string | null;
}

export interface RegistrationInput {
  name: string;
  rollNumber: string;
  branch: string;
  year: string;
  institution: string;
}

export interface QrPassPayload {
  v: 1;
  uid: string;
  passId: string;
  roll: string;
}

export interface BranchMetric {
  branch: string;
  total: number;
  checkedIn: number;
}

export interface AttendanceMetrics {
  total: number;
  approved: number;
  checkedIn: number;
  pending: number;
  rate: number;
  byBranch: BranchMetric[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

export type ActiveTab = 'pass' | 'organizer';

export interface RemoteEventConfig {
  registrationOpen: boolean;
  announcementBanner: string;
  maxCapacity: number;
}
