import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, UserCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LegoSuccessAnimation } from '../components/lego/LegoSuccessAnimation';
import { AuthShell, AuthField, AuthSubmit, AuthError, withRedirect } from '../components/auth/AuthShell';

export const LoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const redirectUrl = searchParams.get('redirect') || '/';
  const { login, returnUrl, setReturnUrl } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const result = await login(identifier, password);
    setLoading(false);

    if (result.success) setSuccess(true);
    else setError(result.error || 'Failed to authenticate. Please check your credentials.');
  };

  const handleSuccessFinished = () => {
    const destination = returnUrl || redirectUrl || '/';
    setReturnUrl(null);
    navigate(destination);
  };

  return (
    <AuthShell mode="login" redirectUrl={redirectUrl} hideBrand={success}>
      {success ? (
        <LegoSuccessAnimation message="Welcome back to ProjectX!" onComplete={handleSuccessFinished} />
      ) : (
        <>
          {redirectUrl.startsWith('/project/') && !error && (
            <div className="mb-4 p-3 rounded-lg bg-white/80 border border-soil-200 text-sm text-soil-700">
              Sign in to open this project. New here?{' '}
              <Link to={withRedirect('/signup', redirectUrl)} className="font-semibold text-sky-700 hover:underline">
                Create an account
              </Link>
              .
            </div>
          )}
          <AuthError message={error} />

          <form onSubmit={handleSubmit} className="space-y-4">
            <AuthField
              label="Email or Login ID"
              type="text"
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Innovators: email · Colleges / departments: login ID"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              icon={<UserCircle className="w-[18px] h-[18px]" />}
            />

            <AuthField
              label="Password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              labelExtra={
                <Link to="/forgot-password" className="text-xs font-medium text-soil-600 hover:text-sky-700 hover:underline">
                  Forgot password?
                </Link>
              }
              action={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="hover:text-soil-800"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <Eye className="w-[18px] h-[18px]" /> : <EyeOff className="w-[18px] h-[18px]" />}
                </button>
              }
            />

            <div className="pt-2">
              <AuthSubmit loading={loading} loadingText="Signing you in...">
                Let&rsquo;s Explore
              </AuthSubmit>
              <p className="mt-2 text-center text-[11px] text-soil-700">
                By signing in you agree to our{' '}
                <Link to="/privacy-policy" target="_blank" rel="noopener" className="font-semibold underline hover:text-sky-700">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </form>

          <p className="mt-5 text-center text-[15px] text-soil-800">
            Don&rsquo;t have an account?{' '}
            <Link to={withRedirect('/signup', redirectUrl)} className="font-bold text-soil-950 hover:text-sky-700">
              Sign Up
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
};
