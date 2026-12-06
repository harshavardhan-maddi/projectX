import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { LegoEngineerLoader } from '../components/lego/LegoEngineerLoader';
import { LegoStateIllustration } from '../components/lego/LegoStateIllustration';
import { useAuth } from '../context/AuthContext';
import { ProjectCategory } from '../types';
import { apiRequest, formatShortDate } from '../utils/api';

type AdminTab =
  | 'overview'
  | 'users'
  | 'projects'
  | 'categories'
  | 'reports'
  | 'support'
  | 'logs';

interface AdminDashboardPageProps {
  onNavigate: (path: string) => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigate }) => {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Overview
  const [stats, setStats] = useState<Record<string, number>>({});

  // Users
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userCollege, setUserCollege] = useState('');
  const [userDept, setUserDept] = useState('');

  // Projects
  const [projectsList, setProjectsList] = useState<any[]>([]);
  const [projSearch, setProjSearch] = useState('');
  const [projStatus, setProjStatus] = useState('');

  // Categories
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Reports & Support & Logs
  const [projectReports, setProjectReports] = useState<any[]>([]);
  const [reportedRecs, setReportedRecs] = useState<any[]>([]);
  const [supportList, setSupportList] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);

  // Announcement form
  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');

  const loadAllAdminData = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    setError('');
    try {
      const [ov, us, pr, cat, rp, sup, lg] = await Promise.all([
        apiRequest<{ stats: Record<string, number> }>('/api/admin/overview'),
        apiRequest<{ users: any[] }>(
          `/api/admin/users?search=${encodeURIComponent(userSearch)}&college=${encodeURIComponent(
            userCollege
          )}&department=${encodeURIComponent(userDept)}`
        ),
        apiRequest<{ projects: any[] }>(
          `/api/admin/projects?search=${encodeURIComponent(projSearch)}&status=${encodeURIComponent(
            projStatus
          )}`
        ),
        apiRequest<{ categories: ProjectCategory[] }>('/api/categories'),
        apiRequest<{ projectReports: any[]; reportedRecommendations: any[] }>('/api/admin/reports'),
        apiRequest<{ supportRequests: any[] }>('/api/admin/support'),
        apiRequest<{ logs: any[] }>('/api/admin/logs'),
      ]);
      setStats(ov.stats);
      setUsersList(us.users);
      setProjectsList(pr.projects);
      setCategories(cat.categories);
      setProjectReports(rp.projectReports);
      setReportedRecs(rp.reportedRecommendations);
      setSupportList(sup.supportRequests);
      setLogs(lg.logs);
    } catch (err: any) {
      setError(err?.message || 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [user, userSearch, userCollege, userDept, projSearch, projStatus]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAllAdminData();
    }
  }, [user, loadAllAdminData]);

  if (authLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <LegoEngineerLoader
          message="Verifying administrator credentials..."
          submessage="Preparing moderation console."
        />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <LegoStateIllustration
          kind="not-found"
          title="Administrator access required"
          action={
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold"
            >
              Return Home
            </button>
          }
        />
      </div>
    );
  }

  const handleToggleUserStatus = async (id: number, currentStatus: string) => {
    setError('');
    setNotice('');
    try {
      const next = currentStatus === 'active' ? 'suspended' : 'active';
      await apiRequest(`/api/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      setNotice(`User status updated to ${next}.`);
      await loadAllAdminData();
    } catch (err: any) {
      setError(err?.message || 'Unable to update user status.');
    }
  };

  const handleToggleAdminRole = async (id: number, currentRole: string) => {
    setError('');
    setNotice('');
    try {
      const nextRole = currentRole === 'admin' ? 'student' : 'admin';
      await apiRequest(`/api/admin/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      setNotice(`User role updated to ${nextRole}.`);
      await loadAllAdminData();
    } catch (err: any) {
      setError(err?.message || 'Unable to update user role.');
    }
  };

  const handleDeleteUser = async (id: number) => {
    setError('');
    try {
      await apiRequest(`/api/admin/users/${id}`, { method: 'DELETE' });
      setNotice('User deleted.');
      await loadAllAdminData();
    } catch (err: any) {
      setError(err?.message || 'Unable to delete user.');
    }
  };

  const handleModerateProject = async (
    id: number,
    updates: { isFeatured?: boolean; status?: string }
  ) => {
    setError('');
    try {
      await apiRequest(`/api/admin/projects/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      setNotice('Project moderation updated.');
      await loadAllAdminData();
    } catch (err: any) {
      setError(err?.message || 'Unable to moderate project.');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: newCatName, description: newCatDesc }),
      });
      setNewCatName('');
      setNewCatDesc('');
      setNotice('Category added.');
      await loadAllAdminData();
    } catch (err: any) {
      setError(err?.message || 'Unable to add category.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    setError('');
    try {
      await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE' });
      setNotice('Category deleted.');
      await loadAllAdminData();
    } catch (err: any) {
      setError(err?.message || 'Cannot delete category with existing projects.');
    }
  };

  const handleResolveReport = async (id: number, status: string) => {
    await apiRequest(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setNotice(`Report marked ${status}.`);
    await loadAllAdminData();
  };

  const handleSendAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await apiRequest<{ count: number }>('/api/admin/announcements', {
        method: 'POST',
        body: JSON.stringify({ title: annTitle, message: annMsg }),
      });
      setAnnTitle('');
      setAnnMsg('');
      setNotice(`Announcement delivered to ${res.count} active accounts.`);
    } catch (err: any) {
      setError(err?.message || 'Unable to send announcement.');
    }
  };

  const inputClass =
    'px-3 py-2 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-xs sm:text-sm text-[#282522] focus:outline-none focus:border-[#4A9FC4]';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E9DDC9] pb-5">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-7 h-7 text-[#4A9FC4]" />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#5C4033]">
              Administration Console
            </h1>
            <p className="text-xs sm:text-sm text-[#8B6B4F]">
              Role-verified governance, moderation, category management, and audit logs.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div role="status" className="px-4 py-3 rounded-lg bg-[#87CEEB]/25 border border-[#4A9FC4] text-sm text-[#282522]">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="px-4 py-3 rounded-lg bg-[#5C4033]/5 border border-[#5C4033]/30 text-sm text-[#5C4033]">
          {error}
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-1.5">
        {(
          [
            ['overview', 'Overview'],
            ['users', 'Users'],
            ['projects', 'Projects'],
            ['categories', 'Categories'],
            ['reports', 'Reports'],
            ['support', 'Support'],
            ['logs', 'Activity & Broadcast'],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === id
                ? 'bg-[#5C4033] text-[#F7F3EB]'
                : 'text-[#5C4033] hover:bg-[#F7F3EB]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && !Object.keys(stats).length ? (
        <LegoEngineerLoader
          message="Loading platform telemetry..."
          submessage="Fetching users, moderation queues, and activity logs."
        />
      ) : (
        <>
          {tab === 'overview' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                ['Total Users', stats.totalUsers],
                ['Active Users', stats.activeUsers],
                ['Suspended Users', stats.suspendedUsers],
                ['Total Projects', stats.totalProjects],
                ['Published Projects', stats.publishedProjects],
                ['Draft Projects', stats.draftProjects],
                ['Total Likes', stats.totalLikes],
                ['Private Remarks', stats.totalRecommendations],
              ].map(([label, val]) => (
                <div
                  key={String(label)}
                  className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-5"
                >
                  <div className="text-xs text-[#8B6B4F]">{label}</div>
                  <div className="font-display text-2xl font-bold text-[#5C4033] mt-1 tabular-nums">
                    {val ?? 0}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'users' && (
            <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  placeholder="Search name, email, roll number..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className={inputClass}
                />
                <input
                  placeholder="Filter by college..."
                  value={userCollege}
                  onChange={(e) => setUserCollege(e.target.value)}
                  className={inputClass}
                />
                <input
                  placeholder="Filter by department..."
                  value={userDept}
                  onChange={(e) => setUserDept(e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E9DDC9] text-[#8B6B4F]">
                      <th className="py-2.5 pr-4">Student</th>
                      <th className="py-2.5 pr-4">College / Dept</th>
                      <th className="py-2.5 pr-4">Role</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9DDC9]">
                    {usersList.map((u) => (
                      <tr key={u.id}>
                        <td className="py-3 pr-4">
                          <button
                            type="button"
                            onClick={() => onNavigate(`/profile/${u.id}`)}
                            className="font-semibold text-[#5C4033] hover:text-[#4A9FC4]"
                          >
                            {u.fullName || u.email}
                          </button>
                          <div className="text-[#8B6B4F]">{u.email}</div>
                        </td>
                        <td className="py-3 pr-4 text-[#282522]">
                          <div>{u.collegeName || '—'}</div>
                          <div className="text-[#8B6B4F]">{u.department || '—'}</div>
                        </td>
                        <td className="py-3 pr-4 capitalize font-medium text-[#5C4033]">
                          {u.role}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`font-semibold capitalize ${
                              u.status === 'active' ? 'text-[#4A9FC4]' : 'text-[#5C4033]'
                            }`}
                          >
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleUserStatus(u.id, u.status)}
                            className="px-2.5 py-1 rounded border border-[#E9DDC9] font-semibold text-[#5C4033] hover:border-[#4A9FC4]"
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleAdminRole(u.id, u.role)}
                            className="px-2.5 py-1 rounded border border-[#E9DDC9] font-semibold text-[#4A9FC4] hover:border-[#4A9FC4]"
                          >
                            {u.role === 'admin' ? 'Revoke Admin' : 'Make Admin'}
                          </button>
                          {u.id !== user.id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id)}
                              className="p-1.5 text-[#8B6B4F] hover:text-[#5C4033]"
                              aria-label={`Delete ${u.email}`}
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'projects' && (
            <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  placeholder="Search project title, author, college..."
                  value={projSearch}
                  onChange={(e) => setProjSearch(e.target.value)}
                  className={inputClass}
                />
                <select
                  value={projStatus}
                  onChange={(e) => setProjStatus(e.target.value)}
                  className={inputClass}
                >
                  <option value="">All Statuses</option>
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="flagged">Flagged</option>
                  <option value="removed">Removed</option>
                </select>
              </div>

              <div className="divide-y divide-[#E9DDC9]">
                {projectsList.map((p) => (
                  <div
                    key={p.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onNavigate(`/projects/${p.id}`)}
                        className="font-display font-bold text-[#5C4033] hover:text-[#4A9FC4] text-left break-words max-w-full"
                      >
                        {p.title}
                      </button>
                      <p className="text-xs text-[#8B6B4F] tabular-nums break-words">
                        {p.authorName} · {p.categoryName} · {p.status} · {p.likesCount} likes
                        {p.isFeatured ? ' · Featured' : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          handleModerateProject(p.id, { isFeatured: !p.isFeatured })
                        }
                        className="px-3 py-1.5 rounded border border-[#E9DDC9] font-semibold text-[#5C4033]"
                      >
                        {p.isFeatured ? 'Unfeature' : 'Feature'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/publish?edit=${p.id}`)}
                        className="px-3 py-1.5 rounded border border-[#E9DDC9] font-semibold text-[#4A9FC4]"
                      >
                        Edit
                      </button>
                      {p.status !== 'removed' ? (
                        <button
                          type="button"
                          onClick={() => handleModerateProject(p.id, { status: 'removed' })}
                          className="px-3 py-1.5 rounded bg-[#5C4033] text-[#F7F3EB] font-semibold"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleModerateProject(p.id, { status: 'published' })}
                          className="px-3 py-1.5 rounded bg-[#4A9FC4] text-white font-semibold"
                        >
                          Restore
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-6">
              <form onSubmit={handleAddCategory} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  placeholder="New category name (e.g., AI & Robotics)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className={inputClass}
                />
                <input
                  placeholder="Short description"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className={inputClass}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold"
                >
                  Add Category
                </button>
              </form>

              <div className="divide-y divide-[#E9DDC9]">
                {categories.map((c) => (
                  <div key={c.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-[#5C4033] break-words">{c.name}</div>
                      <div className="text-xs text-[#8B6B4F] break-words">{c.description}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c.id)}
                      className="px-3 py-1.5 rounded border border-[#E9DDC9] text-xs font-semibold text-[#8B6B4F] hover:text-[#5C4033] shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-6">
              <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#5C4033]">
                  Project Reports ({projectReports.length})
                </h2>
                {projectReports.length === 0 ? (
                  <p className="text-xs text-[#8B6B4F]">No project reports filed.</p>
                ) : (
                  <div className="divide-y divide-[#E9DDC9]">
                    {projectReports.map((r) => (
                      <div key={r.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 text-xs">
                          <div className="font-semibold text-[#5C4033]">
                            {r.projectTitle} — {r.reason}
                          </div>
                          <div className="text-[#8B6B4F]">
                            Reported by {r.reporterName} · Status: {r.status}
                          </div>
                          {r.details && <p className="text-[#282522]">{r.details}</p>}
                        </div>
                        <div className="flex gap-2 shrink-0 text-xs">
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.id, 'resolved')}
                            className="px-3 py-1.5 rounded bg-[#5C4033] text-[#F7F3EB] font-semibold"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveReport(r.id, 'dismissed')}
                            className="px-3 py-1.5 rounded border border-[#E9DDC9] font-semibold text-[#5C4033]"
                          >
                            Dismiss
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {reportedRecs.length > 0 && (
                <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-[#5C4033]">
                    Flagged Private Remarks ({reportedRecs.length})
                  </h2>
                  {reportedRecs.map((rec) => (
                    <div key={rec.id} className="py-3 border-t border-[#E9DDC9] flex justify-between gap-4 text-xs">
                      <div>
                        <div className="font-semibold text-[#5C4033]">
                          On {rec.projectTitle} (by {rec.senderName})
                        </div>
                        <p className="text-[#282522] mt-1">{rec.remark}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiRequest(`/api/admin/recommendations/${rec.id}/moderate`, {
                            method: 'PATCH',
                            body: JSON.stringify({ status: 'hidden' }),
                          });
                          loadAllAdminData();
                        }}
                        className="px-3 py-1.5 rounded bg-[#5C4033] text-[#F7F3EB] font-semibold self-start"
                      >
                        Hide Remark
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'support' && (
            <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#5C4033]">
                Support &amp; Recovery Requests
              </h2>
              {supportList.length === 0 ? (
                <p className="text-xs text-[#8B6B4F]">No support requests.</p>
              ) : (
                <div className="divide-y divide-[#E9DDC9]">
                  {supportList.map((s) => (
                    <div key={s.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="font-semibold text-[#5C4033]">
                          [{s.type}] {s.subject}
                        </div>
                        <div className="text-[#8B6B4F]">
                          {s.email} · {formatShortDate(s.createdAt)} · Status: {s.status}
                        </div>
                        <p className="text-[#282522]">{s.message}</p>
                      </div>
                      {s.status !== 'resolved' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/support/${s.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'resolved' }),
                            });
                            loadAllAdminData();
                          }}
                          className="px-3 py-1.5 rounded bg-[#4A9FC4] text-white font-semibold shrink-0"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'logs' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSendAnnouncement}
                className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-3"
              >
                <h2 className="font-display text-lg font-bold text-[#5C4033]">
                  Send Platform Announcement
                </h2>
                <input
                  required
                  placeholder="Announcement Title"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className={`${inputClass} w-full`}
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Announcement message delivered to all active student accounts..."
                  value={annMsg}
                  onChange={(e) => setAnnMsg(e.target.value)}
                  className={`${inputClass} w-full`}
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold"
                >
                  Broadcast Announcement
                </button>
              </form>

              <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-3">
                <h2 className="font-display text-lg font-bold text-[#5C4033]">
                  System Activity Logs
                </h2>
                <div className="divide-y divide-[#E9DDC9] text-xs">
                  {logs.map((l) => (
                    <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 break-words">
                        <span className="font-mono font-semibold text-[#5C4033]">{l.action}</span>
                        <span className="text-[#8B6B4F]">
                          {' '}
                          by {l.actorName} on {l.targetType} #{l.targetId}
                        </span>
                      </div>
                      <span className="text-[#8B6B4F] shrink-0">
                        {formatShortDate(l.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
