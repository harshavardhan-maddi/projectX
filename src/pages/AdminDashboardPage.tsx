import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ShieldCheck, 
  Users, 
  Layers, 
  Flag, 
  Tag, 
  Activity, 
  Search, 
  CheckCircle, 
  XCircle, 
  Star, 
  Trash2, 
  ExternalLink, 
  Plus, 
  AlertTriangle,
  Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import { api } from '../services/api';
import { User, Project, ProjectReport, ActivityLog } from '../types';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { CollegesPanel } from '../components/admin/CollegesPanel';
import { AdsPanel } from '../components/admin/AdsPanel';
import { ChatsPanel } from '../components/oversight/ChatsPanel';
import { ChangePasswordCard } from '../components/account/ChangePasswordCard';
import { DeleteAccountCard } from '../components/account/DeleteAccountCard';
import { MIN_PASSWORD } from '../context/AuthContext';

export const AdminDashboardPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const {
    projects,
    categories,
    addCategory,
    removeCategory,
    adminToggleFeatured,
    deleteProject,
    refreshProjects
  } = useProjects();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'overview' | 'colleges' | 'users' | 'projects' | 'categories' | 'reports' | 'logs' | 'ads' | 'chats'>('overview');

  // Admin data from the server
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [allReports, setAllReports] = useState<ProjectReport[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [totalRecs, setTotalRecs] = useState(0);
  const [adminError, setAdminError] = useState<string | null>(null);

  const loadAdminData = useCallback(async () => {
    try {
      const [users, reports, logs, stats] = await Promise.all([
        api.admin.users(),
        api.admin.reports(),
        api.admin.logs(),
        api.admin.stats(),
      ]);
      setAllUsers(users);
      setAllReports(reports);
      setActivityLogs(logs);
      setTotalRecs(stats.totalRecommendations);
      setAdminError(null);
    } catch (err: any) {
      setAdminError(err.message || 'Failed to load admin data');
    }
  }, []);

  useEffect(() => {
    if (isAdmin) loadAdminData();
  }, [isAdmin, loadAdminData]);

  // User Management State
  const [userSearch, setUserSearch] = useState('');
  const [collegeFilter, setCollegeFilter] = useState('All');

  // Category Management State
  const [newCatName, setNewCatName] = useState('');

  // Role Protection check
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <LegoEmptyState
          type="404"
          title="Admins only"
          description="You need an administrator account to view this page."
          actionLabel="Go to projects"
          actionLink="/"
        />
      </div>
    );
  }

  // Overview calculations
  const totalPublished = projects.filter(p => p.status === 'published').length;
  const totalDrafts = projects.filter(p => p.status === 'draft').length;
  const totalLikes = projects.reduce((acc, p) => acc + p.likesCount, 0);
  const activeUsersCount = allUsers.filter(u => u.status === 'active').length;
  const suspendedUsersCount = allUsers.filter(u => u.status === 'suspended').length;

  const filteredUsers = allUsers.filter(u => {
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      const match =
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.rollNumber.toLowerCase().includes(q) ||
        (u.loginId ?? '').toLowerCase().includes(q);
      if (!match) return false;
    }
    if (collegeFilter !== 'All' && u.college !== collegeFilter) return false;
    return true;
  });

  const runAdminAction = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  const toggleUserStatus = (userId: string, currentStatus: 'active' | 'suspended') =>
    runAdminAction(async () => {
      const next = currentStatus === 'active' ? 'suspended' : 'active';
      await api.admin.setUserStatus(userId, next);
      await Promise.all([loadAdminData(), refreshProjects()]);
    });

  const resetPassword = (u: User) => {
    const label = u.loginId ? `${u.name} (${u.loginId})` : `${u.name} (${u.email})`;
    const password = prompt(`New password for ${label} (min ${MIN_PASSWORD} characters):`);
    if (password === null) return;
    if (password.length < MIN_PASSWORD) {
      alert(`Password must be at least ${MIN_PASSWORD} characters.`);
      return;
    }
    runAdminAction(async () => {
      await api.admin.resetPassword(u.id, password);
      alert(`Password updated for ${label}. Share it with them securely.`);
    });
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCatName.trim()) {
      runAdminAction(async () => {
        await addCategory(newCatName.trim());
        setNewCatName('');
        await loadAdminData();
      });
    }
  };

  // Report resolution
  const handleResolveReport = (reportId: string, status: 'resolved' | 'dismissed') =>
    runAdminAction(async () => {
      await api.admin.setReportStatus(reportId, status);
      await loadAdminData();
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      
      {adminError && (
        <div className="mb-6 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
          {adminError}
        </div>
      )}

      {/* Admin Title Card */}
      <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-700 text-sky-200 text-xs font-mono font-bold mb-2">
            <ShieldCheck className="w-4 h-4 text-sky-300" />
            <span>Root Administration Console</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-soil-950 font-display">
            Platform Moderation & Analytics
          </h1>
          <p className="text-xs text-soil-600 mt-1">
            Create colleges and departments with their logins, supervise innovators, review reported innovations, manage categories, and inspect audit logs.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="font-mono bg-soil-100 text-soil-800 px-3 py-1.5 rounded-lg border border-soil-200">
            Admin: {user?.name}
          </span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-soil-200 pb-3 mb-6">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'overview'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          System Overview
        </button>
        <button
          onClick={() => setActiveTab('colleges')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'colleges'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          Colleges &amp; Departments
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'users'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          Users ({allUsers.length})
        </button>
        <button
          onClick={() => setActiveTab('projects')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'projects'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          Innovations ({projects.length})
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'categories'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          Categories ({categories.length})
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'reports'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          Reports ({allReports.filter(r => r.status === 'pending').length} Pending)
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'logs'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          Activity Logs
        </button>
        <button
          onClick={() => setActiveTab('ads')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'ads'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          Advertisements
        </button>
        <button
          onClick={() => setActiveTab('chats')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            activeTab === 'chats'
              ? 'bg-sky-600 text-cream-100 shadow-sm'
              : 'text-soil-700 hover:bg-soil-100'
          }`}
        >
          Chats
        </button>
      </div>

      {/* TAB 1: SYSTEM OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-soil-200 rounded-2xl p-5 shadow-subtle">
              <span className="text-[11px] font-bold uppercase text-soil-500">Total Users</span>
              <p className="text-3xl font-bold text-soil-950 font-display mt-1">{allUsers.length}</p>
              <span className="text-[10px] text-emerald-700 font-medium">{activeUsersCount} Active • {suspendedUsersCount} Suspended</span>
            </div>

            <div className="bg-white border border-soil-200 rounded-2xl p-5 shadow-subtle">
              <span className="text-[11px] font-bold uppercase text-soil-500">Total Innovations</span>
              <p className="text-3xl font-bold text-soil-950 font-display mt-1">{projects.length}</p>
              <span className="text-[10px] text-sky-700 font-medium">{totalPublished} Published • {totalDrafts} Drafts</span>
            </div>

            <div className="bg-white border border-soil-200 rounded-2xl p-5 shadow-subtle">
              <span className="text-[11px] font-bold uppercase text-soil-500">Total Appreciations</span>
              <p className="text-3xl font-bold text-red-600 font-display mt-1">{totalLikes}</p>
              <span className="text-[10px] text-soil-500 font-medium">Verified platform stars</span>
            </div>

            <div className="bg-white border border-soil-200 rounded-2xl p-5 shadow-subtle">
              <span className="text-[11px] font-bold uppercase text-soil-500">Private Recommendations</span>
              <p className="text-3xl font-bold text-sky-800 font-display mt-1">{totalRecs}</p>
              <span className="text-[10px] text-soil-500 font-medium">Confidential peer notes</span>
            </div>
          </div>

          {/* Quick Notice regarding password policy */}
          <div className="bg-[#171717] text-[#E5E5E5] p-4 rounded-xl flex items-start gap-3 text-xs leading-relaxed">
            <Lock className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
            <p>
              <strong>Security Protocol:</strong> Passwords are stored only as bcrypt hashes and cannot be retrieved. If someone forgets theirs, set a new one from the Users tab (Reset password) and share it with them securely.
            </p>
          </div>

          <ChangePasswordCard />
          <DeleteAccountCard />
        </div>
      )}

      {/* TAB: COLLEGES & DEPARTMENTS */}
      {activeTab === 'colleges' && <CollegesPanel onChanged={loadAdminData} />}

      {activeTab === 'ads' && <AdsPanel />}
      {activeTab === 'chats' && <ChatsPanel scopeLabel="All chats on the platform." />}

      {/* TAB 2: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="space-y-4 animate-in fade-in">
          {/* Search & Filter */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3 rounded-xl border border-soil-200">
            <div className="relative w-full sm:max-w-xs">
              <input
                type="text"
                placeholder="Search user by name, email, roll number..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg text-soil-900"
              />
              <Search className="w-3.5 h-3.5 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>

            <span className="text-xs text-soil-500">
              Showing {filteredUsers.length} of {allUsers.length} users
            </span>
          </div>

          <div className="bg-white border border-soil-200 rounded-xl overflow-hidden shadow-subtle">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAFAFA] text-soil-700 font-bold uppercase text-[10px] tracking-wider border-b border-soil-200">
                  <tr>
                    <th className="p-3">User</th>
                    <th className="p-3">College & Department</th>
                    <th className="p-3">Roll Number</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soil-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-soil-50/50">
                      <td className="p-3">
                        <Link to={`/profile/${u.id}`} className="font-bold text-soil-900 hover:text-sky-700 block">
                          {u.name}
                        </Link>
                        <span className="text-[11px] text-soil-500 font-mono">{u.email || u.loginId}</span>
                      </td>
                      <td className="p-3">
                        <p className="font-medium text-soil-800">{u.college || '—'}</p>
                        <span className="text-[10px] text-soil-500">{u.department}</span>
                      </td>
                      <td className="p-3 font-mono">{u.rollNumber}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-soil-100 text-soil-800">
                          {u.role}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          u.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-2 whitespace-nowrap">
                        {u.id !== user?.id && (
                          <button
                            onClick={() => resetPassword(u)}
                            className="px-2.5 py-1 rounded text-[11px] font-bold bg-soil-100 text-soil-700 hover:bg-soil-200"
                          >
                            Reset password
                          </button>
                        )}
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => toggleUserStatus(u.id, u.status)}
                            className={`px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
                              u.status === 'active'
                                ? 'bg-red-50 text-red-700 hover:bg-red-100'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PROJECT MODERATION */}
      {activeTab === 'projects' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-white border border-soil-200 rounded-xl overflow-hidden shadow-subtle">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAFAFA] text-soil-700 font-bold uppercase text-[10px] tracking-wider border-b border-soil-200">
                  <tr>
                    <th className="p-3">Innovation Title</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Publisher</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Stars</th>
                    <th className="p-3 text-right">Actions</th>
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
                      <td className="p-3">{p.category}</td>
                      <td className="p-3">
                        <p className="font-medium text-soil-800">{p.publisherName}</p>
                        <span className="text-[10px] text-soil-500">{p.publisherCollege.split(',')[0]}</span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          p.status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-red-600">{p.likesCount}</td>
                      <td className="p-3 text-right space-x-2">
                        <button
                          onClick={() => runAdminAction(() => adminToggleFeatured(p.id))}
                          className={`px-2 py-1 rounded text-[10px] font-bold ${
                            p.featured ? 'bg-amber-100 text-amber-800' : 'bg-soil-100 text-soil-700 hover:bg-soil-200'
                          }`}
                        >
                          {p.featured ? '★ Featured' : 'Feature'}
                        </button>
                        <Link
                          to={`/edit/${p.id}`}
                          className="px-2 py-1 rounded text-[10px] font-bold bg-soil-100 text-soil-700 hover:bg-soil-200"
                        >
                          Edit
                        </Link>
                        <button
                          onClick={() => {
                            if (confirm(`Remove "${p.title}"?`)) {
                              runAdminAction(() => deleteProject(p.id));
                            }
                          }}
                          className="px-2 py-1 rounded text-[10px] font-bold bg-red-50 text-red-600 hover:bg-red-100"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CATEGORY MANAGEMENT */}
      {activeTab === 'categories' && (
        <div className="space-y-6 animate-in fade-in max-w-2xl">
          <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle">
            <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display mb-4">
              Add New Innovation Category
            </h3>
            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. Biomedical Devices, Quantum Computing..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1 text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-sky-600 text-cream-100 text-xs font-bold rounded-lg hover:bg-sky-700 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Category</span>
              </button>
            </form>
          </div>

          <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display border-b border-soil-100 pb-2">
              Active Platform Categories
            </h3>

            <div className="space-y-2">
              {categories.map((cat, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-[#FAFAFA] text-xs font-semibold text-soil-800">
                  <span className="flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-soil-500" />
                    {cat}
                  </span>
                  {/* Keep primary 4 safe from accidental deletion */}
                  {idx >= 4 && (
                    <button
                      onClick={() => runAdminAction(() => removeCategory(cat))}
                      className="text-red-600 hover:text-red-800 text-[11px]"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: REPORTS & AUDIT */}
      {activeTab === 'reports' && (
        <div className="space-y-4 animate-in fade-in">
          {allReports.length === 0 ? (
            <div className="bg-white border border-soil-200 rounded-2xl p-8 text-center text-xs text-soil-500">
              No reports currently filed against any campus innovation.
            </div>
          ) : (
            <div className="space-y-3">
              {allReports.map((rep) => (
                <div key={rep.id} className="bg-white border border-soil-200 rounded-xl p-5 shadow-subtle">
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-900">
                      Reason: {rep.reason}
                    </span>
                    <span className="text-[11px] text-soil-400">{new Date(rep.createdAt).toLocaleDateString()}</span>
                  </div>

                  <h4 className="font-bold text-sm text-soil-950">
                    Reported Project: "{rep.projectTitle}"
                  </h4>
                  <p className="text-xs text-soil-700 bg-[#FAFAFA] p-3 rounded-lg my-2">
                    {rep.details}
                  </p>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-soil-100">
                    <span className="text-soil-500">Reporter: {rep.reporterName}</span>
                    <div className="flex gap-2">
                      <Link to={`/project/${rep.projectId}`} className="px-2.5 py-1 bg-soil-100 rounded font-semibold text-soil-800">
                        Inspect
                      </Link>
                      <button
                        onClick={() => handleResolveReport(rep.id, 'dismissed')}
                        className="px-2.5 py-1 bg-gray-100 rounded font-semibold text-gray-700 hover:bg-gray-200"
                      >
                        Dismiss
                      </button>
                      <button
                        onClick={() => handleResolveReport(rep.id, 'resolved')}
                        className="px-2.5 py-1 bg-emerald-100 rounded font-semibold text-emerald-800 hover:bg-emerald-200"
                      >
                        Resolve
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: ACTIVITY AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle animate-in fade-in">
          <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display mb-4">
            Security & Activity Audit Log Stream
          </h3>

          <div className="space-y-2">
            {activityLogs.slice(0, 25).map((log) => (
              <div key={log.id} className="p-3 rounded-lg bg-[#FAFAFA] text-xs flex items-center justify-between gap-4">
                <div>
                  <span className="font-bold text-soil-900 mr-2">{log.userName}:</span>
                  <span className="text-soil-700">{log.action}</span>
                  {log.details && (
                    <span className="text-soil-500 ml-2">({log.details})</span>
                  )}
                </div>
                <span className="text-[10px] text-soil-400 font-mono shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
