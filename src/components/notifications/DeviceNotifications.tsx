import React, { useEffect, useState } from 'react';
import { BellRing, BellOff, Smartphone } from 'lucide-react';
import { isPushOn, pushState, turnOffPush, turnOnPush, type PushState } from '../../services/push';

/** The on/off switch for notifications on this phone or computer */
export const DeviceNotifications: React.FC = () => {
  const [state, setState] = useState<PushState>(() => pushState());
  const [on, setOn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    isPushOn().then(setOn).catch(() => setOn(false));
  }, []);

  if (state === 'unsupported') return null;

  const toggle = async () => {
    setBusy(true);
    setError('');
    try {
      if (on) {
        await turnOffPush();
        setOn(false);
      } else {
        const s = await turnOnPush();
        setState(s);
        setOn(s === 'on');
        if (s === 'denied') setError('Notifications are blocked for this site. Allow them in your browser settings, then try again.');
      }
    } catch {
      setError('Could not change this. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-6 p-4 bg-white border border-soil-200 rounded-2xl shadow-subtle flex items-start gap-3">
      <span className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
        {on ? <BellRing className="w-5 h-5" /> : state === 'ios-install' ? <Smartphone className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-soil-950">Notifications on this device</p>
        <p className="text-xs text-soil-600 mt-0.5 leading-relaxed">
          {state === 'ios-install'
            ? 'On iPhone, add ProjectX to your Home Screen (Share, then Add to Home Screen) and open it from there to turn these on.'
            : state === 'denied'
              ? 'Blocked in your browser settings. Allow notifications for this site to turn them on.'
              : on
                ? 'On. New messages, connection requests, stars and comments appear here even when ProjectX is closed.'
                : 'Off. Turn on to hear about new messages, connection requests, stars and comments right away.'}
        </p>
        {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
      </div>
      {state !== 'ios-install' && state !== 'denied' && on !== null && (
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="Notifications on this device"
          onClick={toggle}
          disabled={busy}
          className={`relative w-11 h-6 rounded-full shrink-0 mt-1 transition-colors disabled:opacity-60 ${on ? 'bg-sky-600' : 'bg-soil-300'}`}
        >
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
        </button>
      )}
    </div>
  );
};
