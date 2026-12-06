import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Bookmark,
  Check,
  FileEdit,
  Flag,
  Heart,
  Layers,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Plus,
  Settings,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { LegoEngineerLoader } from '../components/lego/LegoEngineerLoader';
import { LegoStateIllustration } from '../components/lego/LegoStateIllustration';
import { useAuth } from '../context/AuthContext';
import { NotificationItem } from '../types';
import { apiRequest, compressImageToDataUrl, formatShortDate } from '../utils/api';

type DashboardTab =
  | 'overview'
  | 'profile'
  | 'projects'
  | 'drafts'
  | 'saved'
  | 'likes'
  | 'recommendations'
  | 'notifications'
  | 'settings';

interface DashboardData {
  overview: {
    totalPublished: number;
    totalDrafts: number;
    totalLikesReceived: number;
    totalRecommendationsReceived: number;
    mostAppreciatedProject: { id: number; title: string; likesCount: number } | null;
  };
  myProjects: Array<any>;
  draftProjects: Array<any>;
  savedProjects: Array<any>;
  receivedLikes: Array<{
    projectId: number;
    projectTitle: string;
    likerId: number;
    likerName: string;
    likerCollege: string;
    createdAt: string;
  }>;
  receivedRecommendations: Array<{
    id: number;
    projectId: number;
    projectTitle: string;
    senderName: string;
    senderCollege: string;
    remark: string;
    isReported: boolean;
    createdAt: string;
  }>;
}

interface UserDashboardPageProps {
  onNavigate: (path: string) => void;
  initialTab?: string | null;
}

const VALID_DASHBOARD_TABS: DashboardTab[] = [
  'overview',
  'profile',
  'projects',
  'drafts',
  'saved',
  'likes',
  'recommendations',
  'notifications',
  'settings',
];

export const UserDashboardPage: React.FC<UserDashboardPageProps> = ({
  onNavigate,
  initialTab,
}) => {
  const { user, loading: authLoading, refreshUser, logout, setIntendedRedirect } = useAuth();

  const [tab, setTab] = useState<DashboardTab>(
    VALID_DASHBOARD_TABS.includes(initialTab as DashboardTab)
      ? (initialTab as DashboardTab)
      : 'overview'
  );

  useEffect(() => {
    if (VALID_DASHBOARD_TABS.includes(initialTab as DashboardTab)) {
      setTab(initialTab as DashboardTab);
    }
  }, [initialTab]);

  const [data, setData] = useState<DashboardData | null>(null);
  const [notifs, setNotifs] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Profile form state
  const [fullName, setFullName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [department, setDepartment] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [showEmail, setShowEmail] = useState(false);
  const [showMobile, setShowMobile] = useState(false);
  const [showRollNumber, setShowRollNumber] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      setIntendedRedirect('/dashboard');
      onNavigate('/auth?redirect=/dashboard');
    }
  }, [authLoading, user, setIntendedRedirect, onNavigate]);

  useEffect(() => {
    if (user) {
      setFullName(user.profile.fullName);
      setCollegeName(user.profile.collegeName);
      setRollNumber(user.profile.rollNumber || '');
      setDepartment(user.profile.department);
      setMobileNumber(user.profile.mobileNumber);
      setBio(user.profile.bio);
      setAvatarUrl(user.profile.avatarUrl);
      setLinkedinUrl(user.profile.linkedinUrl);
      setGithubUrl(user.profile.githubUrl);
      setPortfolioUrl(user.profile.portfolioUrl);
      setShowEmail(user.profile.showEmail);
      setShowMobile(user.profile.showMobile);
      setShowRollNumber(user.profile.showRollNumber);
    }
  }, [user]);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [dashRes, notifRes] = await Promise.all([
        apiRequest<DashboardData>('/api/dashboard'),
        apiRequest<{ notifications: NotificationItem[] }>('/api/notifications'),
      ]);
      setData(dashRes);
      setNotifs(notifRes.notifications);
    } catch (err: any) {
      setError(err?.message || 'Unable to load your workspace.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) loadDashboard();
  }, [user, loadDashboard]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file, 400, 0.82);
      setAvatarUrl(compressed);
    } catch (err: any) {
      setError(err?.message || 'Invalid image file.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice('');
    setError('');
    try {
      await apiRequest('/api/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          collegeName,
          rollNumber,
          department,
          mobileNumber,
          bio,
          avatarUrl,
          linkedinUrl,
          githubUrl,
          portfolioUrl,
          showEmail,
          showMobile,
          showRollNumber,
        }),
      });
      await refreshUser();
      setNotice('Profile and privacy settings saved.');
    } catch (err: any) {
      setError(err?.message || 'Failed to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeleteProject = async (id: number) => {
    try {
      await apiRequest(`/api/projects/${id}`, { method: 'DELETE' });
      setNotice('Project deleted.');
      await loadDashboard();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete project.');
    }
  };

  const handleReportRecommendation = async (recId: number) => {
    try {
      await apiRequest(`/api/recommendations/${recId}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Inappropriate or abusive remark' }),
      });
      setNotice('Recommendation reported for administrator review.');
      await loadDashboard();
    } catch (err: any) {
      setError(err?.message || 'Unable to report recommendation.');
    }
  };

  const handleMarkNotificationRead = async (id: number) => {
    await apiRequest(`/api/notifications/${id}/read`, { method: 'POST' });
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    await refreshUser();
  };

  const handleMarkAllRead = async () => {
    await apiRequest('/api/notifications/read-all', { method: 'POST' });
    setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await refreshUser();
  };

  const handleVerifyEmail = async () => {
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await refreshUser();
      setNotice(res.message);
    } catch (err: any) {
      setError(err?.message || 'Email verification failed.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword: confirmNewPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setNotice(res.message);
    } catch (err: any) {
      setError(err?.message || 'Password update failed.');
    }
  };

  if (authLoading || !user) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <LegoEngineerLoader
          message="Authenticating your session..."
          submessage="Opening your creator workspace."
        />
      </div>
    );
  }

  const unreadNotifications = notifs.filter((n) => !n.isRead).length;

  const primaryNavItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutGrid className="w-4 h-4 shrink-0" /> },
    {
      id: 'projects',
      label: 'My Projects',
      icon: <Layers className="w-4 h-4 shrink-0" />,
      count: data?.myProjects.length ?? 0,
    },
    {
      id: 'drafts',
      label: 'Draft Projects',
      icon: <FileEdit className="w-4 h-4 shrink-0" />,
      count: data?.draftProjects.length ?? 0,
    },
    {
      id: 'saved',
      label: 'Saved Projects',
      icon: <Bookmark className="w-4 h-4 shrink-0" />,
      count: data?.savedProjects.length ?? 0,
    },
    {
      id: 'recommendations',
      label: 'Private Feedback',
      icon: <MessageSquare className="w-4 h-4 shrink-0" />,
    },
    { id: 'profile', label: 'Edit Profile', icon: <User className="w-4 h-4 shrink-0" /> },
    {
      id: 'settings',
      label: 'Privacy & Settings',
      icon: <Settings className="w-4 h-4 shrink-0" />,
    },
  ];

  const secondaryNavItems: Array<{
    id: DashboardTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: 'likes',
      label: 'Received Likes',
      icon: <Heart className="w-4 h-4 shrink-0" />,
      count: data?.receivedLikes.length,
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4 shrink-0" />,
      count: unreadNotifications > 0 ? unreadNotifications : undefined,
    },
  ];

  const inputClass =
    'w-full px-3.5 py-2 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-sm text-[#282522] focus:outline-none focus:border-[#4A9FC4] focus:bg-[#FFFFFF]';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E9DDC9] pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#5C4033]">
            Creator Workspace
          </h1>
          <p className="text-sm text-[#8B6B4F] mt-0.5">
            {user.profile.fullName}
            {user.profile.collegeName ? ` · ${user.profile.collegeName}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="px-4 py-2 rounded-lg border border-[#4A9FC4] bg-[#87CEEB]/20 text-xs font-semibold text-[#5C4033]"
            >
              Open Admin Panel
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/publish')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold hover:bg-[#4A3329]"
          >
            <Plus className="w-4 h-4 text-[#87CEEB]" />
            <span>Publish New Project</span>
          </button>
        </div>
      </div>

      {!user.emailVerified && (
        <div className="px-4 py-3 rounded-lg bg-[#87CEEB]/20 border border-[#4A9FC4] flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#5C4033]">
          <span>Your email address ({user.email}) is not yet verified.</span>
          <button
            type="button"
            onClick={handleVerifyEmail}
            className="px-3 py-1.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold"
          >
            Verify Email Now
          </button>
        </div>
      )}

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Vertical Profile & Workspace Navigation (clean vertical menu on both mobile & desktop) */}
        <aside className="lg:col-span-3 min-w-0 w-full bg-[#FFFFFF] border border-[#E9DDC9] rounded-2xl p-2.5 flex flex-col gap-1">
          {primaryNavItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-4 py-2.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#5C4033] text-[#F7F3EB] font-semibold'
                    : 'text-[#282522] hover:bg-[#F7F3EB]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className={active ? 'text-[#F7F3EB]' : 'text-[#5C4033]'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums ${
                      active
                        ? 'bg-[#F7F3EB]/20 text-[#F7F3EB]'
                        : 'bg-[#F7F3EB] text-[#5C4033]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="my-1 border-t border-[#E9DDC9]/70" />

          {secondaryNavItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-4 py-2.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#5C4033] text-[#F7F3EB] font-semibold'
                    : 'text-[#282522] hover:bg-[#F7F3EB]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className={active ? 'text-[#F7F3EB]' : 'text-[#5C4033]'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-semibold tabular-nums ${
                      active
                        ? 'bg-[#F7F3EB]/20 text-[#F7F3EB]'
                        : 'bg-[#F7F3EB] text-[#5C4033]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}

          <div className="my-1 border-t border-[#E9DDC9]/70" />

          <button
            type="button"
            onClick={async () => {
              await logout();
              onNavigate('/logged-out');
            }}
            className="w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-medium text-[#8B6B4F] hover:bg-[#F7F3EB] whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </aside>

        {/* Tab Body */}
        <div className="lg:col-span-9 min-w-0 w-full space-y-6">
          {loading ? (
            <LegoEngineerLoader
              message="Loading creator workspace..."
              submessage="Syncing your projects, drafts, likes, and private remarks."
            />
          ) : (
            <>
              {tab === 'overview' && data && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-5 flex items-center justify-between gap-4 min-w-0">
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8B6B4F]">
                          Published Innovations
                        </div>
                        <div className="font-display text-3xl font-bold text-[#282522] mt-1.5 tabular-nums">
                          {data.overview.totalPublished}
                        </div>
                      </div>
                      <Layers className="w-5 h-5 text-[#8B6B4F] shrink-0" />
                    </div>

                    <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8B6B4F]">
                          Received Stars (Likes)
                        </div>
                        <div className="font-display text-3xl font-bold text-[#DC2626] mt-1.5 tabular-nums">
                          {data.overview.totalLikesReceived}
                        </div>
                      </div>
                      <Heart className="w-5 h-5 text-[#F87171] shrink-0" />
                    </div>

                    <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-5 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8B6B4F]">
                          Private Recommendations
                        </div>
                        <div className="font-display text-3xl font-bold text-[#4A9FC4] mt-1.5 tabular-nums">
                          {data.overview.totalRecommendationsReceived}
                        </div>
                      </div>
                      <MessageSquare className="w-5 h-5 text-[#4A9FC4] shrink-0" />
                    </div>
                  </div>

                  {data.overview.mostAppreciatedProject && (
                    <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#4A9FC4]">
                          Most Appreciated Project
                        </p>
                        <h2 className="font-display text-lg font-bold text-[#5C4033] mt-1">
                          {data.overview.mostAppreciatedProject.title}
                        </h2>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-[#5C4033] tabular-nums">
                          {data.overview.mostAppreciatedProject.likesCount} likes
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(`/projects/${data.overview.mostAppreciatedProject!.id}`)
                          }
                          className="px-3.5 py-2 rounded-lg border border-[#E9DDC9] text-xs font-semibold text-[#5C4033] hover:border-[#4A9FC4]"
                        >
                          Open
                        </button>
                      </div>
                    </div>
                  )}

                  {data.myProjects.length === 0 && data.draftProjects.length === 0 && (
                    <LegoStateIllustration
                      kind="empty-dashboard"
                      action={
                        <button
                          type="button"
                          onClick={() => onNavigate('/publish')}
                          className="px-5 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold"
                        >
                          Publish Your First Innovation
                        </button>
                      }
                    />
                  )}
                </div>
              )}

              {tab === 'profile' && (
                <form
                  onSubmit={handleSaveProfile}
                  className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-[#E9DDC9] pb-4">
                    <h2 className="font-display text-xl font-bold text-[#5C4033]">
                      Student Profile
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/profile/${user.id}`)}
                      className="text-xs font-semibold text-[#4A9FC4] hover:underline"
                    >
                      View Public Profile
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={fullName}
                        className="w-16 h-16 rounded-full object-cover border border-[#E9DDC9]"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-[#5C4033] text-[#F7F3EB] flex items-center justify-center font-display text-xl font-bold">
                        {fullName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E9DDC9] text-xs font-semibold text-[#5C4033] hover:border-[#4A9FC4]">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleAvatarUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="dp-name" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Full Name *
                      </label>
                      <input
                        id="dp-name"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="dp-roll" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Roll Number
                      </label>
                      <input
                        id="dp-roll"
                        value={rollNumber}
                        onChange={(e) => setRollNumber(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="dp-col" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        College Name
                      </label>
                      <input
                        id="dp-col"
                        value={collegeName}
                        onChange={(e) => setCollegeName(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="dp-dept" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Department
                      </label>
                      <input
                        id="dp-dept"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="dp-mob" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Mobile Number
                      </label>
                      <input
                        id="dp-mob"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="dp-li" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        LinkedIn URL
                      </label>
                      <input
                        id="dp-li"
                        type="url"
                        value={linkedinUrl}
                        onChange={(e) => setLinkedinUrl(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="dp-gh" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        GitHub URL
                      </label>
                      <input
                        id="dp-gh"
                        type="url"
                        value={githubUrl}
                        onChange={(e) => setGithubUrl(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="dp-pf" className="block text-xs font-semibold text-[#5C4033] mb-1">
                        Portfolio URL
                      </label>
                      <input
                        id="dp-pf"
                        type="url"
                        value={portfolioUrl}
                        onChange={(e) => setPortfolioUrl(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="dp-bio" className="block text-xs font-semibold text-[#5C4033] mb-1">
                      Short Bio
                    </label>
                    <textarea
                      id="dp-bio"
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-5 py-2.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile'}
                  </button>
                </form>
              )}

              {tab === 'projects' && data && (
                <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#5C4033]">
                    My Published Projects
                  </h2>
                  {data.myProjects.length === 0 ? (
                    <LegoStateIllustration
                      kind="no-projects"
                      action={
                        <button
                          type="button"
                          onClick={() => onNavigate('/publish')}
                          className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold"
                        >
                          Publish Innovation
                        </button>
                      }
                    />
                  ) : (
                    <div className="divide-y divide-[#E9DDC9]">
                      {data.myProjects.map((p) => (
                        <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onNavigate(`/projects/${p.id}`)}
                              className="font-display font-bold text-[#5C4033] hover:text-[#4A9FC4] text-left break-words max-w-full"
                            >
                              {p.title}
                            </button>
                            <p className="text-xs text-[#8B6B4F] mt-0.5 tabular-nums">
                              {p.categoryName} · {p.likesCount} likes ·{' '}
                              {formatShortDate(p.publishedAt)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onNavigate(`/publish?edit=${p.id}`)}
                              className="px-3 py-1.5 rounded-lg border border-[#E9DDC9] text-xs font-semibold text-[#5C4033] hover:border-[#4A9FC4]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(p.id)}
                              className="p-2 rounded-lg border border-[#E9DDC9] text-[#8B6B4F] hover:text-[#5C4033]"
                              aria-label={`Delete ${p.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'drafts' && data && (
                <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#5C4033]">
                    Draft Projects
                  </h2>
                  {data.draftProjects.length === 0 ? (
                    <LegoStateIllustration
                      kind="no-projects"
                      title="No saved drafts"
                    />
                  ) : (
                    <div className="divide-y divide-[#E9DDC9]">
                      {data.draftProjects.map((p) => (
                        <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="font-display font-bold text-[#5C4033] break-words">{p.title}</div>
                            <p className="text-xs text-[#8B6B4F]">{p.categoryName}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onNavigate(`/publish?edit=${p.id}`)}
                              className="px-3.5 py-1.5 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold whitespace-nowrap"
                            >
                              Continue Editing
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProject(p.id)}
                              className="p-2 rounded-lg border border-[#E9DDC9] text-[#8B6B4F]"
                              aria-label={`Delete draft ${p.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'saved' && data && (
                <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#5C4033]">
                    Saved Projects
                  </h2>
                  {data.savedProjects.length === 0 ? (
                    <LegoStateIllustration kind="no-saved" />
                  ) : (
                    <div className="divide-y divide-[#E9DDC9]">
                      {data.savedProjects.map((p) => (
                        <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onNavigate(`/projects/${p.id}`)}
                              className="font-display font-bold text-[#5C4033] hover:text-[#4A9FC4] text-left break-words max-w-full"
                            >
                              {p.title}
                            </button>
                            <p className="text-xs text-[#8B6B4F] break-words">
                              {p.authorName} · {p.authorCollege} · {p.categoryName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate(`/projects/${p.id}`)}
                            className="px-3 py-1.5 rounded-lg border border-[#E9DDC9] text-xs font-semibold text-[#5C4033] self-start sm:self-center shrink-0"
                          >
                            Open
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'likes' && data && (
                <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#5C4033]">
                    Received Likes
                  </h2>
                  {data.receivedLikes.length === 0 ? (
                    <LegoStateIllustration kind="no-projects" title="No likes received yet" />
                  ) : (
                    <div className="divide-y divide-[#E9DDC9]">
                      {data.receivedLikes.map((l, i) => (
                        <div key={i} className="py-3.5 flex items-center justify-between gap-3 text-sm">
                          <div>
                            <span className="font-semibold text-[#5C4033]">{l.likerName}</span>
                            {l.likerCollege && (
                              <span className="text-[#8B6B4F]"> ({l.likerCollege})</span>
                            )}{' '}
                            appreciated{' '}
                            <button
                              type="button"
                              onClick={() => onNavigate(`/projects/${l.projectId}`)}
                              className="font-semibold text-[#4A9FC4] hover:underline"
                            >
                              {l.projectTitle}
                            </button>
                          </div>
                          <span className="text-xs text-[#8B6B4F] shrink-0">
                            {formatShortDate(l.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'recommendations' && data && (
                <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#5C4033]">
                      Private Recommendations Received
                    </h2>
                    <p className="text-xs text-[#8B6B4F] mt-0.5">
                      These remarks are visible only to you and platform moderators.
                    </p>
                  </div>
                  {data.receivedRecommendations.length === 0 ? (
                    <LegoStateIllustration kind="no-recommendations" />
                  ) : (
                    <div className="divide-y divide-[#E9DDC9]">
                      {data.receivedRecommendations.map((rec) => (
                        <div key={rec.id} className="py-4 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8B6B4F]">
                            <div className="min-w-0 break-words">
                              <span className="font-semibold text-[#5C4033]">{rec.senderName}</span>
                              {rec.senderCollege && <span> · {rec.senderCollege}</span>}
                              <span> on </span>
                              <button
                                type="button"
                                onClick={() => onNavigate(`/projects/${rec.projectId}`)}
                                className="font-semibold text-[#4A9FC4] hover:underline break-words text-left"
                              >
                                {rec.projectTitle}
                              </button>
                            </div>
                            <span className="shrink-0">{formatShortDate(rec.createdAt)}</span>
                          </div>
                          <p className="text-sm text-[#282522] leading-relaxed break-words">{rec.remark}</p>
                          {!rec.isReported ? (
                            <button
                              type="button"
                              onClick={() => handleReportRecommendation(rec.id)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8B6B4F] hover:text-[#5C4033]"
                            >
                              <Flag className="w-3 h-3" />
                              <span>Report Inappropriate Remark</span>
                            </button>
                          ) : (
                            <span className="text-[11px] font-medium text-[#4A9FC4]">
                              Reported for moderation review
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'notifications' && (
                <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#5C4033]">
                      Notifications
                    </h2>
                    {notifs.some((n) => !n.isRead) && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A9FC4] hover:underline"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Mark All Read</span>
                      </button>
                    )}
                  </div>
                  {notifs.length === 0 ? (
                    <LegoStateIllustration kind="no-notifications" />
                  ) : (
                    <div className="divide-y divide-[#E9DDC9]">
                      {notifs.map((n) => (
                        <div
                          key={n.id}
                          className={`py-4 flex items-start justify-between gap-4 ${
                            n.isRead ? 'opacity-70' : ''
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-sm text-[#5C4033]">
                                {n.title}
                              </span>
                              {!n.isRead && (
                                <span className="text-[10px] font-bold uppercase text-[#4A9FC4]">
                                  New
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#282522]/85">{n.message}</p>
                            <div className="flex items-center gap-3 text-[11px] text-[#8B6B4F]">
                              <span>{formatShortDate(n.createdAt)}</span>
                              {n.relatedProjectId && (
                                <button
                                  type="button"
                                  onClick={() => onNavigate(`/projects/${n.relatedProjectId}`)}
                                  className="text-[#4A9FC4] font-semibold hover:underline"
                                >
                                  View Project
                                </button>
                              )}
                            </div>
                          </div>
                          {!n.isRead && (
                            <button
                              type="button"
                              onClick={() => handleMarkNotificationRead(n.id)}
                              className="px-2.5 py-1 rounded border border-[#E9DDC9] text-[11px] font-semibold text-[#5C4033] shrink-0"
                            >
                              Mark Read
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'settings' && (
                <div className="space-y-6">
                  {/* Privacy Controls */}
                  <form
                    onSubmit={handleSaveProfile}
                    className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4"
                  >
                    <h2 className="font-display text-xl font-bold text-[#5C4033]">
                      Profile Visibility &amp; Privacy
                    </h2>
                    <p className="text-xs text-[#8B6B4F]">
                      Control which personal contact details are visible on your public profile and
                      project pages.
                    </p>
                    <div className="space-y-3 pt-1">
                      <label className="flex items-center justify-between p-3 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] cursor-pointer">
                        <span className="text-sm font-medium text-[#5C4033]">
                          Show Email Address publicly
                        </span>
                        <input
                          type="checkbox"
                          checked={showEmail}
                          onChange={(e) => setShowEmail(e.target.checked)}
                          className="accent-[#5C4033] w-4 h-4"
                        />
                      </label>
                      <label className="flex items-center justify-between p-3 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] cursor-pointer">
                        <span className="text-sm font-medium text-[#5C4033]">
                          Show Mobile Number publicly
                        </span>
                        <input
                          type="checkbox"
                          checked={showMobile}
                          onChange={(e) => setShowMobile(e.target.checked)}
                          className="accent-[#5C4033] w-4 h-4"
                        />
                      </label>
                      <label className="flex items-center justify-between p-3 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] cursor-pointer">
                        <span className="text-sm font-medium text-[#5C4033]">
                          Show Roll Number publicly
                        </span>
                        <input
                          type="checkbox"
                          checked={showRollNumber}
                          onChange={(e) => setShowRollNumber(e.target.checked)}
                          className="accent-[#5C4033] w-4 h-4"
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-5 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-xs font-semibold"
                    >
                      Save Privacy Preferences
                    </button>
                  </form>

                  {/* Password Security */}
                  <form
                    onSubmit={handleChangePassword}
                    className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 space-y-4"
                  >
                    <h2 className="font-display text-xl font-bold text-[#5C4033]">
                      Update Password
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="password"
                        placeholder="Current password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className={inputClass}
                      />
                      <input
                        type="password"
                        required
                        placeholder="New password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className={inputClass}
                      />
                      <input
                        type="password"
                        required
                        placeholder="Confirm new password"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-lg border border-[#5C4033] text-[#5C4033] text-xs font-semibold hover:bg-[#5C4033] hover:text-[#F7F3EB] transition-colors"
                    >
                      Change Password
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
