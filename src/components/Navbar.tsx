import React from 'react';
import { Bell, LogOut, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SimplyCampusLogo } from './Logo';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPath, onNavigate }) => {
  const { user, unreadNotifications, logout } = useAuth();

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 border-b-2 ${
      active
        ? 'text-[#5C4033] border-[#4A9FC4]'
        : 'text-[#8B6B4F] border-transparent hover:text-[#5C4033] hover:border-[#E9DDC9]'
    }`;

  return (
    <header className="sticky top-0 z-30 bg-[#F7F3EB]/95 backdrop-blur-md border-b border-[#E9DDC9]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-13 md:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A9FC4] rounded"
        >
          <SimplyCampusLogo />
        </a>

        {/* Zone 2: 4-5 single-line text nav links (Desktop) */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main Navigation">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className={navLinkClass(currentPath === '/' || currentPath === '/explore')}
          >
            Discover
          </a>
          <a
            href="/publish"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/publish');
            }}
            className={navLinkClass(currentPath.startsWith('/publish'))}
          >
            Publish
          </a>
          <a
            href="/dashboard"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/dashboard');
            }}
            className={navLinkClass(currentPath.startsWith('/dashboard'))}
          >
            Dashboard
          </a>
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/about');
            }}
            className={navLinkClass(currentPath === '/about')}
          >
            About
          </a>
          {user?.role === 'admin' && (
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/admin');
              }}
              className={navLinkClass(currentPath.startsWith('/admin'))}
            >
              Admin
            </a>
          )}
        </nav>

        {/* Zone 3: Single primary action / user controls */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/dashboard?tab=notifications')}
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#5C4033] hover:bg-[#E9DDC9]/60 transition-colors focus-visible:outline-2 focus-visible:outline-[#4A9FC4]"
                aria-label={`Notifications (${unreadNotifications} unread)`}
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#4A9FC4] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                    {unreadNotifications > 9 ? '9+' : unreadNotifications}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold hover:bg-[#4A3329] transition-colors whitespace-nowrap shrink-0"
              >
                {user.role === 'admin' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-[#87CEEB]" />
                ) : (
                  <User className="w-3.5 h-3.5 text-[#87CEEB]" />
                )}
                <span className="max-w-[120px] truncate">{user.profile.fullName}</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  onNavigate('/logged-out');
                }}
                className="min-w-[40px] min-h-[40px] hidden sm:flex items-center justify-center rounded-lg border border-[#E9DDC9] text-[#5C4033] hover:bg-[#E9DDC9]/60 transition-colors"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('/auth')}
              className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs sm:text-sm font-semibold hover:bg-[#4A3329] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#4A9FC4]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
