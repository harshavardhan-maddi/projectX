import React, { useCallback, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  Search, 
  PlusCircle, 
  Bell, 
  User as UserIcon, 
  LogOut, 
  LayoutDashboard, 
  Bookmark, 
  ShieldCheck, 
  Menu, 
  X,
  Compass,
  TrendingUp,
  Users,
  MessageCircle
} from 'lucide-react';
import { useLive } from '../../context/LiveContext';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useProjects } from '../../context/ProjectContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ThemeToggle } from '../common/ThemeToggle';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, isStudent, isInstitution, logout } = useAuth();
  // Visitors see Publish (it asks them to sign in); staff logins don't publish
  const canPublish = !isAuthenticated || isStudent;
  const roleBadge = isAdmin ? 'Admin' : user?.role === 'college' ? 'College' : user?.role === 'department' ? 'Dept' : null;
  const { unreadCount } = useNotifications();
  const { pulse } = useLive();
  const unreadMessages = pulse?.messages?.unread ?? 0;
  const { setFilter } = useProjects();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (navSearch.trim()) {
      setFilter('searchQuery', navSearch.trim());
      navigate('/');
      setNavSearch('');
    }
  };

  const closeDropdowns = () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
  };

  const cancelLogout = useCallback(() => setConfirmLogout(false), []);
  const doLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
      setConfirmLogout(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAFA]/95 backdrop-blur-md border-b border-soil-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-18">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-8">
            <Link to="/" onClick={closeDropdowns} className="flex items-center gap-2.5 group">
              <img src="/logo.svg" alt="" className="w-9 h-9" />
              <span className="font-display font-bold text-lg md:text-xl text-soil-900 tracking-tight">
                Project<span className="text-sky-600">X</span>
              </span>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
              <Link
                to="/"
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === '/'
                    ? 'text-soil-900 bg-sand/60 font-semibold'
                    : 'text-soil-700 hover:text-soil-900 hover:bg-soil-100/60'
                }`}
              >
                <span className="flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-sky-600" />
                  Projects
                </span>
              </Link>
              <Link
                to="/?sort=most_liked"
                className="px-3 py-1.5 rounded-md text-sm font-medium text-soil-700 hover:text-soil-900 hover:bg-soil-100/60 transition-colors"
              >
                <span className="flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-soil-500" />
                  Trending
                </span>
              </Link>
              <Link
                to="/about"
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === '/about'
                    ? 'text-soil-900 bg-sand/60 font-semibold'
                    : 'text-soil-700 hover:text-soil-900 hover:bg-soil-100/60'
                }`}
              >
                About
              </Link>
            </nav>
          </div>

          {/* Center Search Input (Desktop) */}
          <div className="hidden lg:flex items-center flex-1 max-w-xs mx-6">
            <form onSubmit={handleSearchSubmit} className="relative w-full">
              <input
                type="text"
                placeholder="Search projects, technologies..."
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-xs md:text-sm bg-white/80 border border-soil-200 rounded-lg placeholder-soil-400 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:bg-white transition-all shadow-subtle"
              />
              <Search className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </form>
          </div>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Publish CTA Button */}
            {canPublish && (
            <Link
              to="/publish"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold bg-sky-600 text-cream-100 hover:bg-sky-700 transition-all shadow-sm hover:shadow active:translate-y-0.5"
            >
              <PlusCircle className="w-4 h-4 text-sky-300" />
              <span>Publish Project</span>
            </Link>
            )}

            {/* Messages (innovators) */}
            {isStudent && (
              <Link
                to="/chat"
                className="relative p-2 rounded-lg text-soil-700 hover:text-soil-900 hover:bg-soil-100 transition-colors hidden md:inline-flex"
                title="Messages"
                aria-label={unreadMessages ? `Messages, ${unreadMessages} unread` : 'Messages'}
              >
                <MessageCircle className="w-5 h-5" />
                {unreadMessages > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-sky-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                    {unreadMessages > 9 ? '9+' : unreadMessages}
                  </span>
                )}
              </Link>
            )}

            {/* Light / dark mode */}
            <ThemeToggle />

            {/* Notifications Bell (if authenticated) */}
            {isAuthenticated && (
              <Link
                to="/notifications"
                className="relative p-2 rounded-lg text-soil-700 hover:text-soil-900 hover:bg-soil-100 transition-colors"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-sky-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            )}

            {/* User Profile or Login CTA */}
            {isAuthenticated && user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-full border border-soil-200 bg-white/90 hover:bg-soil-50 transition-colors shadow-subtle"
                >
                  <img
                    src={user.avatarUrl || '/avatars/innovators/01.svg'}
                    alt={user.name}
                    className="w-7 h-7 rounded-full object-cover border border-soil-200"
                  />
                  <span className="text-xs font-semibold text-soil-800 max-w-[90px] truncate hidden md:inline">
                    {user.name.split(' ')[0]}
                  </span>
                  {roleBadge && (
                    <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-sky-600 text-sky-200 hidden sm:inline">
                      {roleBadge}
                    </span>
                  )}
                </button>

                {/* Dropdown Menu */}
                {userDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setUserDropdownOpen(false)} />
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-card border border-soil-200/80 py-2 z-50 text-xs animate-in fade-in zoom-in-95">
                      <div className="px-4 py-2 border-b border-soil-100">
                        <p className="font-semibold text-soil-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-soil-500 truncate">{user.email || user.loginId}</p>
                        <p className="text-[10px] text-sky-700 font-medium truncate mt-0.5">{user.college}</p>
                      </div>

                      <div className="py-1">
                        {isStudent && (
                          <>
                          <Link
                            to="/dashboard"
                            onClick={closeDropdowns}
                            className="flex items-center gap-2 px-4 py-2 text-soil-700 hover:bg-soil-50 hover:text-soil-900"
                          >
                            <LayoutDashboard className="w-4 h-4 text-soil-500" />
                            <span>Innovator Dashboard</span>
                          </Link>
                          <Link
                            to={`/profile/${user.id}`}
                            onClick={closeDropdowns}
                            className="flex items-center gap-2 px-4 py-2 text-soil-700 hover:bg-soil-50 hover:text-soil-900"
                          >
                            <UserIcon className="w-4 h-4 text-soil-500" />
                            <span>Public Profile</span>
                          </Link>
                          <Link
                            to="/circle"
                            onClick={closeDropdowns}
                            className="flex items-center gap-2 px-4 py-2 text-soil-700 hover:bg-soil-50 hover:text-soil-900"
                          >
                            <Users className="w-4 h-4 text-soil-500" />
                            <span>My Circle</span>
                          </Link>
                          <Link
                            to="/chat"
                            onClick={closeDropdowns}
                            className="flex items-center gap-2 px-4 py-2 text-soil-700 hover:bg-soil-50 hover:text-soil-900"
                          >
                            <MessageCircle className="w-4 h-4 text-soil-500" />
                            <span>Messages</span>
                            {unreadMessages > 0 && (
                              <span className="ml-auto min-w-[1.25rem] h-5 px-1 rounded-full bg-sky-600 text-white text-[10px] font-bold flex items-center justify-center">
                                {unreadMessages > 99 ? '99+' : unreadMessages}
                              </span>
                            )}
                          </Link>
                          <Link
                            to="/saved"
                            onClick={closeDropdowns}
                            className="flex items-center gap-2 px-4 py-2 text-soil-700 hover:bg-soil-50 hover:text-soil-900"
                          >
                            <Bookmark className="w-4 h-4 text-soil-500" />
                            <span>Saved Projects</span>
                          </Link>
                          </>
                        )}
                        {isInstitution && (
                          <Link
                            to="/institution"
                            onClick={closeDropdowns}
                            className="flex items-center gap-2 px-4 py-2 text-soil-800 bg-sky-50/70 hover:bg-sky-100 font-semibold"
                          >
                            <LayoutDashboard className="w-4 h-4 text-sky-600" />
                            <span>{user.role === 'college' ? 'College' : 'Department'} Dashboard</span>
                          </Link>
                        )}
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={closeDropdowns}
                            className="flex items-center gap-2 px-4 py-2 text-soil-800 bg-sky-50/70 hover:bg-sky-100 font-semibold"
                          >
                            <ShieldCheck className="w-4 h-4 text-sky-600" />
                            <span>Administrator Panel</span>
                          </Link>
                        )}
                      </div>

                      <div className="border-t border-soil-100 pt-1">
                        <button
                          onClick={() => {
                            // Always ask first
                            closeDropdowns();
                            setConfirmLogout(true);
                          }}
                          className="w-full flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Log Out</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs sm:text-sm font-semibold text-soil-800 hover:text-soil-900 hover:bg-soil-100 rounded-lg transition-colors"
                >
                  Log In
                </Link>
                <Link
                  to="/signup"
                  className="px-3.5 py-1.5 text-xs sm:text-sm font-semibold bg-sky-500 text-white hover:bg-sky-700 rounded-lg transition-colors shadow-subtle"
                >
                  Sign Up
                </Link>
              </div>
            )}

            {/* Mobile Menu Hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg text-soil-700 hover:bg-soil-100 md:hidden"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-soil-200 bg-[#FAFAFA] px-4 pt-3 pb-6 space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative w-full mb-3">
            <input
              type="text"
              placeholder="Search projects..."
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-soil-200 rounded-lg placeholder-soil-400 text-soil-900 focus:outline-none"
            />
            <Search className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </form>

          <Link
            to="/"
            onClick={closeDropdowns}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-soil-800 hover:bg-soil-100"
          >
            <Compass className="w-4 h-4 text-sky-600" />
            Projects
          </Link>
          <Link
            to="/?sort=most_liked"
            onClick={closeDropdowns}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-soil-800 hover:bg-soil-100"
          >
            <TrendingUp className="w-4 h-4 text-soil-500" />
            Trending Innovations
          </Link>
          {canPublish && (
          <Link
            to="/publish"
            onClick={closeDropdowns}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-cream-100 bg-sky-600 hover:bg-sky-700"
          >
            <PlusCircle className="w-4 h-4 text-sky-300" />
            Publish New Project
          </Link>
          )}

        </div>
      )}

      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        message={`You are signed in as ${user?.name ?? 'this account'}. You will need to sign in again to use it.`}
        confirmLabel={loggingOut ? 'Logging out…' : 'Log Out'}
        danger
        busy={loggingOut}
        onConfirm={doLogout}
        onCancel={cancelLogout}
      />
    </header>
  );
};
