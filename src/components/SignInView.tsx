import { CalendarDays, CheckCircle2, MapPin, QrCode, ShieldCheck, Sparkles } from 'lucide-react';
import { eventInfo } from '../config/env';
import { GoogleLogoMark } from './GoogleIcons';

interface Props {
  onSignIn: () => void;
  isLoading: boolean;
  errorMessage: string | null;
}

export function SignInView({ onSignIn, isLoading, errorMessage }: Props) {
  return (
    <div className="animate-enter mx-auto flex max-w-[920px] flex-col gap-5">
      <section className="rounded-[20px] border border-[#dadce0] bg-[radial-gradient(circle_at_top_right,#f0f6ff_0%,#ffffff_55%)] px-9 py-10 text-center shadow-sm max-md:px-4 max-md:py-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e8f0fe] px-3.5 py-1 text-xs font-bold text-[#1a73e8]">
          <Sparkles size={15} />
          <span>{eventInfo.clubName} · Official Event Portal</span>
        </div>

        <h1 className="font-display mt-3.5 mb-2.5 text-[clamp(1.75rem,3.6vw,2.45rem)] font-extrabold tracking-tight text-[#202124]">
          {eventInfo.name || eventInfo.clubName}
        </h1>
        <p className="mx-auto max-w-[580px] text-base text-[#5f6368]">
          Sign in with your Google account to register once, receive your scannable Digital
          Event Pass, and track live venue check-in status.
        </p>

        <div className="my-6 flex flex-wrap items-center justify-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8eaed] bg-[#f8f9fa] px-3.5 py-1.5 text-[0.84rem] font-medium">
            <CalendarDays size={16} />
            {eventInfo.date}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e8eaed] bg-[#f8f9fa] px-3.5 py-1.5 text-[0.84rem] font-medium">
            <MapPin size={16} />
            {eventInfo.venue}
          </span>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onSignIn}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2.5 rounded-full border border-[#dadce0] bg-white px-6 py-3 text-[0.96rem] font-semibold text-[#202124] shadow-sm transition hover:border-[#c2d7fa] hover:bg-[#f8faff] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
          >
            <GoogleLogoMark size={20} />
            <span>{isLoading ? 'Signing in with Google...' : 'Continue with Google'}</span>
          </button>
          <p className="text-[0.82rem] text-[#5f6368]">
            Returning attendees and designated organizers will automatically see their pass or
            check-in dashboard.
          </p>
        </div>

        {errorMessage && (
          <div
            className="mt-4 rounded-[14px] border border-[#f6aea9] bg-[#fce8e6] px-4 py-3 text-sm font-medium text-[#a50e0e]"
            role="alert"
          >
            {errorMessage}
          </div>
        )}
      </section>

      <section className="grid grid-cols-3 gap-4 max-[900px]:grid-cols-1" aria-label="How check-in works">
        <article className="rounded-[20px] border border-[#dadce0] bg-white p-5.5 shadow-sm">
          <span className="inline-grid h-10 w-10 place-items-center rounded-xl bg-[#e8f0fe] text-[#1a73e8]">
            <ShieldCheck size={20} />
          </span>
          <h2 className="font-display mt-3.5 mb-1.5 text-base font-bold">
            1. Verified Google Sign-In
          </h2>
          <p className="text-sm text-[#5f6368]">
            Authenticate cleanly with Google. Your email is locked to your registration to
            prevent impersonation.
          </p>
        </article>

        <article className="rounded-[20px] border border-[#dadce0] bg-white p-5.5 shadow-sm">
          <span className="inline-grid h-10 w-10 place-items-center rounded-xl bg-[#fef7e0] text-[#b06000]">
            <CheckCircle2 size={20} />
          </span>
          <h2 className="font-display mt-3.5 mb-1.5 text-base font-bold">
            2. Register Once
          </h2>
          <p className="text-sm text-[#5f6368]">
            Submit your Name, Roll Number, Branch, and Year once. Duplicate accounts and duplicate
            roll numbers are blocked automatically.
          </p>
        </article>

        <article className="rounded-[20px] border border-[#dadce0] bg-white p-5.5 shadow-sm">
          <span className="inline-grid h-10 w-10 place-items-center rounded-xl bg-[#e6f4ea] text-[#1e8e3e]">
            <QrCode size={20} />
          </span>
          <h2 className="font-display mt-3.5 mb-1.5 text-base font-bold">
            3. Live QR Digital Pass
          </h2>
          <p className="text-sm text-[#5f6368]">
            Download your pass PNG or present the QR at the gate. Your entry badge turns green
            live the moment you check in.
          </p>
        </article>
      </section>
    </div>
  );
}
