import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Lock, Megaphone, WifiOff, X } from 'lucide-react';
import { DigitalPassCard } from './components/DigitalPassCard';
import { Header } from './components/Header';
import { RegistrationForm } from './components/RegistrationForm';
import { SetupBanner } from './components/SetupBanner';
import { SignInView } from './components/SignInView';
import { ToastContainer } from './components/ToastContainer';
import { eventInfo, isFirebaseConfigured, isOrganizerEmail } from './config/env';
import {
  DEFAULT_REMOTE_CONFIG,
  auth,
  loadRemoteEventConfig,
  signInWithGoogle,
  signOutUser,
  trackEvent,
} from './lib/firebase';
import {
  approveAttendee,
  markAttendeeCheckedIn,
  registerStudent,
  subscribeToAllRegistrations,
  subscribeToMyRegistration,
  undoAttendeeApproval,
  undoAttendeeCheckIn,
} from './services/registrations';
import type {
  ActiveTab,
  RegistrationInput,
  RegistrationRecord,
  RemoteEventConfig,
  ToastMessage,
} from './types';

const OrganizerDashboard = lazy(() =>
  import('./components/OrganizerDashboard').then((m) => ({
    default: m.OrganizerDashboard,
  }))
);

const AUTH_ERRORS: Record<string, string> = {
  'auth/popup-closed-by-user': 'Sign-in window was closed before completing login.',
  'auth/cancelled-popup-request': 'Another sign-in popup is already open.',
  'auth/unauthorized-domain':
    'This domain is not authorized in Firebase Auth → Settings → Authorized domains.',
  'auth/operation-not-allowed':
    'Google Sign-In is disabled in Firebase Console. Enable it under Authentication → Sign-in method.',
  'auth/network-request-failed': 'Network error during Google Sign-In. Please check your connection.',
};

function getAuthErrorMessage(err: unknown) {
  const code = (err as { code?: string })?.code ?? '';
  return (
    AUTH_ERRORS[code] ??
    (err instanceof Error ? err.message : 'Unable to sign in with Google.')
  );
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [myPass, setMyPass] = useState<RegistrationRecord | null>(null);
  const [passLoading, setPassLoading] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);

  const [attendees, setAttendees] = useState<RegistrationRecord[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterError, setRosterError] = useState<string | null>(null);

  const [tab, setTab] = useState<ActiveTab>('pass');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [remoteConfig, setRemoteConfig] = useState<RemoteEventConfig>(DEFAULT_REMOTE_CONFIG);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const isOrganizer = Boolean(user && isOrganizerEmail(user.email));

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    loadRemoteEventConfig().then((cfg) => {
      setRemoteConfig(cfg);
      if (cfg.announcementBanner) setBannerDismissed(false);
    });
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthLoading(false);
      return;
    }

    return onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      setAuthError(null);
      if (nextUser) {
        setTab(isOrganizerEmail(nextUser.email) ? 'organizer' : 'pass');
      } else {
        setMyPass(null);
        setAttendees([]);
        setTab('pass');
      }
    });
  }, []);

  useEffect(() => {
    if (!user) {
      setMyPass(null);
      setPassLoading(false);
      setPassError(null);
      return;
    }

    setPassLoading(true);
    setPassError(null);
    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        setPassError(
          'Timed out connecting to Cloud Firestore. Make sure Cloud Firestore is created in Firebase Console and check your network connection.'
        );
        setPassLoading(false);
      }
    }, 8000);

    const unsub = subscribeToMyRegistration(
      user.uid,
      (record) => {
        settled = true;
        clearTimeout(timeout);
        setMyPass(record);
        setPassLoading(false);
      },
      (err) => {
        settled = true;
        clearTimeout(timeout);
        setPassError(err.message);
        setPassLoading(false);
      }
    );

    return () => {
      clearTimeout(timeout);
      unsub();
    };
  }, [user]);

  useEffect(() => {
    if (!user || !isOrganizer) {
      setAttendees([]);
      setRosterLoading(false);
      setRosterError(null);
      return;
    }

    setRosterLoading(true);
    setRosterError(null);
    return subscribeToAllRegistrations(
      (records) => {
        setAttendees(records);
        setRosterLoading(false);
      },
      (err) => {
        setRosterError(
          err.message.toLowerCase().includes('permission')
            ? 'Firestore denied organizer list access. Run "npm run sync:config" and deploy firestore.rules with your email in VITE_ORGANIZER_EMAILS.'
            : err.message
        );
        setRosterLoading(false);
      }
    );
  }, [user, isOrganizer]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      trackEvent('login', { method: 'google' });
    } catch (err) {
      setAuthError(getAuthErrorMessage(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    notify('info', 'Signed out.');
  };

  const handleRegister = async (input: RegistrationInput) => {
    if (!user) return;
    await registerStudent(user, input, eventInfo.passPrefix);
    trackEvent('registration_submitted', { branch: input.branch, year: input.year });
    notify('success', 'Registration confirmed! Your Digital Event Pass is ready.');
  };

  const handleApprove = async (record: RegistrationRecord) => {
    if (!user?.email) return;
    try {
      await approveAttendee(record.uid, user.email);
      trackEvent('organizer_approved');
      notify('success', `${record.name} (${record.rollNumber}) approved.`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to approve attendee.'
      );
      throw err;
    }
  };

  const handleUndoApproval = async (record: RegistrationRecord) => {
    try {
      await undoAttendeeApproval(record.uid);
      notify('info', `Reverted ${record.name} back to Registered.`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to revert approval.'
      );
      throw err;
    }
  };

  const handleCheckIn = async (record: RegistrationRecord) => {
    if (!user?.email) return;
    try {
      await markAttendeeCheckedIn(record.uid, user.email);
      trackEvent('qr_checked_in');
      notify('success', `${record.name} (${record.rollNumber}) checked in via QR.`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to check in attendee.'
      );
      throw err;
    }
  };

  const handleUndoCheckIn = async (record: RegistrationRecord) => {
    try {
      await undoAttendeeCheckIn(record.uid);
      notify('info', `Reverted ${record.name} back to Approved.`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to undo check-in.'
      );
      throw err;
    }
  };

  const renderContent = () => {
    if (!isFirebaseConfigured) return <SetupBanner />;

    if (authLoading) {
      return (
        <div className="animate-fade mx-auto flex max-w-[1120px] flex-col items-center justify-center gap-3.5 px-4 py-24">
          <div className="h-7 w-7 animate-spin rounded-full border-[2.5px] border-[#e8eaed] border-t-[#1a73e8]" />
          <p className="text-sm font-medium text-[#5f6368]">Connecting to Firebase...</p>
        </div>
      );
    }

    if (!user) {
      return (
        <SignInView onSignIn={handleSignIn} isLoading={signingIn} errorMessage={authError} />
      );
    }

    if (isOrganizer && tab === 'organizer') {
      return (
        <Suspense
          fallback={
            <div className="animate-fade mx-auto flex max-w-[1120px] flex-col items-center justify-center gap-3.5 px-4 py-24">
              <div className="h-7 w-7 animate-spin rounded-full border-[2.5px] border-[#e8eaed] border-t-[#1a73e8]" />
              <p className="text-sm font-medium text-[#5f6368]">Loading organizer dashboard...</p>
            </div>
          }
        >
          <OrganizerDashboard
            organizerEmail={user.email ?? ''}
            registrations={attendees}
            maxCapacity={remoteConfig.maxCapacity}
            isLoading={rosterLoading}
            errorMessage={rosterError}
            onApprove={handleApprove}
            onUndoApproval={handleUndoApproval}
            onCheckIn={handleCheckIn}
            onUndoCheckIn={handleUndoCheckIn}
            onNotify={notify}
          />
        </Suspense>
      );
    }

    if (passLoading) {
      return (
        <div className="animate-fade mx-auto flex max-w-[1120px] flex-col items-center justify-center gap-3.5 px-4 py-24">
          <div className="h-7 w-7 animate-spin rounded-full border-[2.5px] border-[#e8eaed] border-t-[#1a73e8]" />
          <p className="text-sm font-medium text-[#5f6368]">Checking your event registration...</p>
        </div>
      );
    }

    if (passError) {
      return (
        <div className="mx-auto max-w-[640px]">
          <div className="rounded-[14px] border border-[#f6aea9] bg-[#fce8e6] px-4 py-3 text-sm font-medium text-[#a50e0e]">
            <strong>Unable to load registration:</strong> {passError}
          </div>
        </div>
      );
    }

    if (myPass) {
      return <DigitalPassCard record={myPass} onNotify={notify} />;
    }

    if (!remoteConfig.registrationOpen) {
      return (
        <div className="animate-enter mx-auto max-w-[640px]">
          <section className="rounded-[20px] border border-[#dadce0] bg-white p-8 text-center shadow-sm">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#fef7e0] text-[#b06000]">
              <Lock size={22} />
            </span>
            <h1 className="font-display mt-4 text-2xl font-bold tracking-tight">
              Registrations Are Currently Closed
            </h1>
            <p className="mt-2 text-[0.94rem] text-[#5f6368]">
              New registrations have been paused by the organizers. Returning attendees with an
              existing pass can still sign in to view their Digital Event Pass.
            </p>
          </section>
        </div>
      );
    }

    return <RegistrationForm user={user} onSubmit={handleRegister} />;
  };

  return (
    <div className="flex min-h-screen flex-col print:bg-white">
      <Header
        user={user}
        isOrganizer={isOrganizer}
        activeTab={tab}
        onTabChange={setTab}
        onSignOut={handleSignOut}
      />

      {!isOnline && (
        <div className="border-b border-[#fde293] bg-[#fef7e0] px-4 py-2 text-center text-xs font-semibold text-[#7a4100] print:hidden">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff size={14} />
            Offline mode · Showing cached data; updates will sync automatically when online.
          </span>
        </div>
      )}

      {remoteConfig.announcementBanner && !bannerDismissed && (
        <div className="border-b border-[#d2e3fc] bg-[#e8f0fe] px-4 py-2 text-xs font-semibold text-[#174ea6] print:hidden">
          <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <Megaphone size={14} className="shrink-0" />
              <span>{remoteConfig.announcementBanner}</span>
            </span>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="rounded-full p-1 hover:bg-[#d2e3fc]/60"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 px-4 pt-7 pb-12 print:p-0">{renderContent()}</main>

      <footer className="border-t border-[#e8eaed] bg-white px-4 py-4.5 text-center text-[0.8125rem] text-[#5f6368] print:hidden">
        <span>
          {eventInfo.clubName} · Powered by Firebase Auth, Cloud Firestore &amp; Hosting
        </span>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
