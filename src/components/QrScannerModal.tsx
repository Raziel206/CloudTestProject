import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import jsQR from 'jsqr';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  RefreshCw,
  ScanLine,
  Search,
  X,
} from 'lucide-react';
import type { RegistrationRecord } from '../types';
import { findAttendeeFromScan, formatDateTime } from '../utils/pass';

interface Props {
  isOpen: boolean;
  registrations: RegistrationRecord[];
  onClose: () => void;
  onCheckIn: (record: RegistrationRecord) => Promise<void>;
}

interface ScanState {
  raw: string;
  attendee: RegistrationRecord | null;
  justCheckedIn: boolean;
  alreadyCheckedIn: boolean;
}

export function QrScannerModal({ isOpen, registrations, onClose, onCheckIn }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastScanRef = useRef({ code: '', at: 0 });
  const listRef = useRef(registrations);
  listRef.current = registrations;

  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [autoCheckIn, setAutoCheckIn] = useState(true);
  const [lookup, setLookup] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ScanState | null>(null);
  const [updating, setUpdating] = useState(false);

  const autoRef = useRef(autoCheckIn);
  autoRef.current = autoCheckIn;

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraReady(false);
  }, []);

  const processScan = useCallback(
    async (rawCode: string) => {
      const matched = findAttendeeFromScan(listRef.current, rawCode);
      if (!matched) {
        setScanResult({
          raw: rawCode,
          attendee: null,
          justCheckedIn: false,
          alreadyCheckedIn: false,
        });
        return;
      }

      if (matched.status === 'Checked In') {
        setScanResult({
          raw: rawCode,
          attendee: matched,
          justCheckedIn: false,
          alreadyCheckedIn: true,
        });
        return;
      }

      if (autoRef.current) {
        setUpdating(true);
        try {
          await onCheckIn(matched);
          setScanResult({
            raw: rawCode,
            attendee: { ...matched, status: 'Checked In', checkedInAt: new Date() },
            justCheckedIn: true,
            alreadyCheckedIn: false,
          });
        } finally {
          setUpdating(false);
        }
      } else {
        setScanResult({
          raw: rawCode,
          attendee: matched,
          justCheckedIn: false,
          alreadyCheckedIn: false,
        });
      }
    },
    [onCheckIn]
  );

  useEffect(() => {
    if (!scanResult?.attendee) return;
    const latest = registrations.find((r) => r.uid === scanResult.attendee?.uid);
    if (latest && latest !== scanResult.attendee) {
      setScanResult((prev) => (prev ? { ...prev, attendee: latest } : prev));
    }
  }, [registrations, scanResult?.attendee]);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setScanResult(null);
      setLookup('');
      setCameraError(null);
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastTick = 0;

    async function startCamera() {
      setCameraError(null);
      setCameraReady(false);
      stopCamera();

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Camera access is unavailable in this browser. Use manual Pass ID / Roll lookup below.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setCameraReady(true);
        }
      } catch (err) {
        if (cancelled) return;
        setCameraError(
          err instanceof Error && err.name === 'NotAllowedError'
            ? 'Camera permission denied. Allow camera access or use manual Pass ID / Roll lookup below.'
            : 'Could not start camera. Make sure no other app is using it, or use manual lookup below.'
        );
      }
    }

    function tick(now: number) {
      if (cancelled) return;
      rafId = requestAnimationFrame(tick);

      if (now - lastTick < 180) return;
      lastTick = now;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < video.HAVE_ENOUGH_DATA) return;
      if (!video.videoWidth || !video.videoHeight) return;

      const scale = Math.min(1, 520 / video.videoWidth);
      const w = Math.floor(video.videoWidth * scale);
      const h = Math.floor(video.videoHeight * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, w, h);
      const frame = ctx.getImageData(0, 0, w, h);
      const qr = jsQR(frame.data, w, h, { inversionAttempts: 'dontInvert' });

      if (qr?.data) {
        const ts = Date.now();
        if (lastScanRef.current.code === qr.data && ts - lastScanRef.current.at < 2500) {
          return;
        }
        lastScanRef.current = { code: qr.data, at: ts };
        processScan(qr.data);
      }
    }

    startCamera();
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      stopCamera();
    };
  }, [isOpen, facing, processScan, stopCamera]);

  if (!isOpen) return null;

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (lookup.trim()) processScan(lookup.trim());
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const maxDim = 1200;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.floor(img.width * scale));
        const h = Math.max(1, Math.floor(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          setUploadError('Could not read uploaded image.');
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const frame = ctx.getImageData(0, 0, w, h);
        const qr = jsQR(frame.data, w, h, { inversionAttempts: 'attemptBoth' });
        if (!qr?.data) {
          setUploadError('No QR code detected in the uploaded image.');
          return;
        }
        void processScan(qr.data);
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      setUploadError('Could not load the selected image file.');
    };

    img.src = url;
  };

  const handleConfirm = async () => {
    if (!scanResult?.attendee || scanResult.attendee.status === 'Checked In') return;
    setUpdating(true);
    try {
      await onCheckIn(scanResult.attendee);
      setScanResult({
        ...scanResult,
        attendee: {
          ...scanResult.attendee,
          status: 'Checked In',
          checkedInAt: new Date(),
        },
        justCheckedIn: true,
        alreadyCheckedIn: false,
      });
    } finally {
      setUpdating(false);
    }
  };

  return createPortal(
    <div
      className="animate-fade fixed inset-0 z-50 flex items-start justify-center bg-[#202124]/55 px-4 pt-6 pb-6 backdrop-blur-xs sm:pt-10 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
    >
      <div className="animate-enter flex max-h-[calc(100dvh-3rem)] w-full max-w-[520px] flex-col overflow-hidden rounded-[22px] bg-white shadow-2xl">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#e8eaed] bg-white px-5.5 pt-5 pb-3.5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#e8f0fe] text-[#1a73e8]">
              <ScanLine size={20} />
            </span>
            <div>
              <h2 id="qr-scanner-title" className="font-display text-[1.15rem] font-bold">
                Scan Student QR Pass
              </h2>
              <p className="mt-0.5 text-[0.82rem] text-[#5f6368]">
                Point camera at attendee pass or look up Pass ID
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close scanner"
            className="grid h-8 w-8 place-items-center rounded-full text-[#5f6368] hover:bg-[#f1f3f4] hover:text-[#202124]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-3.5 overflow-y-auto p-5.5 pt-4">
        <div className="flex shrink-0 items-center justify-between gap-2.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[0.86rem] font-semibold">
            <input
              type="checkbox"
              checked={autoCheckIn}
              onChange={(e) => setAutoCheckIn(e.target.checked)}
              className="accent-[#1a73e8]"
            />
            <span>Auto check-in on scan</span>
          </label>

          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-3 py-1.5 text-[0.82rem] font-semibold text-[#202124] hover:bg-[#f8f9fa]"
            >
              <ImagePlus size={14} />
              <span>Upload QR</span>
            </button>
            <button
              type="button"
              onClick={() => setFacing((prev) => (prev === 'environment' ? 'user' : 'environment'))}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.82rem] font-semibold text-[#5f6368] hover:bg-[#f1f3f4] hover:text-[#202124]"
            >
              <RefreshCw size={14} />
              <span>Switch Camera</span>
            </button>
          </div>
        </div>

        <div className="relative h-60 w-full shrink-0 overflow-hidden rounded-2xl bg-[#111317] sm:h-64">
          <video ref={videoRef} playsInline muted className="block h-full w-full object-cover" />
          <canvas ref={canvasRef} className="sr-only" />

          {cameraReady && (
            <div className="pointer-events-none absolute inset-[18%_22%]">
              <span className="absolute top-0 left-0 h-6 w-6 rounded-tl-lg border-t-3 border-l-3 border-white" />
              <span className="absolute top-0 right-0 h-6 w-6 rounded-tr-lg border-t-3 border-r-3 border-white" />
              <span className="absolute bottom-0 left-0 h-6 w-6 rounded-bl-lg border-b-3 border-l-3 border-white" />
              <span className="absolute right-0 bottom-0 h-6 w-6 rounded-br-lg border-r-3 border-b-3 border-white" />
            </div>
          )}

          {!cameraReady && !cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#111317]/85 p-5 text-center text-sm text-[#e8eaed]">
              <Camera size={28} />
              <span>Starting camera...</span>
            </div>
          )}

          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#111317]/85 p-5 text-center text-sm text-[#f6aea9]">
              <AlertTriangle size={26} />
              <span>{cameraError}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleLookup} className="flex shrink-0 gap-2">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#5f6368]"
            />
            <input
              type="text"
              placeholder="Or enter Pass ID / Roll Number (e.g. GDGC-8K4P2M)"
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
              className="w-full rounded-lg border border-[#dadce0] bg-white py-2.5 pr-3.5 pl-9 text-sm text-[#202124] focus:border-[#1a73e8] focus:ring-3 focus:ring-[#1a73e8]/15 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-full border border-[#dadce0] bg-white px-4 py-2 text-sm font-semibold text-[#202124] hover:border-[#bdc1c6] hover:bg-[#f8f9fa]"
          >
            Lookup
          </button>
        </form>

        {uploadError && (
          <div className="shrink-0 rounded-[14px] border border-[#f6aea9] bg-[#fce8e6] px-4 py-3 text-sm font-medium text-[#a50e0e]">
            {uploadError}
          </div>
        )}

        {scanResult && (
          <div className="shrink-0">
            {!scanResult.attendee ? (
              <div className="rounded-[14px] border border-[#f6aea9] bg-[#fce8e6] px-4 py-3 text-sm font-medium text-[#a50e0e]">
                No matching registration found for <code className="font-mono">{scanResult.raw}</code>.
              </div>
            ) : (
              <div
                className={`rounded-[14px] border p-3.5 ${
                  scanResult.alreadyCheckedIn
                    ? 'border-[#fde293] bg-[#fef7e0]'
                    : scanResult.justCheckedIn || scanResult.attendee.status === 'Checked In'
                      ? 'border-[#a8dab5] bg-[#e6f4ea]'
                      : 'border-[#dadce0] bg-[#f8f9fa]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div>
                    <strong>{scanResult.attendee.name}</strong>
                    <div className="mt-0.5 text-[0.82rem] text-[#5f6368]">
                      <span className="font-mono">{scanResult.attendee.rollNumber}</span> ·{' '}
                      {scanResult.attendee.branch} · {scanResult.attendee.passId}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap ${
                      scanResult.attendee.status === 'Checked In'
                        ? 'bg-[#e6f4ea] text-[#137333]'
                        : 'bg-[#e8f0fe] text-[#1967d2]'
                    }`}
                  >
                    {scanResult.attendee.status}
                  </span>
                </div>

                {scanResult.justCheckedIn && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-[0.86rem] font-semibold text-[#1e8e3e]">
                    <CheckCircle2 size={16} /> Checked in successfully! Ready for next scan.
                  </p>
                )}

                {scanResult.alreadyCheckedIn && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-[0.86rem] font-semibold text-[#b06000]">
                    <AlertTriangle size={16} /> Already checked in (
                    {formatDateTime(scanResult.attendee.checkedInAt)}).
                  </p>
                )}

                {!scanResult.alreadyCheckedIn && scanResult.attendee.status === 'Registered' && (
                  <button
                    type="button"
                    onClick={handleConfirm}
                    disabled={updating}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1e8e3e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#137333] disabled:opacity-60"
                  >
                    <CheckCircle2 size={17} />
                    <span>{updating ? 'Checking in...' : 'Confirm Check-In'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        </div>
      </div>
    </div>,
    document.body
  );
}
