import React, { ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../common/ThemeToggle';

type AuthMode = 'login' | 'signup';

interface AuthShellProps {
  mode: AuthMode;
  /** Preserved when switching between Sign In and Create Account */
  redirectUrl?: string;
  /** Hide the big brand header (e.g. while the success animation plays) */
  hideBrand?: boolean;
  children: ReactNode;
}

const BG = '/auth-bg.jpg';

const withRedirect =(path: string, redirectUrl?: string) =>
  redirectUrl && redirectUrl !== '/' ? `${path}?redirect=${encodeURIComponent(redirectUrl)}` : path;

/** "Project" + red "X" wordmark */
export const Wordmark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`font-display font-extrabold tracking-tight text-soil-950 ${className}`}>
    Project<span className="text-sky-600">X</span>
  </span>
);

/**
 * Full-bleed auth layout: campus workshop photo background, brand mark top-left,
 * and a frosted-glass card with a Sign In / Create Account switch.
 */
export const AuthShell: React.FC<AuthShellProps> = ({ mode, redirectUrl, hideBrand = false, children }) => {
  const navigate = useNavigate();
  const [isSignup, setIsSignup] = useState(mode === 'signup');

  const isLogin = mode === 'login';

  // Login on mobile: the page is exactly one screen tall, so stop the document
  // from scrolling or rubber-banding up and down while it is mounted.
  useEffect(() => {
    if (!isLogin) return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const html = document.documentElement;
    const body = document.body;
    const prev = {
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
    };
    const apply = () => {
      const lock = mq.matches;
      html.style.overflow = lock ? 'hidden' : prev.htmlOverflow;
      body.style.overflow = lock ? 'hidden' : prev.bodyOverflow;
      html.style.overscrollBehavior = lock ? 'none' : prev.htmlOverscroll;
      body.style.overscrollBehavior = lock ? 'none' : prev.bodyOverscroll;
    };
    apply();
    mq.addEventListener('change', apply);
    return () => {
      mq.removeEventListener('change', apply);
      html.style.overflow = prev.htmlOverflow;
      body.style.overflow = prev.bodyOverflow;
      html.style.overscrollBehavior = prev.htmlOverscroll;
      body.style.overscrollBehavior = prev.bodyOverscroll;
    };
  }, [isLogin]);

  const switchTo = (target: AuthMode) => {
    if (target === mode) return;
    setIsSignup(target === 'signup');
    // Let the knob slide before the route swaps the page
    window.setTimeout(() => navigate(withRedirect(target === 'signup' ? '/signup' : '/login', redirectUrl)), 180);
  };

  return (
    <div
      className={`relative w-full overflow-x-hidden bg-soil-900 ${
        isLogin ? 'h-dvh overflow-hidden overscroll-none lg:h-auto lg:min-h-screen lg:overflow-visible' : 'min-h-screen'
      }`}
    >
      {/* Mobile: photo fills the screen */}
      <div
        aria-hidden
        className="fixed inset-0 bg-cover bg-[position:72%_top] lg:hidden"
        style={{ backgroundImage: `url('${BG}')` }}
      />
      <div aria-hidden className="fixed inset-0 bg-gradient-to-b from-black/5 via-black/10 to-black/30 lg:hidden" />

      {/* Desktop: soft, blurred extension of the photo behind the card… */}
      <div
        aria-hidden
        className="hidden lg:block fixed inset-0 bg-cover bg-right scale-110 blur-2xl opacity-90"
        style={{ backgroundImage: `url('${BG}')` }}
      />
      <div aria-hidden className="hidden lg:block fixed inset-0 bg-white/25" />
      {/* …and the full scene, sharp, across the left ~62% fading into it */}
      <div
        aria-hidden
        className="hidden lg:block fixed inset-y-0 left-0 w-[66vw] bg-cover bg-[position:center_35%]"
        style={{
          backgroundImage: `url('${BG}')`,
          WebkitMaskImage: 'linear-gradient(to right, #000 80%, transparent 100%)',
          maskImage: 'linear-gradient(to right, #000 80%, transparent 100%)',
        }}
      />

      {/* Brand mark */}
      <Link
        to="/"
        className="absolute top-4 left-4 sm:top-6 sm:left-8 z-20 flex items-center gap-2.5 rounded-2xl bg-white/75 backdrop-blur-md px-2.5 py-1.5 pr-4 shadow-subtle"
      >
        <img src="/logo.svg" alt="" className="w-10 h-10 sm:w-12 sm:h-12" />
        <Wordmark className="text-2xl sm:text-3xl" />
      </Link>

      {/* Light / dark mode */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-8 z-20 rounded-2xl bg-white/75 backdrop-blur-md shadow-subtle">
        <ThemeToggle className="p-2.5" />
      </div>

      {/* Card */}
      <div
        className={`relative z-10 flex items-end justify-center px-3 sm:px-6 lg:min-h-screen lg:items-center ${
          isLogin
            ? 'h-dvh pt-20 pb-[max(1rem,env(safe-area-inset-bottom))] lg:h-auto'
            : 'min-h-screen pt-[34vh] pb-6'
        } lg:justify-end lg:pt-10 lg:pb-10 lg:pr-[3.5vw]`}
      >
        <div
          className={`w-full ${mode === 'signup' ? 'max-w-[34rem] lg:w-[38vw]' : 'max-w-[26rem] lg:max-w-[32rem] lg:w-[34vw]'} lg:min-w-[24rem] rounded-[2rem] border border-white/60 bg-white/70 backdrop-blur-xl shadow-[0_24px_60px_-12px_rgba(0,0,0,0.35)] overflow-hidden`}
        >
          {/* Sign In / Create Account switch */}
          <div className="flex items-center justify-center gap-4 px-6 py-4 border-b border-black/10">
            <button
              type="button"
              onClick={() => switchTo('login')}
              className={`text-[15px] transition-colors ${!isSignup ? 'text-soil-950 font-semibold' : 'text-soil-600 hover:text-soil-900'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={isSignup}
              aria-label="Switch between Sign In and Create Account"
              onClick={() => switchTo(isSignup ? 'login' : 'signup')}
              className={`relative h-7 w-[3.25rem] rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${isSignup ? 'bg-gradient-to-r from-orange-500 to-pink-500' : 'bg-soil-300/80'}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 ease-out-soft ${isSignup ? 'translate-x-6' : 'translate-x-0'}`}
              />
            </button>
            <button
              type="button"
              onClick={() => switchTo('signup')}
              className={`text-[15px] transition-colors ${isSignup ? 'text-soil-950 font-semibold' : 'text-soil-600 hover:text-soil-900'}`}
            >
              Create Account
            </button>
          </div>

          <div className={`px-6 sm:px-9 ${isLogin ? 'pt-5 pb-6 [@media(max-height:700px)]:pt-4 [@media(max-height:700px)]:pb-4 lg:pt-6 lg:pb-7' : 'pt-6 pb-7'}`}>
            {!hideBrand && (
              <div className={`flex flex-col items-center text-center ${isLogin ? 'mb-4 lg:mb-5' : 'mb-5'}`}>
                <img
                  src="/logo.svg"
                  alt="ProjectX"
                  className={`w-16 h-16 sm:w-20 sm:h-20 drop-shadow-md ${isLogin ? '[@media(max-height:760px)]:hidden lg:!block' : ''}`}
                />
                <Wordmark className={`text-3xl sm:text-[2.1rem] leading-tight ${isLogin ? 'mt-2 [@media(max-height:760px)]:mt-0 lg:!mt-2' : 'mt-2'}`} />
                <span className="font-display font-extrabold text-xl sm:text-2xl text-soil-950 tracking-tight leading-tight">
                  INNOVATIONS HUB
                </span>
                <p className={`text-sm text-soil-700 mt-1.5 max-w-xs ${isLogin ? '[@media(max-height:620px)]:hidden lg:!block' : ''}`}>
                  Where Curious Minds Create, Collaborate &amp; Evolve!
                </p>
              </div>
            )}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Form pieces shared by the login and signup cards                    */
/* ------------------------------------------------------------------ */

interface AuthFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  icon?: ReactNode;
  /** Replaces the icon slot with a clickable control (e.g. show/hide password) */
  action?: ReactNode;
  labelExtra?: ReactNode;
}

export const AuthField: React.FC<AuthFieldProps> = ({ label, icon, action, labelExtra, id, className = '', ...input }) => {
  const inputId = id || `auth-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label htmlFor={inputId} className="block text-sm font-medium text-soil-900">
          {label}
        </label>
        {labelExtra}
      </div>
      <div className="relative">
        <input
          id={inputId}
          {...input}
          className={`w-full pl-3.5 pr-10 py-2.5 text-[15px] bg-white border border-soil-300 rounded-lg text-soil-900 placeholder-soil-400 shadow-subtle focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-200 transition ${className}`}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-soil-500 flex">{action || icon}</span>
      </div>
    </div>
  );
};

interface AuthSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  icon?: ReactNode;
  placeholder: string;
  options: { value: string; label: string }[];
}

export const AuthSelect: React.FC<AuthSelectProps> = ({ label, icon, placeholder, options, id, className = '', ...select }) => {
  const selectId = id || `auth-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <div>
      <label htmlFor={selectId} className="block text-sm font-medium text-soil-900 mb-1">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          {...select}
          className={`w-full appearance-none pl-3.5 pr-10 py-2.5 text-[15px] bg-white border border-soil-300 rounded-lg text-soil-900 shadow-subtle focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-200 transition disabled:bg-soil-50 disabled:text-soil-400 ${className}`}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-soil-500 flex">{icon}</span>
      </div>
    </div>
  );
};

export const AuthSubmit: React.FC<{ loading: boolean; children: ReactNode; loadingText: string }> = ({
  loading,
  children,
  loadingText,
}) => (
  <button
    type="submit"
    disabled={loading}
    className="w-full py-3 px-4 rounded-xl font-semibold text-[15px] text-white bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 shadow-[0_8px_20px_-6px_rgba(236,72,153,0.55)] disabled:opacity-60 transition-all active:translate-y-px"
  >
    {loading ? loadingText : children}
  </button>
);

export const AuthError: React.FC<{ message: string | null }> = ({ message }) =>
  message ? (
    <div role="alert" className="mb-4 p-3 rounded-lg bg-red-50/90 border border-red-200 text-red-700 text-xs font-medium leading-relaxed">
      {message}
    </div>
  ) : null;

export { withRedirect };
