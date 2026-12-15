import type { User } from 'firebase/auth';
import { LogOut, QrCode, ShieldCheck, Ticket } from 'lucide-react';
import { eventInfo } from '../config/env';
import type { ActiveTab } from '../types';
import { getInitials } from '../utils/pass';
import { GdgBracketLogo } from './GoogleIcons';

interface Props {
  user: User | null;
  isOrganizer: boolean;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onSignOut: () => void;
}

export function Header({ user, isOrganizer, activeTab, onTabChange, onSignOut }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#e8eaed] bg-white/95 backdrop-blur-md print:hidden">
      <div className="grid h-1 w-full grid-cols-4">
        <span className="bg-[#4285f4]" />
        <span className="bg-[#ea4335]" />
        <span className="bg-[#fbbc04]" />
        <span className="bg-[#34a853]" />
      </div>

      <div className="mx-auto flex max-w-[1160px] flex-nowrap items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-5 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="shrink-0">
            <GdgBracketLogo size={34} />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="font-display truncate text-[0.88rem] font-bold text-[#202124] sm:text-[0.95rem]">
              {eventInfo.clubName}
            </span>
            {eventInfo.name && (
              <span className="truncate text-[0.74rem] text-[#5f6368] sm:text-[0.78rem]">
                {eventInfo.name}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-nowrap items-center gap-1.5 sm:gap-3">
          {user && isOrganizer && (
            <nav
              className="inline-flex shrink-0 rounded-full border border-[#e8eaed] bg-[#f1f3f4] p-0.5 sm:p-1"
              aria-label="Portal View"
            >
              <button
                type="button"
                onClick={() => onTabChange('organizer')}
                title="Organizer Check-In"
                aria-label="Organizer Check-In"
                className={`inline-flex items-center gap-1.5 rounded-full p-2 text-[0.85rem] font-semibold transition sm:px-3.5 sm:py-1.5 ${
                  activeTab === 'organizer'
                    ? 'bg-white text-[#1a73e8] shadow-xs'
                    : 'text-[#5f6368] hover:text-[#202124]'
                }`}
              >
                <QrCode size={16} className="shrink-0" />
                <span className="hidden sm:inline">Organizer Check-In</span>
              </button>
              <button
                type="button"
                onClick={() => onTabChange('pass')}
                title="My Pass"
                aria-label="My Pass"
                className={`inline-flex items-center gap-1.5 rounded-full p-2 text-[0.85rem] font-semibold transition sm:px-3.5 sm:py-1.5 ${
                  activeTab === 'pass'
                    ? 'bg-white text-[#1a73e8] shadow-xs'
                    : 'text-[#5f6368] hover:text-[#202124]'
                }`}
              >
                <Ticket size={16} className="shrink-0" />
                <span className="hidden sm:inline">My Pass</span>
              </button>
            </nav>
          )}

          {user && (
            <div className="flex shrink-0 flex-nowrap items-center gap-1 sm:gap-2">
              <div
                className="flex shrink-0 items-center gap-2 rounded-full border border-[#e8eaed] bg-[#f8f9fa] p-0.5 md:py-1 md:pr-3 md:pl-1.5"
                title={user.email ?? user.displayName ?? undefined}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'User avatar'}
                    className="h-7 w-7 rounded-full object-cover sm:h-[30px] sm:w-[30px]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-[#e8f0fe] text-[0.7rem] font-bold text-[#1a73e8] sm:h-[30px] sm:w-[30px] sm:text-xs">
                    {getInitials(user.displayName ?? user.email ?? 'U')}
                  </span>
                )}
                <div className="hidden flex-col leading-tight md:flex">
                  <span className="text-[0.82rem] font-semibold text-[#202124]">
                    {user.displayName || 'Student'}
                  </span>
                  <span className="inline-flex max-w-[170px] items-center gap-1 truncate text-[0.71rem] text-[#5f6368]">
                    {isOrganizer ? (
                      <>
                        <ShieldCheck size={12} /> Organizer
                      </>
                    ) : (
                      user.email
                    )}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full p-2 text-sm font-semibold text-[#5f6368] transition hover:bg-[#f1f3f4] hover:text-[#202124] sm:px-3.5 sm:py-2"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
