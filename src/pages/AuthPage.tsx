import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, ArrowLeft, ArrowRight } from 'lucide-react';
import { LegoAuthMode, LegoAuthScene } from '../components/lego/LegoAuthScene';
import { LegoEngineerLoader } from '../components/lego/LegoEngineerLoader';
import { SimplyCampusLogo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import {
  isValidEmail,
  SignupWizardStep,
  validatePasswordStrength,
  validateSignupStep,
} from '../utils/validation';

interface AuthPageProps {
  onNavigate: (path: string) => void;
  initialMode?: 'login' | 'signup' | 'forgot';
  redirectTo?: string | null;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onNavigate,
  initialMode = 'login',
  redirectTo,
}) => {
  const {
    user,
    loading: authLoading,
    intendedRedirect,
    setIntendedRedirect,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
  } = useAuth();

  const [mode, setMode] = useState<LegoAuthMode>(initialMode);
  const [signupStep, setSignupStep] = useState<SignupWizardStep>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activeField, setActiveField] = useState<string | null>(null);
  const [typingPulse, setTypingPulse] = useState(0);
  const isCompletingAuthRef = useRef(false);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Signup fields (all 8 required fields across 3 steps)
  const [fullName, setFullName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Forgot & Reset password fields
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [issuedCodeHint, setIssuedCodeHint] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isCompletingAuthRef.current && mode !== 'success') {
      setMode(initialMode);
    }
  }, [initialMode]);

  useEffect(() => {
    if (redirectTo) {
      setIntendedRedirect(redirectTo);
    }
  }, [redirectTo, setIntendedRedirect]);

  useEffect(() => {
    if (!authLoading && user && !isCompletingAuthRef.current && mode !== 'success') {
      const dest = redirectTo || intendedRedirect || '/dashboard';
      setIntendedRedirect(null);
      onNavigate(dest);
    }
  }, [authLoading, user, mode, redirectTo, intendedRedirect, setIntendedRedirect, onNavigate]);

  const finishSuccessRedirect = () => {
    setMode('success');
    const dest = redirectTo || intendedRedirect || '/dashboard';
    setIntendedRedirect(null);
    redirectTimerRef.current = setTimeout(() => {
      onNavigate(dest);
    }, 550);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!isValidEmail(loginEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    isCompletingAuthRef.current = true;
    try {
      await loginWithEmail(loginEmail, loginPassword, rememberMe);
      finishSuccessRedirect();
    } catch (err: any) {
      isCompletingAuthRef.current = false;
      setError(err?.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const getSignupWizardPayload = () => ({
    fullName,
    rollNumber,
    collegeName,
    department,
    email: signupEmail,
    mobileNumber,
    password: signupPassword,
    confirmPassword,
  });

  const handleSignupNextStep = () => {
    setError('');
    setSuccessMsg('');
    const stepErr = validateSignupStep(signupStep, getSignupWizardPayload());
    if (stepErr) {
      setError(stepErr);
      return;
    }
    if (signupStep < 3) {
      setSignupStep((s) => (s + 1) as SignupWizardStep);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (signupStep < 3) {
      handleSignupNextStep();
      return;
    }

    const payload = getSignupWizardPayload();
    for (const step of [1, 2, 3] as const) {
      const stepErr = validateSignupStep(step, payload);
      if (stepErr) {
        setSignupStep(step);
        setError(stepErr);
        return;
      }
    }

    setSubmitting(true);
    isCompletingAuthRef.current = true;
    try {
      await registerWithEmail({
        fullName,
        collegeName,
        rollNumber,
        department,
        email: signupEmail,
        mobileNumber,
        password: signupPassword,
        confirmPassword,
      });
      setSuccessMsg('Account created! Assembling your workspace...');
      finishSuccessRedirect();
    } catch (err: any) {
      isCompletingAuthRef.current = false;
      setError(err?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setSubmitting(true);
    isCompletingAuthRef.current = true;
    try {
      await loginWithGoogle();
      finishSuccessRedirect();
    } catch (err: any) {
      isCompletingAuthRef.current = false;
      setError(err?.message || 'Google sign-in was cancelled or failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!isValidEmail(recoveryEmail)) {
      setError('Please enter the email associated with your account.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string; recoveryCode?: string }>(
        '/api/auth/forgot-password',
        {
          method: 'POST',
          body: JSON.stringify({ email: recoveryEmail }),
        }
      );
      setSuccessMsg(res.message);
      if (res.recoveryCode) {
        setIssuedCodeHint(res.recoveryCode);
        setResetCode(res.recoveryCode);
      }
      setMode('reset');
    } catch (err: any) {
      setError(err?.message || 'Unable to initiate password recovery.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const pw = validatePasswordStrength(newPassword);
    if (!pw.valid) {
      setError(pw.reason || 'Please choose a stronger password.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ ok: boolean; message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: recoveryEmail,
          code: resetCode,
          newPassword,
          confirmPassword: confirmNewPassword,
        }),
      });
      setSuccessMsg(res.message);
      setLoginEmail(recoveryEmail);
      setIssuedCodeHint('');
      setMode('login');
    } catch (err: any) {
      setError(err?.message || 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const bumpTyping = () => setTypingPulse((p) => p + 1);

  const filledCount =
    mode === 'signup'
      ? [
          fullName,
          rollNumber,
          collegeName,
          department,
          signupEmail,
          mobileNumber,
          signupPassword,
          confirmPassword,
        ].filter((v) => v.trim().length > 0).length
      : [loginEmail, loginPassword].filter((v) => v.trim().length > 0).length;

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-sm text-[#282522] placeholder:text-[#8B6B4F]/60 focus:outline-none focus:border-[#4A9FC4] focus:ring-2 focus:ring-[#87CEEB]/35 focus:bg-[#FFFFFF] transition-all duration-150';

  const activeRedirect = redirectTo || intendedRedirect;
  const redirectReasonText = activeRedirect?.startsWith('/projects/')
    ? 'Sign in or create a student account to inspect the full innovation details.'
    : activeRedirect?.startsWith('/publish')
    ? 'Sign in or create a student account to publish and manage your campus innovation.'
    : activeRedirect?.startsWith('/dashboard')
    ? 'Sign in or create a student account to open your creator workspace.'
    : 'Sign in or create a student account to continue.';

  return (
    <div className="min-h-[calc(100vh-4rem)] max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {activeRedirect && (
        <div className="mb-4 px-4 py-3 rounded-lg bg-[#87CEEB]/20 border border-[#4A9FC4]/40 text-xs sm:text-sm text-[#5C4033] flex flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 break-words">{redirectReasonText}</span>
          <button
            type="button"
            onClick={() => {
              setIntendedRedirect(null);
              onNavigate('/');
            }}
            className="text-xs font-semibold text-[#4A9FC4] hover:underline whitespace-nowrap shrink-0"
          >
            Return to browse
          </button>
        </div>
      )}

      {/* Mobile LEGO Animation Directly on Page Canvas (no background card) */}
      <div className="lg:hidden mb-4 flex justify-center w-full overflow-hidden">
        <LegoAuthScene
          mode={mode}
          compact
          activeField={activeField}
          filledCount={filledCount}
          typingPulse={typingPulse}
        />
      </div>

      <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm">
        {/* Desktop Split Left: Large Animated LEGO Illustration */}
        <div className="hidden lg:block lg:col-span-6 min-w-0">
          <LegoAuthScene
            mode={mode}
            activeField={activeField}
            filledCount={filledCount}
            typingPulse={typingPulse}
          />
        </div>

        {/* Right: Clean Authentication Form */}
        <div className="lg:col-span-6 min-w-0 p-5 sm:p-10 flex flex-col justify-center">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <SimplyCampusLogo />
            {mode !== 'login' && mode !== 'success' && (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setSuccessMsg('');
                  setSignupStep(1);
                  setMode('login');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B6B4F] hover:text-[#5C4033]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            )}
          </div>

          {(authLoading || submitting) && (
            <div className="mb-4">
              <LegoEngineerLoader
                variant="inline"
                message={
                  submitting
                    ? mode === 'signup'
                      ? 'Creating your student account...'
                      : 'Signing you into Simply Campus...'
                    : 'Checking active session...'
                }
                submessage="Our campus engineer is setting up your access."
              />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 px-4 py-3 rounded-lg bg-[#5C4033]/5 border border-[#5C4033]/30 text-xs sm:text-sm text-[#5C4033] font-medium"
            >
              {error}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-4 px-4 py-3 rounded-lg bg-[#87CEEB]/25 border border-[#4A9FC4] text-xs sm:text-sm text-[#282522] font-medium"
            >
              {successMsg}
            </div>
          )}

          {mode === 'success' && (
            <div className="py-10 text-center space-y-2">
              <h1 className="font-display text-2xl font-bold text-[#5C4033]">
                Welcome to Simply Campus
              </h1>
              <p className="text-sm text-[#8B6B4F]">
                Opening your destination now...
              </p>
            </div>
          )}

          {mode === 'login' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#5C4033]">Sign In</h1>
                <p className="text-sm text-[#8B6B4F] mt-1">
                  Access full project documentation, like builds, and connect with student creators.
                </p>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#5C4033] mb-1.5">
                    Email ID
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={loginEmail}
                    onFocus={() => setActiveField('login-email')}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      bumpTyping();
                    }}
                    placeholder="student@college.edu"
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login-password" className="text-xs font-semibold text-[#5C4033]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setSuccessMsg('');
                        setRecoveryEmail(loginEmail);
                        setMode('forgot');
                      }}
                      className="text-xs font-semibold text-[#4A9FC4] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onFocus={() => setActiveField('login-password')}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        bumpTyping();
                      }}
                      placeholder="Enter your password"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8B6B4F] hover:text-[#5C4033]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-[#8B6B4F] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#E9DDC9] accent-[#5C4033]"
                  />
                  <span>Remember my session securely</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E9DDC9]" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-[#FFFFFF] px-3 text-[#8B6B4F]">or continue with</span>
                </div>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] hover:bg-[#F7F3EB] text-sm font-semibold text-[#5C4033] transition-colors flex items-center justify-center gap-2.5"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.65z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.11A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.6H1.28a12 12 0 0 0 0 10.8l4-3.11z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.11C6.23 6.86 8.88 4.75 12 4.75z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              <p className="text-center text-xs text-[#8B6B4F] pt-2">
                New to Simply Campus?
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccessMsg('');
                    setSignupStep(1);
                    setMode('signup');
                  }}
                  className="ml-1.5 font-semibold text-[#4A9FC4] hover:underline"
                >
                  Create a student account
                </button>
              </p>
            </div>
          )}

          {mode === 'signup' && (
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-[#5C4033]">
                    Create Student Account
                  </h1>
                  <span className="text-xs font-semibold text-[#4A9FC4] tabular-nums whitespace-nowrap shrink-0">
                    Step {signupStep} of 3
                  </span>
                </div>
                <p className="text-sm text-[#8B6B4F] mt-1">
                  {signupStep === 1 && 'Step 1: Enter your student identity and campus details.'}
                  {signupStep === 2 && 'Step 2: Add your college email and contact number.'}
                  {signupStep === 3 && 'Step 3: Secure your account with a strong password.'}
                </p>
              </div>

              <form onSubmit={handleSignup} noValidate className="space-y-4">
                {signupStep === 1 && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="su-name" className="block text-xs font-semibold text-[#5C4033] mb-1">
                          Full Name
                        </label>
                        <input
                          id="su-name"
                          required
                          value={fullName}
                          onFocus={() => setActiveField('su-name')}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            bumpTyping();
                          }}
                          placeholder="Ananya Verma"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="su-roll" className="block text-xs font-semibold text-[#5C4033] mb-1">
                          Roll Number
                        </label>
                        <input
                          id="su-roll"
                          required
                          value={rollNumber}
                          onFocus={() => setActiveField('su-roll')}
                          onChange={(e) => {
                            setRollNumber(e.target.value);
                            bumpTyping();
                          }}
                          placeholder="22CS104"
                          className={inputClass}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="su-college" className="block text-xs font-semibold text-[#5C4033] mb-1">
                          College Name
                        </label>
                        <input
                          id="su-college"
                          required
                          value={collegeName}
                          onFocus={() => setActiveField('su-college')}
                          onChange={(e) => {
                            setCollegeName(e.target.value);
                            bumpTyping();
                          }}
                          placeholder="NIT Surathkal"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label htmlFor="su-dept" className="block text-xs font-semibold text-[#5C4033] mb-1">
                          Department
                        </label>
                        <input
                          id="su-dept"
                          required
                          value={department}
                          onFocus={() => setActiveField('su-dept')}
                          onChange={(e) => {
                            setDepartment(e.target.value);
                            bumpTyping();
                          }}
                          placeholder="Computer Science"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {signupStep === 2 && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="su-email" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Email ID
                      </label>
                      <input
                        id="su-email"
                        type="email"
                        required
                        value={signupEmail}
                        onFocus={() => setActiveField('su-email')}
                        onChange={(e) => {
                          setSignupEmail(e.target.value);
                          bumpTyping();
                        }}
                        placeholder="ananya@college.edu"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="su-mobile" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Mobile Number
                      </label>
                      <input
                        id="su-mobile"
                        type="tel"
                        required
                        value={mobileNumber}
                        onFocus={() => setActiveField('su-mobile')}
                        onChange={(e) => {
                          setMobileNumber(e.target.value);
                          bumpTyping();
                        }}
                        placeholder="+91 98765 43210"
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                {signupStep === 3 && (
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="su-pass" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="su-pass"
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={signupPassword}
                          onFocus={() => setActiveField('su-pass')}
                          onChange={(e) => {
                            setSignupPassword(e.target.value);
                            bumpTyping();
                          }}
                          placeholder="8+ chars, letters & numbers"
                          className={`${inputClass} pr-9`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#8B6B4F]"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="su-cpass" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Confirm Password
                      </label>
                      <input
                        id="su-cpass"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onFocus={() => setActiveField('su-cpass')}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          bumpTyping();
                        }}
                        placeholder="Re-enter password"
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  {signupStep > 1 ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => {
                        setError('');
                        setSignupStep((s) => Math.max(1, s - 1) as SignupWizardStep);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-sm font-semibold text-[#5C4033] hover:border-[#4A9FC4] transition-colors whitespace-nowrap"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  {signupStep < 3 ? (
                    <button
                      key="signup-next-step"
                      type="button"
                      onClick={handleSignupNextStep}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] transition-colors whitespace-nowrap ml-auto"
                    >
                      <span>Next Step</span>
                      <ArrowRight className="w-4 h-4 text-[#87CEEB]" />
                    </button>
                  ) : (
                    <button
                      key="signup-create-account"
                      type="submit"
                      disabled={submitting}
                      className="flex-1 py-2.5 px-5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {submitting ? 'Creating Account...' : 'Create Account'}
                    </button>
                  )}
                </div>
              </form>

              <p className="text-center text-xs text-[#8B6B4F]">
                Already registered?
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccessMsg('');
                    setSignupStep(1);
                    setMode('login');
                  }}
                  className="ml-1.5 font-semibold text-[#4A9FC4] hover:underline"
                >
                  Sign in here
                </button>
              </p>
            </div>
          )}

          {mode === 'forgot' && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#5C4033]">
                  Recover Password
                </h1>
                <p className="text-sm text-[#8B6B4F] mt-1">
                  Enter your registered email ID to receive a secure time-limited recovery code.
                </p>
              </div>

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label htmlFor="fg-email" className="block text-xs font-semibold text-[#5C4033] mb-1.5">
                    Registered Email ID
                  </label>
                  <input
                    id="fg-email"
                    type="email"
                    required
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className={inputClass}
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Generating Recovery Code...' : 'Send Recovery Code'}
                </button>
              </form>
            </div>
          )}

          {mode === 'reset' && (
            <div className="space-y-4">
              <div>
                <h1 className="font-display text-2xl font-bold text-[#5C4033]">
                  Set New Password
                </h1>
                <p className="text-sm text-[#8B6B4F] mt-1">
                  Enter your recovery code and choose a new password for {recoveryEmail}.
                </p>
                {issuedCodeHint && (
                  <p className="mt-2 px-3 py-2 rounded bg-[#F7F3EB] border border-[#E9DDC9] text-xs font-mono text-[#5C4033]">
                    Recovery Code: <strong>{issuedCodeHint}</strong>
                  </p>
                )}
              </div>

              <form onSubmit={handleResetSubmit} className="space-y-3">
                <div>
                  <label htmlFor="rs-code" className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Recovery Code
                  </label>
                  <input
                    id="rs-code"
                    required
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="8-character code"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="rs-pass" className="block text-xs font-semibold text-[#5C4033] mb-1">
                    New Password
                  </label>
                  <input
                    id="rs-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="8+ chars, letters & numbers"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="rs-cpass" className="block text-xs font-semibold text-[#5C4033] mb-1">
                    Confirm New Password
                  </label>
                  <input
                    id="rs-cpass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className={inputClass}
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Updating Password...' : 'Reset Password'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
