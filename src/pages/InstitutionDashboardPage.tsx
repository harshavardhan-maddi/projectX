import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, GraduationCap, Search, Users, Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, type InstitutionOverview } from '../services/api';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { ChatsPanel } from '../components/oversight/ChatsPanel';
import { ChangePasswordCard } from '../components/account/ChangePasswordCard';
import { DeleteAccountCard } from '../components/account/DeleteAccountCard';
import { DepartmentsPanel } from '../components/institution/DepartmentsPanel';
import { AdSlot } from '../components/ads/AdSlot';

/**
 * Console for college and department logins: their innovators and innovations.
 * College logins also add and remove their own departments.
 */
export const InstitutionDashboardPage: React.FC = () => {
  const { user, isInstitution } = useAuth();
  const [data, setData] = useState<InstitutionOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'projects' | 'innovators' | 'departments' | 'chats' | 'account'>('projects');
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');

  useEffect(() => {
    if (!isInstitution) return;
    api.institution
      .overview()
      .then(setData)
      .catch((err) => setError(err.message || 'Could not load your dashboard.'));
  }, [isInstitution]);

  if (!isInstitution || !user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <LegoEmptyState
          type="404"
          title="College & department logins only"
          description="Sign in with the login ID your administrator gave you."
          actionLabel="Sign in"
          actionLink="/login?redirect=/institution"
        />
      </div>
    );
  }

  const isCollege = user.role === 'college';
  const q = search.trim().toLowerCase();
  const departments = Array.from(new Set((data?.innovators ?? []).map((u) => u.department))).sort();

  const innovators = (data?.innovators ?? []).filter(
    (u) =>
      (deptFilter === 'All' || u.department === deptFilter) &&
      (!q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.rollNumber.toLowerCase().includes(q)),
  );
  const projects = (data?.projects ?? []).filter(
    (p) =>
      (deptFilter === 'All' || p.publisherDepartment === deptFilter) &&
      (!q ||
        p.title.toLowerCase().includes(q) ||
        p.publisherName.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q))),
  );

  const tabBtn = (id: typeof tab, label: string) => (
    <button
      onClick={() => setTab(id)}
      className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
        tab === id ? 'bg-sky-600 text-cream-100 shadow-sm' : 'text-soil-700 hover:bg-soil-100'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {error && (
        <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">{error}</div>
      )}

      <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle mb-8">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-700 text-sky-200 text-xs font-mono font-bold mb-2">
          {isCollege ? <Building2 className="w-4 h-4" /> : <GraduationCap className="w-4 h-4" />}
          <span>{isCollege ? 'College Login' : 'Department Login'} · {user.loginId}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-soil-950 font-display">
          {isCollege ? data?.college?.name ?? user.college : data?.department?.name ?? user.department}
        </h1>
        {!isCollege && <p className="text-sm text-soil-600 mt-1">{data?.college?.name ?? user.college}</p>}

        <div className="grid grid-cols-2 gap-4 mt-6 max-w-md">
          <div className="rounded-xl bg-[#FAFAFA] border border-soil-100 p-4">
            <span className="text-[11px] font-bold uppercase text-soil-500 flex items-center gap-1">
              <Users className="w-3.5 h-3.5" /> Innovators
            </span>
            <p className="text-2xl font-bold text-soil-950 font-display">{data?.innovators.length ?? '–'}</p>
          </div>
          <div className="rounded-xl bg-[#FAFAFA] border border-soil-100 p-4">
            <span className="text-[11px] font-bold uppercase text-soil-500 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Innovations
            </span>
            <p className="text-2xl font-bold text-soil-950 font-display">{data?.projects.length ?? '–'}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-soil-200 pb-3 mb-6">
        {tabBtn('projects', `Innovations (${data?.projects.length ?? 0})`)}
        {tabBtn('innovators', `Innovators (${data?.innovators.length ?? 0})`)}
        {isCollege && tabBtn('departments', 'Departments')}
        {tabBtn('chats', 'Chats')}
        {tabBtn('account', 'Account')}
      </div>

      {(tab === 'projects' || tab === 'innovators') && (
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative w-full sm:max-w-xs">
            <input
              type="text"
              placeholder="Search…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-soil-200 rounded-lg text-soil-900"
            />
            <Search className="w-3.5 h-3.5 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
          {isCollege && departments.length > 1 && (
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="text-xs bg-white border border-soil-200 rounded-lg px-3 py-2 text-soil-900"
            >
              <option value="All">All departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {tab === 'projects' && (
        <div className="bg-white border border-soil-200 rounded-xl overflow-hidden shadow-subtle">
          {projects.length === 0 ? (
            <p className="p-8 text-center text-xs text-soil-500">No innovations yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAFAFA] text-soil-700 font-bold uppercase text-[10px] tracking-wider border-b border-soil-200">
                  <tr>
                    <th className="p-3">Innovation</th>
                    <th className="p-3">Innovator</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Stars</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soil-100">
                  {projects.map((p) => (
                    <tr key={p.id} className="hover:bg-soil-50/50">
                      <td className="p-3">
                        <Link to={`/project/${p.id}`} className="font-bold text-soil-900 hover:text-sky-700 block truncate max-w-xs">
                          {p.title}
                        </Link>
                        <span className="text-[10px] text-soil-500">{new Date(p.createdAt).toLocaleDateString()}</span>
                      </td>
                      <td className="p-3">
                        <p className="font-medium text-soil-800">{p.publisherName}</p>
                        <span className="text-[10px] text-soil-500">{p.publisherDepartment}</span>
                      </td>
                      <td className="p-3">{p.category}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            p.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {p.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-red-600">{p.likesCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'innovators' && (
        <div className="bg-white border border-soil-200 rounded-xl overflow-hidden shadow-subtle">
          {innovators.length === 0 ? (
            <p className="p-8 text-center text-xs text-soil-500">No innovators have registered yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAFAFA] text-soil-700 font-bold uppercase text-[10px] tracking-wider border-b border-soil-200">
                  <tr>
                    <th className="p-3">Innovator</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Roll Number</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soil-100">
                  {innovators.map((u) => (
                    <tr key={u.id} className="hover:bg-soil-50/50">
                      <td className="p-3">
                        <Link to={`/profile/${u.id}`} className="font-bold text-soil-900 hover:text-sky-700 block">
                          {u.name}
                        </Link>
                        <span className="text-[11px] text-soil-500">{u.email}</span>
                      </td>
                      <td className="p-3">{u.department}</td>
                      <td className="p-3 font-mono">{u.rollNumber}</td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {u.status}
                        </span>
                      </td>
                      <td className="p-3 text-soil-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'departments' && isCollege && (
        <DepartmentsPanel collegeName={data?.college?.name ?? user.college} />
      )}

      {tab === 'chats' && (
        <ChatsPanel
          scopeLabel={
            isCollege
              ? 'Chats that involve an innovator of your college.'
              : 'Chats that involve an innovator of your department.'
          }
        />
      )}

      {tab === 'account' && (
        <div className="max-w-3xl space-y-6">
          <ChangePasswordCard />
          <DeleteAccountCard />
        </div>
      )}

      <AdSlot placement="dashboard" />
    </div>
  );
};
