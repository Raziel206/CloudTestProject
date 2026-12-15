import { AlertTriangle, CheckCircle2, Terminal } from 'lucide-react';
import { missingFirebaseKeys } from '../config/env';

export function SetupBanner() {
  return (
    <div className="mx-auto max-w-[1120px]">
      <section className="mx-auto max-w-[680px] rounded-[20px] border border-[#dadce0] bg-white p-8 shadow-sm">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#fef7e0] text-[#b06000]">
            <AlertTriangle size={22} />
          </span>
          <div>
            <span className="mb-1 inline-block text-xs font-bold uppercase tracking-wider text-[#1a73e8]">
              Environment Setup Required
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Connect your Firebase project in .env
            </h1>
          </div>
        </div>

        <p className="mt-2.5 text-[0.94rem] text-[#5f6368]">
          Your project is scaffolded and ready. Add your Firebase Web App credentials and
          organizer Google emails to <code className="font-mono">.env</code> in the project root,
          then restart or rebuild.
        </p>

        <div className="my-5 rounded-[14px] border border-[#e8eaed] bg-[#f8f9fa] p-4">
          <p className="mb-2 text-sm font-semibold">Missing required keys in .env:</p>
          <ul className="grid list-disc gap-1 pl-5 text-sm text-[#d93025]">
            {missingFirebaseKeys.map((key) => (
              <li key={key}>
                <code className="font-mono">{key}</code>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid gap-3.5 text-sm">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#1a73e8]" />
            <div>
              <strong>1. Enable Firebase services (Free Spark plan)</strong>
              <p className="mt-0.5 text-[#5f6368]">
                In Firebase Console, enable <strong>Authentication → Google</strong> and{' '}
                <strong>Cloud Firestore</strong>.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[#1a73e8]" />
            <div>
              <strong>2. Fill in .env</strong>
              <p className="mt-0.5 text-[#5f6368]">
                Paste your Web App config values and comma-separated{' '}
                <code className="font-mono">VITE_ORGANIZER_EMAILS</code> into{' '}
                <code className="font-mono">.env</code>.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Terminal size={18} className="mt-0.5 shrink-0 text-[#1a73e8]" />
            <div>
              <strong>3. Sync rules &amp; deploy</strong>
              <p className="mt-0.5 text-[#5f6368]">
                Run <code className="font-mono">npx firebase login</code> then{' '}
                <code className="font-mono">npm run deploy</code> to publish Firestore rules and
                Firebase Hosting together.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
