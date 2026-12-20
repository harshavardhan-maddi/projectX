import React, { useCallback, useEffect, useState } from 'react';
import { Building2, GraduationCap, Plus, Trash2, ChevronDown, ChevronRight } from 'lucide-react';
import { api } from '../../services/api';
import type { College } from '../../types';
import { MIN_PASSWORD } from '../../context/AuthContext';

const inputCls = 'w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900';

/** Name + login ID + password form, used for both colleges and departments. */
export const CredentialsForm: React.FC<{
  namePlaceholder: string;
  submitLabel: string;
  onSubmit: (data: { name: string; loginId: string; password: string }) => Promise<void>;
}> = ({ namePlaceholder, submitLabel, onSubmit }) => {
  const [name, setName] = useState('');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit({ name: name.trim(), loginId: loginId.trim(), password });
      setName('');
      setLoginId('');
      setPassword('');
    } catch {
      // The panel shows the error; keep the typed values so they can be corrected
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
      <input required placeholder={namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
      <input
        required
        placeholder="Login ID (e.g. GPREC)"
        value={loginId}
        onChange={(e) => setLoginId(e.target.value.toUpperCase())}
        autoCapitalize="characters"
        spellCheck={false}
        className={`${inputCls} font-mono`}
      />
      <input
        required
        type="text"
        autoComplete="new-password"
        placeholder={`Password (min ${MIN_PASSWORD})`}
        minLength={MIN_PASSWORD}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={inputCls}
      />
      <button
        type="submit"
        disabled={busy}
        className="px-4 py-2 bg-sky-600 text-cream-100 text-xs font-bold rounded-lg hover:bg-sky-700 disabled:opacity-60 flex items-center justify-center gap-1"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>{busy ? 'Saving…' : submitLabel}</span>
      </button>
    </form>
  );
};

export const LoginBadge: React.FC<{ loginId?: string; status?: string }> = ({ loginId, status }) =>
  loginId ? (
    <span className="inline-flex items-center gap-1.5">
      <span className="font-mono text-[11px] bg-soil-100 text-soil-800 px-2 py-0.5 rounded">{loginId}</span>
      {status === 'suspended' && (
        <span className="text-[10px] font-bold uppercase bg-red-100 text-red-800 px-1.5 py-0.5 rounded">suspended</span>
      )}
    </span>
  ) : (
    <span className="text-[11px] text-soil-400">no login</span>
  );

/**
 * Admin: create colleges and their departments. Each gets its own login
 * (login ID + password). Innovators can only register under these.
 */
export const CollegesPanel: React.FC<{ onChanged?: () => void }> = ({ onChanged }) => {
  const [colleges, setColleges] = useState<College[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setColleges(await api.admin.colleges());
    } catch (err: any) {
      setError(err.message || 'Could not load colleges.');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Run an action that returns the updated college list. Errors are shown, then re-thrown so forms keep their input. */
  const run = async (action: () => Promise<College[]>, success: string) => {
    setError(null);
    setNotice(null);
    try {
      setColleges(await action());
      setNotice(success);
      onChanged?.();
    } catch (err: any) {
      setError(err.message || 'Action failed.');
      throw err;
    }
  };
  const runQuiet = (action: () => Promise<College[]>, success: string) => run(action, success).catch(() => undefined);

  return (
    <div className="space-y-6 animate-in fade-in">
      {error && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {notice}
        </div>
      )}

      <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle">
        <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display mb-1 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-soil-500" />
          Add College
        </h3>
        <p className="text-xs text-soil-500 mb-4">
          Creates the college and its college login. Share the login ID and password with the college.
        </p>
        <CredentialsForm
          namePlaceholder="College name"
          submitLabel="Add College"
          onSubmit={(d) => run(() => api.admin.addCollege(d), `College "${d.name}" created with login ID ${d.loginId.toUpperCase()}.`)}
        />
      </div>

      <div className="bg-white border border-soil-200 rounded-2xl shadow-subtle overflow-hidden">
        <div className="px-6 py-4 border-b border-soil-100">
          <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display">
            Colleges ({colleges.length})
          </h3>
        </div>

        {colleges.length === 0 ? (
          <p className="p-8 text-center text-xs text-soil-500">
            No colleges yet. Innovators can register once at least one college with a department exists.
          </p>
        ) : (
          <ul className="divide-y divide-soil-100">
            {colleges.map((c) => {
              const expanded = open === c.id;
              return (
                <li key={c.id}>
                  <div className="flex flex-wrap items-center gap-3 px-6 py-3">
                    <button
                      onClick={() => setOpen(expanded ? null : c.id)}
                      className="flex items-center gap-2 font-bold text-sm text-soil-900 hover:text-sky-700 text-left flex-1 min-w-[12rem]"
                    >
                      {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      {c.name}
                    </button>
                    <LoginBadge loginId={c.loginId} status={c.accountStatus} />
                    <span className="text-[11px] text-soil-500">
                      {c.departments.length} dept · {c.innovatorCount ?? 0} innovators
                    </span>
                    <button
                      onClick={() => {
                        if (confirm(`Delete ${c.name}, its departments and their logins?`)) {
                          runQuiet(() => api.admin.removeCollege(c.id), `Deleted ${c.name}.`);
                        }
                      }}
                      className="p-1.5 rounded text-red-600 hover:bg-red-50"
                      title="Delete college"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {expanded && (
                    <div className="px-6 pb-5 pl-12 space-y-3 bg-[#FCFBF8]">
                      {c.departments.length > 0 && (
                        <ul className="space-y-1.5 pt-2">
                          {c.departments.map((d) => (
                            <li key={d.id} className="flex flex-wrap items-center gap-3 p-2.5 rounded-lg bg-white border border-soil-100 text-xs">
                              <GraduationCap className="w-3.5 h-3.5 text-soil-500" />
                              <span className="font-semibold text-soil-900 flex-1">{d.name}</span>
                              <LoginBadge loginId={d.loginId} status={d.accountStatus} />
                              <span className="text-[11px] text-soil-500">{d.innovatorCount ?? 0} innovators</span>
                              <button
                                onClick={() => {
                                  if (confirm(`Delete the ${d.name} department and its login?`)) {
                                    runQuiet(() => api.admin.removeDepartment(d.id), `Deleted ${d.name}.`);
                                  }
                                }}
                                className="p-1 rounded text-red-600 hover:bg-red-50"
                                title="Delete department"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="pt-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-2">
                          Add department to {c.name}
                        </p>
                        <CredentialsForm
                          namePlaceholder="Department name"
                          submitLabel="Add Department"
                          onSubmit={(d) =>
                            run(
                              () => api.admin.addDepartment(c.id, d),
                              `Department "${d.name}" created with login ID ${d.loginId.toUpperCase()}.`,
                            )
                          }
                        />
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};
