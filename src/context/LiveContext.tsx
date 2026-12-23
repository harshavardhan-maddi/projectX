import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import type { LivePulse } from '../types';

/**
 * Keeps pages up to date without a refresh. Every few seconds it asks the server for a
 * small summary (unread counts and change markers). Pages watch the values they care
 * about and fetch their own data when one changes.
 */
interface LiveContextType {
  pulse: LivePulse | null;
  /** Check now, e.g. right after the user did something */
  refresh: () => void;
  /** Poll faster while a chat is open; call the returned function to stop */
  goFast: () => () => void;
}

const LiveContext = createContext<LiveContextType | undefined>(undefined);

const NORMAL_MS = 5_000;
const FAST_MS = 2_000;

export const LiveProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [pulse, setPulse] = useState<LivePulse | null>(null);
  const [fastCount, setFastCount] = useState(0);
  const lastJson = useRef('');
  const inFlight = useRef(false);

  const poll = useCallback(async () => {
    if (!user || inFlight.current) return;
    inFlight.current = true;
    try {
      const next = await api.live();
      const json = JSON.stringify(next);
      // Only re-render when something changed
      if (json !== lastJson.current) {
        lastJson.current = json;
        setPulse(next);
      }
    } catch {
      // Server briefly unreachable or signed out: try again next time
    } finally {
      inFlight.current = false;
    }
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    lastJson.current = '';
    setPulse(null);
    if (!user) return;
    poll();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') poll();
    }, fastCount > 0 ? FAST_MS : NORMAL_MS);
    // Catch up as soon as the tab comes back
    const onVisible = () => document.visibilityState === 'visible' && poll();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [poll, fastCount]); // eslint-disable-line react-hooks/exhaustive-deps

  const goFast = useCallback(() => {
    setFastCount((n) => n + 1);
    let done = false;
    return () => {
      if (!done) setFastCount((n) => n - 1);
      done = true;
    };
  }, []);

  return <LiveContext.Provider value={{ pulse, refresh: poll, goFast }}>{children}</LiveContext.Provider>;
};

export const useLive = () => {
  const ctx = useContext(LiveContext);
  if (!ctx) throw new Error('useLive must be used within a LiveProvider');
  return ctx;
};

/** Runs `effect` whenever `value` changes after the first time it is known */
export function useOnChange(value: unknown, effect: () => void) {
  const prev = useRef<unknown>(undefined);
  const ref = useRef(effect);
  ref.current = effect;
  useEffect(() => {
    if (value === undefined || value === null) return;
    if (prev.current !== undefined && prev.current !== value) ref.current();
    prev.current = value;
  }, [value]);
}
