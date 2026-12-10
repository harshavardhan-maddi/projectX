import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';

/**
 * There is no email service, so passwords are reset by the platform
 * administrator from the Administrator Panel.
 */
export const ForgotPasswordPage: React.FC = () => (
  <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-10 px-4">
    <div className="w-full max-w-md bg-white rounded-2xl border border-soil-200 p-6 sm:p-8">
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-soil-600 hover:text-soil-900 mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to sign in
      </Link>

      <div className="text-center py-2">
        <div className="w-14 h-14 rounded-full bg-sky-50 text-sky-700 flex items-center justify-center mx-auto mb-4">
          <KeyRound className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-soil-950 tracking-tight">Forgot your password?</h1>
        <p className="text-sm text-soil-600 mt-3 leading-relaxed">
          Passwords are reset by the ProjectX administrator. Contact your college or department coordinator, or the
          platform administrator, with the email you registered with (or your login ID). They will set a temporary
          password for you.
        </p>
        <p className="text-sm text-soil-600 mt-3 leading-relaxed">
          After signing in, change it from your dashboard.
        </p>
        <Link to="/login" className="inline-block mt-6 text-sm font-semibold text-sky-700 hover:underline">
          Return to sign in
        </Link>
      </div>
    </div>
  </div>
);
