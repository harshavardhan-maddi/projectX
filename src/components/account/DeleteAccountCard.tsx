import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { ConfirmDialog } from '../common/ConfirmDialog';

/** Delete your own account (every role except the admin), after re-entering the password. */
export const DeleteAccountCard: React.FC = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) return null;

  const whatGoes =
    user.role === 'student'
      ? 'Your profile, all your innovations with their stars and comments, your comments, chats, connections, saved innovations and notifications are deleted for good.'
      : user.role === 'college'
        ? 'This college login is deleted. The college, its departments and their innovators stay; the ProjectX admin can create a new login for the college.'
        : user.role === 'department'
          ? 'This department login is deleted. The department and its innovators stay; the college or the ProjectX admin can create a new login for it.'
          : '';

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.auth.deleteAccount(password);
      // Signed out on the server too: start fresh on the home page
      window.location.replace('/');
    } catch (err) {
      setConfirm(false);
      setError(err instanceof Error ? err.message : 'Could not delete the account.');
      setBusy(false);
    }
  };

  return (
    <div className="bg-white border border-red-200 rounded-2xl p-6 shadow-subtle space-y-3">
      <h2 className="text-sm font-bold uppercase tracking-wider text-red-700 font-display flex items-center gap-2">
        <Trash2 className="w-4 h-4" />
        Delete Account
      </h2>

      {user.role === 'admin' ? (
        <p className="text-xs text-soil-600 leading-relaxed">
          The admin account cannot be deleted: ProjectX always needs an administrator. You can change its login ID and password instead.
        </p>
      ) : !open ? (
        <>
          <p className="text-xs text-soil-600 leading-relaxed">{whatGoes} This cannot be undone.</p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="px-4 py-2 rounded-lg border border-red-300 text-red-700 text-xs font-bold hover:bg-red-50"
          >
            Delete my account
          </button>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!password) return setError('Please enter your password.');
            setError(null);
            setConfirm(true);
          }}
          className="space-y-3"
        >
          <p className="text-xs text-soil-600 leading-relaxed">
            {whatGoes} Enter your password to continue.
          </p>
          {error && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}
          <input
            type="password"
            autoComplete="current-password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full sm:max-w-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-xs text-soil-900"
          />
          <div className="flex gap-2">
            <button type="submit" className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700">
              Delete my account
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setPassword('');
                setError(null);
              }}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-soil-600 hover:bg-soil-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirm}
        title="Delete your account for good?"
        message={`${whatGoes} You will be signed out.`}
        confirmLabel="Delete account"
        danger
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
};
