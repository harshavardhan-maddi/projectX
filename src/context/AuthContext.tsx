import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { AuthUser } from '../types';
import {
  apiRequest,
  clearStoredSessionToken,
  setStoredSessionToken,
} from '../utils/api';

interface AuthContextValue {
  user: AuthUser | null;
  unreadNotifications: number;
  loading: boolean;
  intendedRedirect: string | null;
  setIntendedRedirect: (path: string | null) => void;
  refreshUser: () => Promise<void>;
  loginWithEmail: (email: string, password: string, rememberMe: boolean) => Promise<AuthUser>;
  registerWithEmail: (payload: {
    fullName: string;
    collegeName: string;
    rollNumber: string;
    department: string;
    email: string;
    mobileNumber: string;
    password: string;
    confirmPassword: string;
  }) => Promise<{ user: AuthUser; verificationToken?: string }>;
  loginWithGoogle: () => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const REDIRECT_KEY = 'sc_intended_redirect';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [loading, setLoading] = useState(true);
  const authEpochRef = useRef(0);
  const [intendedRedirect, setIntendedRedirectState] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(REDIRECT_KEY);
    } catch {
      return null;
    }
  });

  const setIntendedRedirect = useCallback((path: string | null) => {
    setIntendedRedirectState(path);
    try {
      if (path) {
        sessionStorage.setItem(REDIRECT_KEY, path);
      } else {
        sessionStorage.removeItem(REDIRECT_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const epochAtStart = authEpochRef.current;
    try {
      const data = await apiRequest<{ user: AuthUser | null; unreadNotifications: number }>(
        '/api/auth/me'
      );
      if (authEpochRef.current !== epochAtStart) return;
      if (!data.user) {
        clearStoredSessionToken();
      }
      setUser(data.user);
      setUnreadNotifications(data.unreadNotifications || 0);
    } catch {
      if (authEpochRef.current !== epochAtStart) return;
      setUser(null);
      setUnreadNotifications(0);
    } finally {
      if (authEpochRef.current === epochAtStart) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const loginWithEmail = async (email: string, password: string, rememberMe: boolean) => {
    const res = await apiRequest<{ user: AuthUser; sessionToken?: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, rememberMe }),
    });
    authEpochRef.current += 1;
    if (res.sessionToken) {
      setStoredSessionToken(res.sessionToken, rememberMe);
    }
    setUser(res.user);
    setLoading(false);
    await refreshUser();
    return res.user;
  };

  const registerWithEmail = async (payload: {
    fullName: string;
    collegeName: string;
    rollNumber: string;
    department: string;
    email: string;
    mobileNumber: string;
    password: string;
    confirmPassword: string;
  }) => {
    const res = await apiRequest<{
      user: AuthUser;
      sessionToken?: string;
      verificationToken?: string;
    }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    authEpochRef.current += 1;
    if (res.sessionToken) {
      setStoredSessionToken(res.sessionToken, true);
    }
    setUser(res.user);
    setLoading(false);
    await refreshUser();
    return res;
  };

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleAuthProvider);
    const idToken = await result.user.getIdToken();
    const res = await apiRequest<{ user: AuthUser; sessionToken?: string }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
    authEpochRef.current += 1;
    if (res.sessionToken) {
      setStoredSessionToken(res.sessionToken, true);
    }
    setUser(res.user);
    setLoading(false);
    await refreshUser();
    return res.user;
  };

  const logout = async () => {
    authEpochRef.current += 1;
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network failure on logout
    }
    clearStoredSessionToken();
    try {
      await signOut(auth);
    } catch {
      // ignore if not firebase-signed-in
    }
    setUser(null);
    setUnreadNotifications(0);
    setLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        unreadNotifications,
        loading,
        intendedRedirect,
        setIntendedRedirect,
        refreshUser,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
