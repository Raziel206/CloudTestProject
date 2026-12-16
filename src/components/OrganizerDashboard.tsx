import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  QrCode,
  RotateCcw,
  Search,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { RegistrationRecord, RegistrationStatus } from '../types';
import {
  buildAttendanceCsv,
  computeMetrics,
  formatDateTime,
  getInitials,
} from '../utils/pass';

const QrScannerModal = lazy(() =>
  import('./QrScannerModal').then((m) => ({ default: m.QrScannerModal }))
);

interface Props {
  organizerEmail: string;
  registrations: RegistrationRecord[];
  maxCapacity?: number;
  isLoading: boolean;
  errorMessage: string | null;
  onApprove: (record: RegistrationRecord) => Promise<void>;
  onUndoApproval: (record: RegistrationRecord) => Promise<void>;
  onCheckIn: (record: RegistrationRecord) => Promise<void>;
  onUndoCheckIn: (record: RegistrationRecord) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

type StatusFilter = 'ALL' | RegistrationStatus;

export function OrganizerDashboard({
  organizerEmail,
  registrations,
  maxCapacity = 0,
  isLoading,
  errorMessage,
  onApprove,
  onUndoApproval,
  onCheckIn,
  onUndoCheckIn,
  onNotify,
}: Props) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [scannerOpen, setScannerOpen] = useState(false);
  const [busyIds, setBusyIds] = useState<Record<string, boolean>>({});
  const searchRef = useRef<HTMLInputElement | null>(null);

  const metrics = useMemo(() => computeMetrics(registrations), [registrations]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registrations.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (branchFilter !== 'ALL' && item.branch !== branchFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.rollNumber.toLowerCase().includes(q) ||
        item.rollNumberNormalized.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.passId.toLowerCase().includes(q) ||
        item.branch.toLowerCase().includes(q) ||
        item.institution.toLowerCase().includes(q)
      );
    });
  }, [registrations, query, statusFilter, branchFilter]);

  const setBusy = (uid: string, busy: boolean) => {
    setBusyIds((prev) => ({ ...prev, [uid]: busy }));
  };

  const handleApprove = async (record: RegistrationRecord) => {
    if (busyIds[record.uid]) return;
    setBusy(record.uid, true);
    try {
      await onApprove(record);
    } finally {
      setBusy(record.uid, false);
    }
  };

  const handleUndo = async (record: RegistrationRecord) => {
    if (busyIds[record.uid]) return;
    setBusy(record.uid, true);
    try {
      await onUndoApproval(record);
    } finally {
      setBusy(record.uid, false);
    }
  };

  const handleCheckIn = async (record: RegistrationRecord) => {
    if (busyIds[record.uid]) return;
    setBusy(record.uid, true);
    try {
      await onCheckIn(record);
    } finally {
      setBusy(record.uid, false);
    }
  };

  const handleUndoCheckIn = async (record: RegistrationRecord) => {
    if (busyIds[record.uid]) return;
    setBusy(record.uid, true);
    try {
      await onUndoCheckIn(record);
    } finally {
      setBusy(record.uid, false);
    }
  };

  const handleExport = () => {
    if (registrations.length === 0) {
      onNotify('info', 'No registrations to export yet.');
      return;
    }
    const csv = buildAttendanceCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify('success', `Exported ${filtered.length} attendee record(s) to CSV.`);
  };

  const clearFilters = () => {
    setQuery('');
    setStatusFilter('ALL');
    setBranchFilter('ALL');
  };

  return (
    <div className="animate-enter mx-auto max-w-[1120px]">
      <section className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="mb-1 inline-block text-xs font-bold uppercase tracking-wider text-[#1a73e8]">
            Organizer Check-In Console · {organizerEmail}
          </span>
          <h1 className="font-display text-[1.65rem] font-bold tracking-tight">
            Live Event Attendance
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1557b0]"
          >
            <QrCode size={18} />
            <span>Scan QR Pass</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-sm font-semibold text-[#202124] transition hover:border-[#bdc1c6] hover:bg-[#f8f9fa]"
          >
            <Download size={17} />
            <span>Export CSV</span>
          </button>
        </div>
      </section>

      {errorMessage && (
        <div
          className="mb-4 rounded-[14px] border border-[#f6aea9] bg-[#fce8e6] px-4 py-3 text-sm font-medium text-[#a50e0e]"
          role="alert"
        >
          {errorMessage}
        </div>
      )}

      <section
        className="mb-4.5 grid grid-cols-4 gap-3.5 max-[900px]:grid-cols-2"
        aria-label="Live attendance counters"
      >
        <article className="rounded-[20px] border border-[#dadce0] bg-white px-5 py-4.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.82rem] font-semibold text-[#5f6368]">Total Registered</span>
            <span className="grid h-8.5 w-8.5 place-items-center rounded-[10px] bg-[#e8f0fe] text-[#1a73e8]">
              <Users size={18} />
            </span>
          </div>
          <p className="font-display mt-2 mb-1 text-[1.95rem] leading-none font-extrabold">
            {metrics.total}
          </p>
          <span className="text-[0.78rem] text-[#5f6368]">
            {maxCapacity > 0
              ? `${metrics.total} / ${maxCapacity} capacity`
              : 'Unique student passes issued'}
          </span>
        </article>

        <article className="rounded-[20px] border border-[#dadce0] bg-white px-5 py-4.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.82rem] font-semibold text-[#5f6368]">Approved</span>
            <span className="grid h-8.5 w-8.5 place-items-center rounded-[10px] bg-[#e8f0fe] text-[#1a73e8]">
              <UserCheck size={18} />
            </span>
          </div>
          <p className="font-display mt-2 mb-1 text-[1.95rem] leading-none font-extrabold text-[#1a73e8]">
            {metrics.approved}
          </p>
          <span className="text-[0.78rem] text-[#5f6368]">
            {metrics.pending} pending approval
          </span>
        </article>

        <article className="rounded-[20px] border border-[#dadce0] bg-white px-5 py-4.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.82rem] font-semibold text-[#5f6368]">Checked In (QR)</span>
            <span className="grid h-8.5 w-8.5 place-items-center rounded-[10px] bg-[#e6f4ea] text-[#1e8e3e]">
              <QrCode size={18} />
            </span>
          </div>
          <p className="font-display mt-2 mb-1 text-[1.95rem] leading-none font-extrabold text-[#1e8e3e]">
            {metrics.checkedIn}
          </p>
          <span className="text-[0.78rem] text-[#5f6368]">Scanned at venue gate</span>
        </article>

        <article className="rounded-[20px] border border-[#dadce0] bg-white px-5 py-4.5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[0.82rem] font-semibold text-[#5f6368]">Check-In Rate</span>
            <span className="grid h-8.5 w-8.5 place-items-center rounded-[10px] bg-[#f3e8fd] text-[#8430ce]">
              <TrendingUp size={18} />
            </span>
          </div>
          <p className="font-display mt-2 mb-1 text-[1.95rem] leading-none font-extrabold">
            {metrics.rate}%
          </p>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-[#f1f3f4]"
            aria-label={`Check-in rate ${metrics.rate}%`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4285f4] to-[#34a853] transition-all duration-300"
              style={{ width: `${metrics.rate}%` }}
            />
          </div>
        </article>
      </section>

      {metrics.byBranch.length > 0 && (
        <section className="mb-3.5 flex items-center gap-2 overflow-x-auto pb-1.5" aria-label="Filter by branch">
          <button
            type="button"
            onClick={() => setBranchFilter('ALL')}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
              branchFilter === 'ALL'
                ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]'
                : 'border-[#dadce0] bg-white text-[#5f6368] hover:border-[#bdc1c6] hover:text-[#202124]'
            }`}
          >
            All Branches ({metrics.total})
          </button>
          {metrics.byBranch.map((item) => (
            <button
              key={item.branch}
              type="button"
              onClick={() =>
                setBranchFilter((prev) => (prev === item.branch ? 'ALL' : item.branch))
              }
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                branchFilter === item.branch
                  ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]'
                  : 'border-[#dadce0] bg-white text-[#5f6368] hover:border-[#bdc1c6] hover:text-[#202124]'
              }`}
            >
              <span>{item.branch}</span>
              <span className="font-mono text-[0.74rem] opacity-85">
                {item.checkedIn}/{item.total}
              </span>
            </button>
          ))}
        </section>
      )}

      <section className="overflow-hidden rounded-[20px] border border-[#dadce0] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3.5 border-b border-[#e8eaed] px-5 py-4">
          <div className="flex min-w-[240px] flex-1 items-center gap-2 rounded-full border border-[#dadce0] bg-[#f8f9fa] px-3 py-1.5 focus-within:border-[#1a73e8] focus-within:bg-white focus-within:ring-3 focus-within:ring-[#1a73e8]/15">
            <Search size={18} className="shrink-0 text-[#5f6368]" />
            <input
              ref={searchRef}
              type="text"
              placeholder='Search by name, roll number, Pass ID, or email (press "/" to focus)...'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-transparent py-1 text-sm text-[#202124] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="grid h-7 w-7 place-items-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4]"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
            {(
              [
                ['ALL', `All (${metrics.total})`],
                ['Registered', `Pending (${metrics.pending})`],
                ['Approved', `Approved (${metrics.approved - metrics.checkedIn})`],
                ['Checked In', `Checked In (${metrics.checkedIn})`],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatusFilter(value)}
                className={`rounded-full border px-3.5 py-1.5 text-[0.82rem] font-semibold transition ${
                  statusFilter === value
                    ? 'border-[#202124] bg-[#202124] text-white'
                    : 'border-[#dadce0] bg-white text-[#5f6368] hover:text-[#202124]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="animate-fade flex flex-col items-center gap-2.5 px-5 py-14 text-center">
            <div className="h-7 w-7 animate-spin rounded-full border-[2.5px] border-[#e8eaed] border-t-[#1a73e8]" />
            <p className="text-sm font-medium text-[#5f6368]">Loading live attendee roster...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-5 py-14 text-center">
            <Users size={34} className="text-[#80868b]" />
            <h3 className="font-display mt-1.5 text-lg font-bold">
              {registrations.length === 0
                ? 'No registrations yet'
                : 'No attendees match your filters'}
            </h3>
            <p className="mb-2 max-w-[420px] text-sm text-[#5f6368]">
              {registrations.length === 0
                ? 'Students will appear here in real time as soon as they submit the registration form.'
                : 'Try searching a different name, roll number, or clear active filters.'}
            </p>
            {registrations.length > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-full border border-[#dadce0] bg-white px-3.5 py-1.5 text-xs font-semibold hover:bg-[#f8f9fa]"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-[0.89rem]">
                <thead>
                  <tr className="border-b border-[#e8eaed] bg-[#f8f9fa] text-left text-[0.74rem] font-bold uppercase tracking-wider text-[#5f6368]">
                    <th className="py-3 pr-4.5 pl-6">Attendee</th>
                    <th className="py-3 pr-4.5 pl-6">Roll Number</th>
                    <th className="py-3 pr-4.5 pl-6">Branch &amp; Year</th>
                    <th className="py-3 pr-4.5 pl-6">Pass ID</th>
                    <th className="py-3 pr-4.5 pl-6">Status</th>
                    <th className="py-3 pr-4.5 pl-6">Approval</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((person) => {
                    const checkedIn = person.status === 'Checked In';
                    const busy = Boolean(busyIds[person.uid]);

                    return (
                      <tr
                        key={person.uid}
                        className={`border-b border-[#e8eaed] transition-colors ${
                          checkedIn ? 'bg-[#fbfefb]' : ''
                        } hover:bg-[#fafbff]`}
                      >
                        <td className="px-4.5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            {person.photoURL ? (
                              <img
                                src={person.photoURL}
                                alt={person.name}
                                className="h-9 w-9 shrink-0 rounded-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-xs font-bold text-[#1a73e8]">
                                {getInitials(person.name)}
                              </span>
                            )}
                            <div>
                              <div className="font-semibold text-[#202124]">{person.name}</div>
                              <div className="text-[0.78rem] text-[#5f6368]">{person.email}</div>
                              {person.institution && (
                                <div className="text-[0.74rem] text-[#5f6368]">
                                  {person.institution}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4.5 py-3.5">
                          <span className="font-mono inline-block rounded-md bg-[#f1f3f4] px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap">
                            {person.rollNumber}
                          </span>
                        </td>
                        <td className="px-4.5 py-3.5">
                          <div className="font-medium">{person.branch}</div>
                          <div className="text-[0.78rem] text-[#5f6368]">{person.year}</div>
                        </td>
                        <td className="px-4.5 py-3.5">
                          <span className="font-mono inline-block rounded-md bg-[#f1f3f4] px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap">
                            {person.passId}
                          </span>
                        </td>
                        <td className="px-4.5 py-3.5">
                          <span
                            title={
                              checkedIn && person.checkedInAt
                                ? `Checked in ${formatDateTime(person.checkedInAt)}`
                                : undefined
                            }
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                              checkedIn
                                ? 'bg-[#e6f4ea] text-[#137333]'
                                : person.status === 'Approved'
                                  ? 'bg-[#e8f0fe] text-[#1967d2]'
                                  : 'bg-[#fef7e0] text-[#b06000]'
                            }`}
                          >
                            {checkedIn || person.status === 'Approved' ? (
                              <CheckCircle2 size={14} />
                            ) : (
                              <Clock size={14} />
                            )}
                            <span>{person.status}</span>
                          </span>
                        </td>
                        <td className="px-4.5 py-3.5">
                          {person.status === 'Registered' ? (
                            <button
                              type="button"
                              onClick={() => handleApprove(person)}
                              disabled={busy}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-3.5 py-1.5 text-[0.82rem] font-semibold whitespace-nowrap text-white hover:bg-[#1557b0] disabled:opacity-60"
                            >
                              <CheckCircle2 size={15} />
                              <span>{busy ? 'Approving...' : 'Approve'}</span>
                            </button>
                          ) : person.status === 'Checked In' ? (
                            <button
                              type="button"
                              onClick={() => handleUndoCheckIn(person)}
                              disabled={busy}
                              title="Revert check-in back to Approved"
                              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.82rem] font-semibold whitespace-nowrap text-[#5f6368] hover:bg-[#f1f3f4] hover:text-[#202124] disabled:opacity-60"
                            >
                              <RotateCcw size={14} />
                              <span>{busy ? 'Updating...' : 'Undo Check-In'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleUndo(person)}
                              disabled={busy}
                              title="Revert approval back to Registered"
                              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.82rem] font-semibold whitespace-nowrap text-[#5f6368] hover:bg-[#f1f3f4] hover:text-[#202124] disabled:opacity-60"
                            >
                              <RotateCcw size={14} />
                              <span>{busy ? 'Updating...' : 'Undo'}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="grid gap-3 p-3 md:hidden">
              {filtered.map((person) => {
                const checkedIn = person.status === 'Checked In';
                const busy = Boolean(busyIds[person.uid]);

                return (
                  <article
                    key={person.uid}
                    className="grid gap-3 rounded-[14px] border border-[#e8eaed] bg-white p-4"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div>
                        <strong className="font-semibold text-[#202124]">{person.name}</strong>
                        <p className="text-[0.78rem] text-[#5f6368]">{person.email}</p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                          checkedIn
                            ? 'bg-[#e6f4ea] text-[#137333]'
                            : 'bg-[#e8f0fe] text-[#1967d2]'
                        }`}
                      >
                        {person.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-[0.82rem] text-[#5f6368]">
                      <span className="font-mono rounded-md bg-[#f1f3f4] px-2.5 py-0.5 text-xs font-semibold text-[#202124]">
                        {person.rollNumber}
                      </span>
                      <span className="font-mono rounded-md bg-[#f1f3f4] px-2.5 py-0.5 text-xs font-semibold text-[#202124]">
                        {person.passId}
                      </span>
                      <span>
                        {person.branch} · {person.year}
                      </span>
                    </div>

                    <div>
                      {person.status === 'Registered' ? (
                        <button
                          type="button"
                          onClick={() => handleApprove(person)}
                          disabled={busy}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1a73e8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1557b0] disabled:opacity-60"
                        >
                          <CheckCircle2 size={16} />
                          <span>{busy ? 'Approving...' : 'Approve'}</span>
                        </button>
                      ) : person.status === 'Checked In' ? (
                        <button
                          type="button"
                          onClick={() => handleUndoCheckIn(person)}
                          disabled={busy}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[0.82rem] font-semibold text-[#5f6368] hover:bg-[#f1f3f4]"
                        >
                          <RotateCcw size={14} />
                          <span>{busy ? 'Reverting...' : 'Undo Check-In'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUndo(person)}
                          disabled={busy}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[0.82rem] font-semibold text-[#5f6368] hover:bg-[#f1f3f4]"
                        >
                          <RotateCcw size={14} />
                          <span>{busy ? 'Reverting...' : 'Undo Approval'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </section>

      {scannerOpen && (
        <Suspense fallback={null}>
          <QrScannerModal
            isOpen={scannerOpen}
            registrations={registrations}
            onClose={() => setScannerOpen(false)}
            onCheckIn={handleCheckIn}
          />
        </Suspense>
      )}
    </div>
  );
}
