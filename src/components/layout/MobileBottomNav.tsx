import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Bookmark, Plus, Bell, User, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useLive } from '../../context/LiveContext';

export const MobileBottomNav: React.FC = () => {
  const { isAuthenticated, isStudent } = useAuth();
  // Innovators get their circle here; Saved stays in the avatar menu
  const second = isStudent
    ? { to: '/circle', label: 'Circle', Icon: Users }
    : { to: '/saved', label: 'Saved', Icon: Bookmark };
  const { unreadCount } = useNotifications();
  const { pulse } = useLive();
  // Circle badge: unread messages plus requests waiting for an answer
  const circleBadge = isStudent ? (pulse?.messages?.unread ?? 0) + (pulse?.connections?.pendingIncoming ?? 0) : 0;
  const location = useLocation();
  const inChat = location.pathname.startsWith('/chat');

  // Hide bottom nav on full-screen publishing or auth flows if desired, or keep everywhere
  const isAuthPage = ['/login', '/signup', '/forgot-password'].includes(location.pathname);
  if (isAuthPage) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#FAFAFA]/95 backdrop-blur-md border-t border-soil-200/80 md:hidden pb-safe">
      <div className="grid grid-cols-5 h-16 items-center px-1">
        
        {/* 1. Home */}
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1.5 transition-colors relative ${
              isActive ? 'text-soil-900 font-bold' : 'text-soil-500 hover:text-soil-700 font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Home className="w-5 h-5 mb-0.5" strokeWidth={isActive ? 2.5 : 1.8} />
              <span className="text-[10px] tracking-tight">Home</span>
              {isActive && (
                <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-sky-700" />
              )}
            </>
          )}
        </NavLink>

        {/* 2. Circle (innovators) or Saved */}
        <NavLink
          to={second.to}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1.5 transition-colors relative ${
              isActive || (isStudent && inChat) ? 'text-soil-900 font-bold' : 'text-soil-500 hover:text-soil-700 font-medium'
            }`
          }
        >
          {({ isActive: onCircle }) => {
            const isActive = onCircle || (isStudent && inChat); // Chats are part of the circle
            return (
            <>
              <div className="relative">
                <second.Icon className="w-5 h-5 mb-0.5" strokeWidth={isActive ? 2.5 : 1.8} />
                {circleBadge > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[0.875rem] h-3.5 px-0.5 bg-sky-500 text-white rounded-full text-[8px] font-bold flex items-center justify-center">
                    {circleBadge > 9 ? '9+' : circleBadge}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight">{second.label}</span>
              {isActive && (
                <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-sky-700" />
              )}
            </>
            );
          }}
        </NavLink>

        {/* 3. Publish */}
        <NavLink
          to="/publish"
          className="flex flex-col items-center justify-center relative -top-3"
        >
          <div className="w-12 h-12 rounded-xl bg-sky-600 text-white shadow-sm flex items-center justify-center">
            <Plus className="w-6 h-6 stroke-[2.5]" />
          </div>
          <span className="text-[10px] font-bold text-soil-800 mt-1">Publish</span>
        </NavLink>

        {/* 4. Activity / Notifications */}
        <NavLink
          to="/notifications"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1.5 transition-colors relative ${
              isActive ? 'text-soil-900 font-bold' : 'text-soil-500 hover:text-soil-700 font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <div className="relative">
                <Bell className="w-5 h-5 mb-0.5" strokeWidth={isActive ? 2.5 : 1.8} />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 w-3.5 h-3.5 bg-sky-500 text-white rounded-full text-[8px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] tracking-tight">Activity</span>
              {isActive && (
                <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-sky-700" />
              )}
            </>
          )}
        </NavLink>

        {/* 5. Profile / Dashboard */}
        <NavLink
          to={isAuthenticated ? '/dashboard' : '/login'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center py-1.5 transition-colors relative ${
              isActive ? 'text-soil-900 font-bold' : 'text-soil-500 hover:text-soil-700 font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <User className="w-5 h-5 mb-0.5" strokeWidth={isActive ? 2.5 : 1.8} />
              <span className="text-[10px] tracking-tight">Profile</span>
              {isActive && (
                <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-sky-700" />
              )}
            </>
          )}
        </NavLink>

      </div>
    </nav>
  );
};
