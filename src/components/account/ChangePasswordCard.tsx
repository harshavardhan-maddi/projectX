import React, { useState } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { api } from '../../services/api';
import { MIN_PASSWORD } from '../../context/AuthContext';

/** Change your own password (all roles). */
export const ChangePasswordCard: React.FC = () => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDone(false);
    if (next.length < MIN_PASSWORD) return setError(`New password must be at least ${MIN_PASSWORD} characters.`);
    if (next !== confirm) return setError('New passwords do not match.');
    setSaving(true);
    try {
      await api.auth.changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not change the password.');
    } finally {
      setSaving(false);
    }
  };

  const input = 'w-full bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900';

  return (
    <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle space-y-4">
      <h2 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display flex items-center gap-2">
        <KeyRound className="w-4 h-4 text-soil-500" />
        Change Password
      </h2>
      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}
      {done && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" />
          Password changed.
        </div>
      )}
      <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <input
          type="password"
          required
          autoComplete="current-password"
          placeholder="Current password"
          value={current}
          onChange={(e) => setCurrent(e.target.value)}
          className={input}
        />
        <input
          type="password"
          required
          autoComplete="new-password"
          placeholder={`New password (min ${MIN_PASSWORD})`}
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className={input}
        />
        <input
          type="password"
          required
          autoComplete="new-password"
          placeholder="Confirm new password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className={input}
        />
        <div className="sm:col-span-3 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-sky-600 text-cream-100 rounded-lg font-bold hover:bg-sky-700 disabled:opacity-60 transition-colors shadow-sm"
          >
            {saving ? 'Saving…' : 'Change Password'}
          </button>
        </div>
      </form>
    </div>
  );
};
