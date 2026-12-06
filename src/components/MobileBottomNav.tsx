import React from 'react';
import { Bell, Compass, Home, PlusSquare, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface MobileBottomNavProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentPath,
  onNavigate,
}) => {
  const { user, unreadNotifications } = useAuth();

  const isHome = currentPath === '/';
  const isExplore = currentPath === '/explore';
  const isPublish = currentPath.startsWith('/publish');
  const isActivity = currentPath.includes('tab=notifications');
  const isProfile =
    (currentPath.startsWith('/dashboard') && !isActivity) ||
    currentPath.startsWith('/auth') ||
    currentPath.startsWith('/profile');

  const itemClass = (active: boolean) =>
    `flex flex-col items-center justify-center min-h-[44px] py-1 transition-colors ${
      active ? 'text-[#5C4033]' : 'text-[#8B6B4F]'
    }`;

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-[#E9DDC9] pb-safe"
      aria-label="Mobile Navigation"
    >
      <div className="grid grid-cols-5 items-center h-14 px-1">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className={itemClass(isHome)}
          aria-label="Home"
        >
          <Home className={`w-5 h-5 ${isHome ? 'stroke-[2.4]' : 'stroke-[1.75]'}`} />
          <span className="text-[10px] font-medium mt-0.5 leading-none">Home</span>
          {isHome && <span className="w-4 h-0.5 rounded-full bg-[#4A9FC4] mt-1" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/explore')}
          className={itemClass(isExplore)}
          aria-label="Explore"
        >
          <Compass className={`w-5 h-5 ${isExplore ? 'stroke-[2.4]' : 'stroke-[1.75]'}`} />
          <span className="text-[10px] font-medium mt-0.5 leading-none">Explore</span>
          {isExplore && <span className="w-4 h-0.5 rounded-full bg-[#4A9FC4] mt-1" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/publish')}
          className="flex flex-col items-center justify-center min-h-[44px] -mt-2"
          aria-label="Publish Innovation"
        >
          <span
            className={`w-11 h-9 rounded-lg flex items-center justify-center shadow-sm transition-transform active:scale-95 ${
              isPublish ? 'bg-[#4A9FC4] text-white' : 'bg-[#5C4033] text-[#F7F3EB]'
            }`}
          >
            <PlusSquare className="w-5 h-5" />
          </span>
          <span className="text-[10px] font-semibold text-[#5C4033] mt-0.5 leading-none">
            Publish
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate(user ? '/dashboard?tab=notifications' : '/auth')}
          className={`relative ${itemClass(isActivity)}`}
          aria-label="Activity"
        >
          <div className="relative">
            <Bell className={`w-5 h-5 ${isActivity ? 'stroke-[2.4]' : 'stroke-[1.75]'}`} />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1.5 min-w-[14px] h-3.5 px-1 rounded-full bg-[#4A9FC4] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium mt-0.5 leading-none">Activity</span>
          {isActivity && <span className="w-4 h-0.5 rounded-full bg-[#4A9FC4] mt-1" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate(user ? '/dashboard' : '/auth')}
          className={itemClass(isProfile)}
          aria-label="Profile"
        >
          <User className={`w-5 h-5 ${isProfile ? 'stroke-[2.4]' : 'stroke-[1.75]'}`} />
          <span className="text-[10px] font-medium mt-0.5 leading-none">Profile</span>
          {isProfile && <span className="w-4 h-0.5 rounded-full bg-[#4A9FC4] mt-1" />}
        </button>
      </div>
    </nav>
  );
};
