import React, { useCallback, useEffect, useState } from 'react';
import { GraduationCap, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import type { Department } from '../../types';
import { CredentialsForm, LoginBadge } from '../admin/CollegesPanel';

/**
 * College login: add and remove the departments of its own college. Each
 * department gets its own login (login ID + password). Innovators can only
 * register under a department that exists.
 */
export const DepartmentsPanel: React.FC<{ collegeName: string; onChanged?: () => void }> = ({ collegeName, onChanged }) => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setDepartments(await api.institution.departments());
    } catch (err: any) {
      setError(err.message || 'Could not load departments.');
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Run an action that returns the updated list. Errors are shown, then re-thrown so the form keeps its input. */
  const run = async (action: () => Promise<Department[]>, success: string) => {
    setError(null);
    setNotice(null);
    try {
      setDepartments(await action());
      setNotice(success);
      onChanged?.();
    } catch (err: any) {
      setError(err.message || 'Action failed.');
      throw err;
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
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
          <GraduationCap className="w-4 h-4 text-soil-500" />
          Add Department
        </h3>
        <p className="text-xs text-soil-500 mb-4">
          Creates a department of {collegeName} and its department login. Share the login ID and password with the department.
        </p>
        <CredentialsForm
          namePlaceholder="Department name"
          submitLabel="Add Department"
          onSubmit={(d) =>
            run(() => api.institution.addDepartment(d), `Department "${d.name}" created with login ID ${d.loginId.toUpperCase()}.`)
          }
        />
      </div>

      <div className="bg-white border border-soil-200 rounded-2xl shadow-subtle overflow-hidden">
        <div className="px-6 py-4 border-b border-soil-100">
          <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display">
            Departments ({departments.length})
          </h3>
        </div>

        {departments.length === 0 ? (
          <p className="p-8 text-center text-xs text-soil-500">
            {loaded ? 'No departments yet. Innovators can register once your college has at least one department.' : 'Loading…'}
          </p>
        ) : (
          <ul className="divide-y divide-soil-100">
            {departments.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3 px-6 py-3 text-xs">
                <GraduationCap className="w-4 h-4 text-soil-500" />
                <span className="font-semibold text-sm text-soil-900 flex-1 min-w-[10rem]">{d.name}</span>
                <LoginBadge loginId={d.loginId} status={d.accountStatus} />
                <span className="text-[11px] text-soil-500">{d.innovatorCount ?? 0} innovators</span>
                <button
                  onClick={() => {
                    if (confirm(`Delete the ${d.name} department and its login?`)) {
                      run(() => api.institution.removeDepartment(d.id), `Deleted ${d.name}.`).catch(() => undefined);
                    }
                  }}
                  className="p-1.5 rounded text-red-600 hover:bg-red-50"
                  title="Delete department"
                  aria-label={`Delete ${d.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
