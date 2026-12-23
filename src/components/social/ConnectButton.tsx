import React, { useState } from 'react';
import { UserPlus, UserCheck, Clock, Check, X } from 'lucide-react';
import { api } from '../../services/api';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { ConnectionStatus } from '../../types';

interface ConnectButtonProps {
  userId: string;
  userName: string;
  status: ConnectionStatus;
  onChange: (status: ConnectionStatus) => void;
  size?: 'sm' | 'md';
}

/** Connect / Requested / Accept–Decline / Connected, depending on where the pair stands */
export const ConnectButton: React.FC<ConnectButtonProps> = ({ userId, userName, status, onChange, size = 'md' }) => {
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<null | 'cancel' | 'remove'>(null);

  const run = async (action: () => Promise<{ status: ConnectionStatus }>) => {
    setBusy(true);
    try {
      onChange((await action()).status);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  const pad = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';
  const base = `inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors disabled:opacity-60 ${pad}`;
  const icon = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <>
      {status === 'none' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => run(() => api.connections.request(userId))}
          className={`${base} bg-sky-600 text-white hover:bg-sky-700`}
        >
          <UserPlus className={icon} />
          Connect
        </button>
      )}

      {status === 'pending_sent' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirm('cancel')}
          title="Cancel this request"
          className={`${base} border border-soil-300 text-soil-700 bg-white hover:bg-soil-50`}
        >
          <Clock className={icon} />
          Requested
        </button>
      )}

      {status === 'pending_received' && (
        <span className="inline-flex gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => api.connections.accept(userId))}
            className={`${base} bg-sky-600 text-white hover:bg-sky-700`}
          >
            <Check className={icon} />
            Accept
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => api.connections.remove(userId))}
            className={`${base} border border-soil-300 text-soil-700 bg-white hover:bg-soil-50`}
          >
            <X className={icon} />
            Decline
          </button>
        </span>
      )}

      {status === 'connected' && (
        <button
          type="button"
          disabled={busy}
          onClick={() => setConfirm('remove')}
          title="Remove this connection"
          className={`${base} border border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100`}
        >
          <UserCheck className={icon} />
          Connected
        </button>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'cancel' ? 'Cancel connection request?' : `Remove ${userName} from your circle?`}
        message={
          confirm === 'cancel'
            ? `Your request to ${userName} will be withdrawn.`
            : `You will stop seeing each other's innovations in your circle. You can connect again later.`
        }
        confirmLabel={confirm === 'cancel' ? 'Cancel request' : 'Remove'}
        cancelLabel="Keep"
        danger={confirm === 'remove'}
        busy={busy}
        onConfirm={() => run(() => api.connections.remove(userId))}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
};
