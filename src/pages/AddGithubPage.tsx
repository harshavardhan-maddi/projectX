import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Github, Linkedin, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { githubProfileUrl, linkedinProfileUrl } from '../types/links';

const inputCls =
  'w-full text-sm bg-[#FAFAFA] border border-soil-200 rounded-xl py-3 pl-10 pr-3 text-soil-900 placeholder-soil-400 focus:outline-none focus:ring-2 focus:ring-sky-300 focus:border-sky-400';

/**
 * Opened from the "Add your GitHub profile now" notification: only the GitHub
 * (required) and LinkedIn (optional) profile fields, nothing else.
 */
export const AddGithubPage: React.FC = () => {
  const { user, isAuthenticated, isStudent, updateProfile, setReturnUrl } = useAuth();
  const navigate = useNavigate();
  const [github, setGithub] = useState(user?.githubUrl ?? '');
  const [linkedin, setLinkedin] = useState(user?.linkedinUrl ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) setReturnUrl('/add-github');
  }, [isAuthenticated, setReturnUrl]);
  useEffect(() => {
    setGithub((g) => g || user?.githubUrl || '');
    setLinkedin((l) => l || user?.linkedinUrl || '');
  }, [user?.githubUrl, user?.linkedinUrl]);

  if (!isAuthenticated || !user) return <Navigate to="/login?redirect=/add-github" replace />;
  if (!isStudent) return <Navigate to="/" replace />;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const githubUrl = githubProfileUrl(github);
    if (!githubUrl) return setError('Please enter your GitHub profile, like https://github.com/your-username.');
    const linkedinUrl = linkedin.trim() ? linkedinProfileUrl(linkedin) : '';
    if (linkedinUrl === null) {
      return setError('Please enter your LinkedIn profile, like https://www.linkedin.com/in/your-name, or leave it empty.');
    }
    setError(null);
    setBusy(true);
    const result = await updateProfile({ githubUrl, linkedinUrl });
    setBusy(false);
    if (!result.success) return setError(result.error || 'Could not save. Please try again.');
    setGithub(githubUrl);
    setLinkedin(linkedinUrl);
    setDone(true);
  };

  if (done) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="p-8 bg-white border border-soil-200 rounded-2xl shadow-subtle text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h1 className="text-xl font-bold text-soil-900 font-display mb-1">Profiles added</h1>
          <p className="text-sm text-soil-600 mb-6">Your GitHub{linkedin ? ' and LinkedIn are' : ' is'} now on your ProjectX profile.</p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Link to={`/profile/${user.id}`} className="flex-1 py-2.5 rounded-xl border border-soil-200 text-sm font-semibold text-soil-800 hover:bg-soil-50">
              View my profile
            </Link>
            <button onClick={() => navigate('/')} className="flex-1 py-2.5 rounded-xl bg-sky-600 text-cream-100 text-sm font-bold hover:bg-sky-700">
              Explore innovations
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-16">
      <form onSubmit={save} className="p-6 sm:p-8 bg-white border border-soil-200 rounded-2xl shadow-subtle space-y-5" noValidate>
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-soil-900 text-white flex items-center justify-center mx-auto mb-3">
            <Github className="w-7 h-7" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-soil-950 font-display">Add your GitHub profile</h1>
          <p className="text-sm text-soil-600 mt-1">
            Every innovator on ProjectX shows their GitHub, so others can see your code and your work.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="ag-github" className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
            GitHub profile <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Github className="w-4 h-4 text-soil-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="ag-github"
              autoFocus
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              placeholder="github.com/your-username"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label htmlFor="ag-linkedin" className="block text-xs font-bold uppercase tracking-wider text-soil-700 mb-1">
            LinkedIn <span className="normal-case font-medium text-soil-400">(optional)</span>
          </label>
          <div className="relative">
            <Linkedin className="w-4 h-4 text-soil-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="ag-linkedin"
              inputMode="url"
              autoCapitalize="none"
              spellCheck={false}
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
              placeholder="linkedin.com/in/your-name"
              className={inputCls}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-xl bg-sky-600 text-cream-100 text-sm font-bold hover:bg-sky-700 disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          Save profiles
        </button>
      </form>
    </div>
  );
};
