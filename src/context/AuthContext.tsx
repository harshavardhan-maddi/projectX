import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, Role, UserPrivacySettings } from '../types';
import { api, type SignupData } from '../services/api';
import { unlinkPush } from '../services/push';

export const MIN_PASSWORD = 8;

type Result = { success: boolean; error?: string };

interface AuthContextType {
  user: User | null;
  role: Role;
  isAuthenticated: boolean;
  isAdmin: boolean;
  /** Registered innovator (the only role that publishes, likes, saves and recommends) */
  isStudent: boolean;
  /** College or department login */
  isInstitution: boolean;
  /** True until the first session check with the server finishes. */
  loading: boolean;
  /** identifier: email (innovators) or login ID (admin / college / department) */
  login: (identifier: string, pass: string) => Promise<Result>;
  signup: (userData: SignupData) => Promise<Result>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  updateProfile: (updates: Partial<User>) => Promise<Result>;
  updatePrivacySettings: (settings: UserPrivacySettings) => Promise<Result>;
  refreshUser: () => Promise<void>;
  returnUrl: string | null;
  setReturnUrl: (url: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong. Please try again.');

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [returnUrl, setReturnUrl] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.auth.me();
      setUser(res.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  /** The phone model, where the browser shares it (Chrome on Android), for the sign-in alert */
  const deviceModel = async (): Promise<string | undefined> => {
    try {
      const uad = (navigator as any).userAgentData;
      if (!uad?.getHighEntropyValues) return undefined;
      const v = await Promise.race([uad.getHighEntropyValues(['model']), new Promise((r) => setTimeout(() => r({}), 300))]);
      return ((v as any)?.model || undefined)?.slice(0, 40);
    } catch {
      return undefined;
    }
  };

  const login = async (identifier: string, pass: string): Promise<Result> => {
    if (!identifier.trim() || !pass) {
      return { success: false, error: 'Please enter your email or login ID and your password' };
    }
    try {
      const res = await api.auth.login(identifier.trim(), pass, await deviceModel());
      setUser(res.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: errorText(err) };
    }
  };

  const signup: AuthContextType['signup'] = async (userData) => {
    if (
      !userData.name ||
      !userData.email ||
      !userData.collegeId ||
      !userData.rollNumber ||
      !userData.departmentId ||
      !userData.password
    ) {
      return { success: false, error: 'Please fill in all required fields' };
    }
    if (userData.password.length < MIN_PASSWORD) {
      return { success: false, error: `Password must be at least ${MIN_PASSWORD} characters` };
    }
    try {
      const res = await api.auth.signup(userData);
      setUser(res.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: errorText(err) };
    }
  };

  const logout = async () => {
    try {
      // This device should not keep getting this person's notifications
      await unlinkPush().catch(() => undefined);
      await api.auth.logout();
    } finally {
      setUser(null);
    }
  };

  const forgotPassword = async (email: string) => {
    if (!email) return { success: false, error: 'Please enter your registered email ID' };
    try {
      const res = await api.auth.forgotPassword(email.trim());
      return { success: true, message: res.message };
    } catch (err) {
      return { success: false, error: errorText(err) };
    }
  };

  const updateProfile = async (updates: Partial<User>): Promise<Result> => {
    try {
      const res = await api.auth.updateProfile(updates);
      setUser(res.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: errorText(err) };
    }
  };

  const updatePrivacySettings = async (settings: UserPrivacySettings): Promise<Result> => {
    try {
      const res = await api.auth.updatePrivacy(settings);
      setUser(res.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: errorText(err) };
    }
  };

  const role: Role = user ? user.role : 'visitor';

  if (loading) {
    // Brief splash while the session is checked, so pages never render as
    // signed-out and then flip.
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100" aria-busy="true">
        <div className="w-10 h-10 rounded-xl bg-sky-600 flex items-center justify-center text-white font-display font-bold text-sm animate-pulse">
          PX
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated: Boolean(user),
        isAdmin: role === 'admin',
        isStudent: role === 'student',
        isInstitution: role === 'college' || role === 'department',
        loading,
        login,
        signup,
        logout,
        forgotPassword,
        updateProfile,
        updatePrivacySettings,
        refreshUser,
        returnUrl,
        setReturnUrl,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
