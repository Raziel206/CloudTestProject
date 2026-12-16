import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  MapPin,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { eventInfo } from '../config/env';
import { trackEvent } from '../lib/firebase';
import type { RegistrationRecord } from '../types';
import { downloadDigitalPassPng } from '../utils/downloadPass';
import { encodeQrPayload, formatDateTime, getInitials } from '../utils/pass';

interface Props {
  record: RegistrationRecord;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

export function DigitalPassCard({ record, onNotify }: Props) {
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const checkedIn = record.status === 'Checked In';
  const approved = record.status === 'Approved';
  const qrPayload = encodeQrPayload(record);

  useEffect(() => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    QRCode.toCanvas(
      canvas,
      qrPayload,
      {
        width: 196,
        margin: 1,
        color: { dark: '#202124', light: '#FFFFFF' },
        errorCorrectionLevel: 'M',
      },
      (err) => {
        if (err) console.error(err);
      }
    );
  }, [qrPayload]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(record.passId);
      setCopied(true);
      onNotify('info', `Copied Pass ID ${record.passId}`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('error', 'Could not copy Pass ID to clipboard.');
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadDigitalPassPng(record, eventInfo);
      trackEvent('pass_downloaded', { format: 'png' });
      onNotify('success', 'Digital Event Pass downloaded as PNG.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to generate pass PNG.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="animate-enter mx-auto max-w-[640px]">
      <div className="mb-4.5 print:hidden">
        <h1 className="font-display text-[1.65rem] font-bold tracking-tight">
          Your Digital Event Pass
        </h1>
        <p className="mt-1.5 text-[0.94rem] text-[#5f6368]">
          Present this pass at the registration desk. Your entry badge updates live as soon as an
          organizer checks you in.
        </p>
      </div>

      <article
        className={`overflow-hidden rounded-3xl border bg-white shadow-md transition-colors print:border-[#dadce0] print:shadow-none ${
          checkedIn ? 'border-[#a8dab5]' : 'border-[#dadce0]'
        }`}
      >
        <div className="grid h-1 w-full grid-cols-4">
          <span className="bg-[#4285f4]" />
          <span className="bg-[#ea4335]" />
          <span className="bg-[#fbbc04]" />
          <span className="bg-[#34a853]" />
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4 px-7 pt-6 pb-4.5 max-md:px-4.5">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#1a73e8]">
              {eventInfo.clubName}
            </span>
            {eventInfo.name && (
              <h2 className="font-display mt-1 mb-1.5 text-[1.35rem] font-extrabold">
                {eventInfo.name}
              </h2>
            )}
            <div className="flex flex-wrap gap-3 text-xs text-[#5f6368]">
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={14} /> {eventInfo.date}
              </span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={14} /> {eventInfo.venue}
              </span>
            </div>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.86rem] font-bold whitespace-nowrap ${
              checkedIn
                ? 'bg-[#e6f4ea] text-[#137333]'
                : approved
                  ? 'bg-[#e8f0fe] text-[#1967d2]'
                  : 'bg-[#fef7e0] text-[#b06000]'
            }`}
          >
            {checkedIn || approved ? <CheckCircle2 size={18} /> : <Clock size={18} />}
            <span>{record.status}</span>
          </div>
        </div>

        <div className="flex items-center gap-3.5 px-7 pb-5 max-md:px-4.5">
          {record.photoURL ? (
            <img
              src={record.photoURL}
              alt={record.name}
              className="h-[52px] w-[52px] shrink-0 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-[#e8f0fe] text-[1.05rem] font-extrabold text-[#1a73e8]">
              {getInitials(record.name)}
            </span>
          )}
          <div className="min-w-0">
            <h3 className="font-display text-[1.15rem] font-bold">{record.name}</h3>
            <p className="mt-0.5 break-words text-[0.86rem] text-[#5f6368]">{record.email}</p>
            {record.institution && (
              <p className="mt-0.5 break-words text-[0.8rem] font-medium text-[#1a73e8]">
                {record.institution}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 px-7 pb-5.5 max-md:grid-cols-1 max-md:px-4.5">
          <div className="flex flex-col gap-0.5 rounded-[14px] border border-[#e8eaed] bg-[#f8f9fa] px-3.5 py-3">
            <span className="text-[0.7rem] font-bold uppercase tracking-wider text-[#5f6368]">
              Roll Number
            </span>
            <span className="font-mono text-[0.94rem] font-semibold text-[#202124]">
              {record.rollNumber}
            </span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-[14px] border border-[#e8eaed] bg-[#f8f9fa] px-3.5 py-3">
            <span className="text-[0.7rem] font-bold uppercase tracking-wider text-[#5f6368]">
              Pass ID
            </span>
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[0.94rem] font-semibold text-[#202124]">
                {record.passId}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                title="Copy Pass ID"
                aria-label="Copy Pass ID"
                className="grid h-8 w-8 place-items-center rounded-full text-[#5f6368] transition hover:bg-[#f1f3f4] hover:text-[#202124] print:hidden"
              >
                {copied ? <Check size={15} className="text-[#1e8e3e]" /> : <Copy size={15} />}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-0.5 rounded-[14px] border border-[#e8eaed] bg-[#f8f9fa] px-3.5 py-3">
            <span className="text-[0.7rem] font-bold uppercase tracking-wider text-[#5f6368]">
              Branch / Department
            </span>
            <span className="text-[0.94rem] font-semibold text-[#202124]">{record.branch}</span>
          </div>

          <div className="flex flex-col gap-0.5 rounded-[14px] border border-[#e8eaed] bg-[#f8f9fa] px-3.5 py-3">
            <span className="text-[0.7rem] font-bold uppercase tracking-wider text-[#5f6368]">
              Academic Year
            </span>
            <span className="text-[0.94rem] font-semibold text-[#202124]">{record.year}</span>
          </div>
        </div>

        <div className="relative flex h-6 items-center">
          <span className="absolute -left-3 h-[22px] w-[22px] rounded-full border border-[#dadce0] bg-[#f8f9fa]" />
          <span className="mx-[18px] w-full border-t-2 border-dashed border-[#dadce0]" />
          <span className="absolute -right-3 h-[22px] w-[22px] rounded-full border border-[#dadce0] bg-[#f8f9fa]" />
        </div>

        <div className="flex items-center gap-6 px-7 pt-5 pb-7 max-md:flex-col max-md:px-4.5 max-md:text-center">
          <div className="grid shrink-0 place-items-center rounded-2xl border border-[#e8eaed] bg-white p-2.5">
            <canvas ref={qrCanvasRef} aria-label={`QR pass for ${record.passId}`} />
          </div>

          <div className="min-w-0 flex-1">
            <span className="text-[0.74rem] font-bold uppercase tracking-wider text-[#5f6368]">
              Gate Verification Code
            </span>
            <p className="font-mono mt-1 mb-3 text-xl font-bold">{record.passId}</p>
            {checkedIn ? (
              <div className="flex items-start gap-2.5 rounded-[14px] bg-[#e6f4ea] px-3.5 py-3 text-left text-[0.84rem] text-[#0d652d]">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                <div>
                  <strong className="block">Checked In at Venue</strong>
                  <span>Scanned on {formatDateTime(record.checkedInAt)}</span>
                </div>
              </div>
            ) : approved ? (
              <div className="flex items-start gap-2.5 rounded-[14px] bg-[#e8f0fe] px-3.5 py-3 text-left text-[0.84rem] text-[#174ea6]">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                <div>
                  <strong className="block">Registration Approved</strong>
                  <span>
                    Approved {formatDateTime(record.approvedAt)} · Present QR at gate for check-in
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-[14px] bg-[#fef7e0] px-3.5 py-3 text-left text-[0.84rem] text-[#7a4100]">
                <RefreshCw
                  size={16}
                  className="mt-0.5 shrink-0 animate-[spin_3.2s_linear_infinite]"
                />
                <div>
                  <strong className="block">Pending Organizer Approval</strong>
                  <span>
                    Registered {formatDateTime(record.createdAt)} · Live sync active
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </article>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-3 print:hidden">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1a73e8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1557b0] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download size={17} />
          <span>{downloading ? 'Exporting PNG...' : 'Download Pass (PNG)'}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-sm font-semibold text-[#202124] transition hover:border-[#bdc1c6] hover:bg-[#f8f9fa]"
        >
          <Printer size={17} />
          <span>Print / Save PDF</span>
        </button>
      </div>
    </div>
  );
}
