import { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { CalendarDays, Lock, MapPin, Send, ShieldAlert } from 'lucide-react';
import { eventInfo } from '../config/env';
import type { RegistrationInput } from '../types';
import { normalizeRollNumber, validateRegistrationInput } from '../utils/pass';

const BRANCH_OPTIONS = [
  'Computer Science & Engineering (CSE)',
  'Information Technology (IT)',
  'AI & Machine Learning (AIML)',
  'Data Science (DS)',
  'Electronics & Communication (ECE)',
  'Electrical Engineering (EEE)',
  'Mechanical Engineering (ME)',
  'Civil Engineering (CE)',
  'Biotechnology / Life Sciences',
  'BBA / MBA / Management',
  'Other',
];

const YEAR_OPTIONS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Research'];

interface Props {
  user: User;
  onSubmit: (input: RegistrationInput) => Promise<void>;
}

const inputBase =
  'w-full rounded-lg border border-[#dadce0] bg-white px-3.5 py-2.5 text-[0.94rem] text-[#202124] transition focus:border-[#1a73e8] focus:ring-3 focus:ring-[#1a73e8]/15 focus:outline-none';

export function RegistrationForm({ user, onSubmit }: Props) {
  const [name, setName] = useState(user.displayName ?? '');
  const [rollNumber, setRollNumber] = useState('');
  const [branchChoice, setBranchChoice] = useState(BRANCH_OPTIONS[0]);
  const [otherBranch, setOtherBranch] = useState('');
  const [year, setYear] = useState(YEAR_OPTIONS[0]);
  const [institution, setInstitution] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof RegistrationInput, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const branch = branchChoice === 'Other' ? otherBranch : branchChoice;
  const rollKey = normalizeRollNumber(rollNumber);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const payload: RegistrationInput = { name, rollNumber, branch, year, institution };
    const nextErrors = validateRegistrationInput(payload);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      await onSubmit(payload);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'ALREADY_REGISTERED') {
        setSubmitError('You are already registered. Loading your Digital Event Pass...');
      } else if (msg.toLowerCase().includes('permission')) {
        setSubmitError(
          'Registration was rejected by Firestore Security Rules. Make sure rules are deployed and your Google email is verified.'
        );
      } else {
        setSubmitError(msg || 'Could not complete registration. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-enter mx-auto max-w-[640px]">
      <section className="rounded-[20px] border border-[#dadce0] bg-white p-8 shadow-sm max-md:px-4 max-md:py-6">
        <div className="mb-5">
          <span className="inline-flex items-center rounded-full bg-[#e8f0fe] px-3.5 py-1 text-xs font-bold text-[#1a73e8]">
            One-Time Student Registration
          </span>
          <h1 className="font-display mt-2 text-2xl font-bold tracking-tight">
            {eventInfo.name || eventInfo.clubName}
          </h1>
          <div className="mt-2 flex flex-wrap gap-3.5 text-[0.84rem] text-[#5f6368]">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={15} /> {eventInfo.date}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} /> {eventInfo.venue}
            </span>
          </div>
        </div>

        <div className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-[#fde293] bg-[#fef7e0] px-3.5 py-3 text-[0.86rem] text-[#7a4100]">
          <ShieldAlert size={18} className="mt-0.5 shrink-0" />
          <span>
            You can submit this form <strong>only once</strong>. Verify your Roll Number before
            generating your Digital Event Pass.
          </span>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4.5" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-email" className="text-[0.86rem] font-semibold">
              Google Account Email
            </label>
            <div className="relative">
              <input
                id="reg-email"
                type="email"
                value={user.email ?? ''}
                readOnly
                disabled
                className="w-full rounded-lg border border-[#dadce0] bg-[#f8f9fa] py-2.5 pr-24 pl-3.5 text-[0.94rem] text-[#5f6368]"
              />
              <span className="absolute top-1/2 right-2.5 inline-flex -translate-y-1/2 items-center gap-1 rounded-full bg-[#e6f4ea] px-2.5 py-0.5 text-[0.74rem] font-semibold text-[#1e8e3e]">
                <Lock size={13} /> Verified
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-name" className="text-[0.86rem] font-semibold">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              className={`${inputBase} ${errors.name ? 'border-[#d93025]' : ''}`}
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
            />
            {errors.name && (
              <span className="text-xs font-medium text-[#d93025]">{errors.name}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-roll" className="text-[0.86rem] font-semibold">
              Roll Number / University ID
            </label>
            <input
              id="reg-roll"
              type="text"
              className={`${inputBase} font-mono uppercase ${
                errors.rollNumber ? 'border-[#d93025]' : ''
              }`}
              placeholder="e.g. 23CS10045"
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              maxLength={32}
              required
            />
            {rollKey && (
              <span className="text-xs text-[#5f6368]">
                Normalized Pass Key: <code className="font-mono">{rollKey}</code>
              </span>
            )}
            {errors.rollNumber && (
              <span className="text-xs font-medium text-[#d93025]">{errors.rollNumber}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-branch" className="text-[0.86rem] font-semibold">
              Branch / Department
            </label>
            <select
              id="reg-branch"
              className={`${inputBase} ${errors.branch ? 'border-[#d93025]' : ''}`}
              value={branchChoice}
              onChange={(e) => setBranchChoice(e.target.value)}
            >
              {BRANCH_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {branchChoice === 'Other' && (
              <input
                type="text"
                className={`${inputBase} mt-2 ${errors.branch ? 'border-[#d93025]' : ''}`}
                placeholder="Enter your branch or department"
                value={otherBranch}
                onChange={(e) => setOtherBranch(e.target.value)}
                maxLength={80}
                aria-label="Custom branch name"
              />
            )}
            {errors.branch && (
              <span className="text-xs font-medium text-[#d93025]">{errors.branch}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[0.86rem] font-semibold">Year / Program</span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Academic year">
              {YEAR_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={year === option}
                  onClick={() => setYear(option)}
                  className={`rounded-full border px-3.5 py-1.5 text-[0.84rem] font-semibold transition ${
                    year === option
                      ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]'
                      : 'border-[#dadce0] bg-white text-[#5f6368] hover:border-[#bdc1c6] hover:text-[#202124]'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
            {errors.year && (
              <span className="text-xs font-medium text-[#d93025]">{errors.year}</span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-institution" className="text-[0.86rem] font-semibold">
              Institution / Organization
            </label>
            <input
              id="reg-institution"
              type="text"
              className={`${inputBase} ${errors.institution ? 'border-[#d93025]' : ''}`}
              placeholder="e.g. Meghnad Saha Institute of Technology (MSIT)"
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              maxLength={100}
              required
            />
            {errors.institution && (
              <span className="text-xs font-medium text-[#d93025]">{errors.institution}</span>
            )}
          </div>

          {submitError && (
            <div
              className="rounded-[14px] border border-[#f6aea9] bg-[#fce8e6] px-4 py-3 text-sm font-medium text-[#a50e0e]"
              role="alert"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1a73e8] px-6 py-3 text-[0.96rem] font-semibold text-white shadow-sm transition hover:bg-[#1557b0] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={18} />
            <span>{submitting ? 'Generating Digital Pass...' : 'Submit & Get Digital Pass'}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
