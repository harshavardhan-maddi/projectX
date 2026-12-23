import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BellRing, X, Share } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { pushState, syncPush, turnOnPush, type PushState } from '../../services/push';

const DISMISSED = 'px-push-dismissed';
const ASK_AGAIN_MS = 7 * 24 * 60 * 60 * 1000;

const dismissedRecently = () => Date.now() - Number(localStorage.getItem(DISMISSED) || 0) < ASK_AGAIN_MS;

/**
 * Asks innovators to turn on notifications for this device (browsers only allow asking
 * after a tap), keeps the device linked to whoever is signed in, and opens the right
 * page when a notification is tapped.
 */
export const PushPrompt: React.FC = () => {
  const { user, isStudent } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [state, setState] = useState<PushState>(() => pushState());
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Signed in with permission already given: link this device to this person
  useEffect(() => {
    if (user) syncPush().catch(() => undefined);
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // A tapped notification asks the open page to go to its link
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'px-open' && typeof e.data.url === 'string' && e.data.url.startsWith('/')) navigate(e.data.url);
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [navigate]);

  useEffect(() => {
    const s = pushState();
    setState(s);
    // Wait a moment after the page opens, so it doesn't pop up over everything at once
    const t = setTimeout(() => setShow(isStudent && (s === 'default' || s === 'ios-install') && !dismissedRecently()), 2500);
    return () => clearTimeout(t);
  }, [isStudent, user?.id]);

  // Not over an open chat, where it would cover the message box
  if (!show || pathname.startsWith('/chat/')) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED, String(Date.now()));
    setShow(false);
  };

  const turnOn = async () => {
    setBusy(true);
    setError('');
    try {
      const s = await turnOnPush();
      setState(s);
      if (s === 'on') setShow(false);
      else if (s === 'denied') setError('Notifications are blocked for this site. Allow them in your browser settings.');
      else dismiss(); // closed the browser's question without answering
    } catch {
      setError('Could not turn on notifications. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Turn on notifications"
      className="fixed z-[70] left-3 right-3 bottom-20 md:left-6 md:right-auto md:bottom-6 md:w-[22rem] bg-white border border-soil-200 rounded-2xl shadow-2xl p-4 animate-fade-in"
    >
      <button type="button" onClick={dismiss} className="absolute top-2.5 right-2.5 p-1 rounded-lg text-soil-400 hover:text-soil-700 hover:bg-soil-100" aria-label="Not now">
        <X className="w-4 h-4" />
      </button>
      <div className="flex gap-3 pr-5">
        <span className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
          <BellRing className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-soil-950">Get notified on this device</p>
          {state === 'ios-install' ? (
            <p className="text-xs text-soil-600 mt-1 leading-relaxed">
              On iPhone, notifications work once ProjectX is on your Home Screen: tap{' '}
              <Share className="inline w-3.5 h-3.5 -mt-0.5" aria-label="Share" /> <b>Share</b>, then <b>Add to Home Screen</b>, and open ProjectX from
              there.
            </p>
          ) : (
            <p className="text-xs text-soil-600 mt-1 leading-relaxed">
              Know right away when someone messages you, sends a connection request, or stars or comments on your innovation.
            </p>
          )}
          {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
          {state !== 'ios-install' && (
            <div className="flex gap-2 mt-3">
              <button
                type="button"
                onClick={turnOn}
                disabled={busy}
                className="px-3.5 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-semibold hover:bg-sky-700 disabled:opacity-60"
              >
                {busy ? 'Turning on…' : 'Turn on'}
              </button>
              <button type="button" onClick={dismiss} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-soil-600 hover:bg-soil-100">
                Not now
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
