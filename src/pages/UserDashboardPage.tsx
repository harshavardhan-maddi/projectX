import React, { useState, useEffect } from 'react';
import { useSearchParams, Link, useNavigate, Navigate } from 'react-router-dom';
import { INNOVATOR_AVATARS } from '../types/avatars';
import { AdSlot } from '../components/ads/AdSlot';
import { 
  LayoutDashboard, 
  Layers, 
  FileEdit, 
  Bookmark, 
  Heart, 
  MessageSquare, 
  User as UserIcon, 
  Settings, 
  Bell, 
  Plus, 
  Trash2, 
  Edit, 
  ExternalLink, 
  Lock, 
  Eye, 
  EyeOff, 
  Check, 
  Award
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import { api } from '../services/api';
import { Recommendation, Project } from '../types';
import { ProjectCard } from '../components/project/ProjectCard';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { ChangePasswordCard } from '../components/account/ChangePasswordCard';
import { DeleteAccountCard } from '../components/account/DeleteAccountCard';

export const UserDashboardPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAuthenticated, updateProfile, updatePrivacySettings } = useAuth();
  const { projects, deleteProject, savedProjectIds } = useProjects();
  const navigate = useNavigate();

  const tabParam = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(tabParam);

  useEffect(() => {
    setActiveTab(tabParam);
  }, [tabParam]);

  const switchTab = (tab: string) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Private recommendations received on this user's projects
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  useEffect(() => {
    if (!user) return;
    api.me
      .recommendations()
      .then(setRecommendations)
      .catch(() => setRecommendations([]));
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Profile Form States
  const [bio, setBio] = useState(user?.bio || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl || '');
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolioUrl || '');
  const [avatarUrl, setAvatarUrl] = useState(
    user?.avatarUrl && INNOVATOR_AVATARS.includes(user.avatarUrl) ? user.avatarUrl : INNOVATOR_AVATARS[0],
  );

  // Privacy Settings Form States
  const [showEmail, setShowEmail] = useState(user?.privacySettings.showEmail ?? true);
  const [showMobile, setShowMobile] = useState(user?.privacySettings.showMobile ?? false);
  const [showRollNumber, setShowRollNumber] = useState(user?.privacySettings.showRollNumber ?? true);
  const [privacySaved, setPrivacySaved] = useState(false);

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <LegoEmptyState
          type="empty-dashboard"
          title="Sign in to see your dashboard"
          description="Manage your projects and see the stars they’ve received."
          actionLabel="Sign in"
          actionLink="/login?redirect=/dashboard"
        />
      </div>
    );
  }

  // Staff accounts have their own consoles
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'college' || user.role === 'department') return <Navigate to="/institution" replace />;

  // Filter projects by this user
  const myProjects = projects.filter(p => p.publisherId === user.id);
  const publishedProjects = myProjects.filter(p => p.status === 'published');
  const draftProjects = myProjects.filter(p => p.status === 'draft');

  // Likes received
  const totalLikes = publishedProjects.reduce((sum, p) => sum + p.likesCount, 0);

  // Most appreciated project
  const mostAppreciatedProject = [...publishedProjects].sort((a, b) => b.likesCount - a.likesCount)[0];

  const unreadRecs = recommendations.filter(r => !r.read).length;

  // Saved Projects
  const savedProjects = projects.filter(p => savedProjectIds.includes(p.id));

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await updateProfile({
      bio: bio.trim(),
      linkedinUrl: linkedinUrl.trim(),
      githubUrl: githubUrl.trim(),
      portfolioUrl: portfolioUrl.trim(),
      avatarUrl,
    });
    alert(result.success ? "Profile information saved successfully!" : result.error || "Failed to save profile");
  };

  const handlePrivacySave = async () => {
    const result = await updatePrivacySettings({
      showEmail,
      showMobile,
      showRollNumber,
    });
    if (!result.success) {
      alert(result.error || "Failed to save privacy settings");
      return;
    }
    setPrivacySaved(true);
    setTimeout(() => setPrivacySaved(false), 2500);
  };

  const markRecAsRead = (id: string) => {
    setRecommendations(prev => prev.map(r => (r.id === id ? { ...r, read: true } : r)));
    api.me.markRecommendationRead(id).catch(() => undefined);
    switchTab('recommendations');
  };

  const handleDeleteProject = async (id: string, title: string) => {
    if (confirm(`Are you sure you want to delete "${title}"? This cannot be undone.`)) {
      try {
        await deleteProject(id);
      } catch (err: any) {
        alert(err.message || "Failed to delete project");
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      
      {/* Top Welcome Card */}
      <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl overflow-hidden bg-soil-200 border-2 border-soil-300 shrink-0">
            <img
              src={user.avatarUrl || '/avatars/innovators/01.svg'}
              alt={user.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-soil-950 font-display">
              Welcome back, {user.name}
            </h1>
            <p className="text-xs text-soil-600 font-medium">
              {user.college} • {user.department}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to={`/profile/${user.id}`}
            className="px-3.5 py-2 rounded-xl border border-soil-300 text-xs font-semibold text-soil-700 hover:bg-soil-50 transition-colors"
          >
            View Public Profile
          </Link>
          <Link
            to="/publish"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-600 text-cream-100 text-xs font-bold hover:bg-sky-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 text-sky-300" />
            <span>Publish Innovation</span>
          </Link>
        </div>
      </div>

      {/* Main Grid: Sidebar Tabs + Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Navigation Sidebar */}
        <div className="lg:col-span-1 space-y-1 bg-white border border-soil-200 rounded-2xl p-3 shadow-subtle h-fit">
          <button
            onClick={() => switchTab('overview')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'overview'
                ? 'bg-sky-600 text-cream-100'
                : 'text-soil-700 hover:bg-soil-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <LayoutDashboard className="w-4 h-4" />
              <span>Overview</span>
            </div>
          </button>

          <button
            onClick={() => switchTab('projects')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'projects'
                ? 'bg-sky-600 text-cream-100'
                : 'text-soil-700 hover:bg-soil-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4" />
              <span>My Projects</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-soil-200/50 text-soil-800">
              {publishedProjects.length}
            </span>
          </button>

          <button
            onClick={() => switchTab('drafts')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'drafts'
                ? 'bg-sky-600 text-cream-100'
                : 'text-soil-700 hover:bg-soil-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <FileEdit className="w-4 h-4" />
              <span>Draft Projects</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-soil-200/50 text-soil-800">
              {draftProjects.length}
            </span>
          </button>

          <button
            onClick={() => switchTab('saved')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'saved'
                ? 'bg-sky-600 text-cream-100'
                : 'text-soil-700 hover:bg-soil-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Bookmark className="w-4 h-4" />
              <span>Saved Projects</span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-soil-200/50 text-soil-800">
              {savedProjects.length}
            </span>
          </button>

          <button
            onClick={() => switchTab('recommendations')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'recommendations'
                ? 'bg-sky-600 text-cream-100'
                : 'text-soil-700 hover:bg-soil-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-4 h-4" />
              <span>Private Feedback</span>
            </div>
            {unreadRecs > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-600 text-white">
                {unreadRecs}
              </span>
            )}
          </button>

          <button
            onClick={() => switchTab('profile')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'profile'
                ? 'bg-sky-600 text-cream-100'
                : 'text-soil-700 hover:bg-soil-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <UserIcon className="w-4 h-4" />
              <span>Edit Profile</span>
            </div>
          </button>

          <button
            onClick={() => switchTab('settings')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
              activeTab === 'settings'
                ? 'bg-sky-600 text-cream-100'
                : 'text-soil-700 hover:bg-soil-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Settings className="w-4 h-4" />
              <span>Privacy & Settings</span>
            </div>
          </button>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-in fade-in">
              {/* Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-soil-200 rounded-2xl p-5 shadow-subtle">
                  <span className="text-xs font-bold uppercase tracking-wider text-soil-500">
                    Published Innovations
                  </span>
                  <div className="flex items-baseline justify-between mt-2">
                    <span className="text-3xl font-bold text-soil-950 font-display">
                      {publishedProjects.length}
                    </span>
                    <Layers className="w-5 h-5 text-soil-400" />
                  </div>
                </div>

                <div className="bg-white border border-soil-200 rounded-2xl p-5 shadow-subtle">
                  <span className="text-xs font-bold uppercase tracking-wider text-soil-500">
                    Received Stars (Likes)
                  </span>
                  <div className="flex items-baseline justify-between mt-2">
                    <span className="text-3xl font-bold text-red-600 font-display">
                      {totalLikes}
                    </span>
                    <Heart className="w-5 h-5 text-red-400 fill-red-100" />
                  </div>
                </div>

                <div className="bg-white border border-soil-200 rounded-2xl p-5 shadow-subtle">
                  <span className="text-xs font-bold uppercase tracking-wider text-soil-500">
                    Private Recommendations
                  </span>
                  <div className="flex items-baseline justify-between mt-2">
                    <span className="text-3xl font-bold text-sky-700 font-display">
                      {recommendations.length}
                    </span>
                    <MessageSquare className="w-5 h-5 text-sky-400" />
                  </div>
                </div>
              </div>

              {/* Most Appreciated Project Feature */}
              {mostAppreciatedProject ? (
                <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 mb-3">
                    <Award className="w-4 h-4 text-amber-600" />
                    <span>Your Most Appreciated Innovation</span>
                  </div>
                  <h3 className="text-lg font-bold text-soil-950 font-display">
                    {mostAppreciatedProject.title}
                  </h3>
                  <p className="text-xs text-soil-600 mt-1 line-clamp-2">
                    {mostAppreciatedProject.shortDescription}
                  </p>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-soil-100 text-xs">
                    <span className="font-semibold text-red-600 flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 fill-red-600" />
                      {mostAppreciatedProject.likesCount} Stars
                    </span>
                    <Link
                      to={`/project/${mostAppreciatedProject.id}`}
                      className="text-soil-800 font-bold hover:text-sky-700"
                    >
                      View Project Page →
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-soil-200 rounded-2xl p-8">
                  <LegoEmptyState
                    type="no-projects"
                    title="No projects yet"
                    description="Publish your first project to get started."
                    actionLabel="Publish a project"
                    actionLink="/publish"
                  />
                </div>
              )}

              {/* Recent Published Projects List */}
              {publishedProjects.length > 0 && (
                <div className="bg-white border border-soil-200 rounded-2xl p-6 shadow-subtle">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-soil-900 font-display">
                      Recent Published Innovations
                    </h3>
                    <button
                      onClick={() => switchTab('projects')}
                      className="text-xs font-semibold text-sky-700 hover:underline"
                    >
                      Manage All ({publishedProjects.length}) →
                    </button>
                  </div>

                  <div className="space-y-3">
                    {publishedProjects.slice(0, 3).map((p) => (
                      <div key={p.id} className="p-3.5 rounded-xl border border-soil-200 bg-[#FAFAFA] flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <Link to={`/project/${p.id}`} className="font-bold text-soil-900 hover:text-sky-700 truncate block">
                            {p.title}
                          </Link>
                          <span className="text-soil-500 text-[11px]">{p.category} • {p.likesCount} Stars</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Link to={`/edit/${p.id}`} className="p-1.5 bg-white border border-soil-200 rounded-md hover:bg-soil-100">
                            <Edit className="w-3.5 h-3.5 text-soil-700" />
                          </Link>
                          <Link to={`/project/${p.id}`} className="p-1.5 bg-white border border-soil-200 rounded-md hover:bg-soil-100">
                            <ExternalLink className="w-3.5 h-3.5 text-soil-700" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: MY PROJECTS */}
          {activeTab === 'projects' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-lg font-bold text-soil-950 font-display">
                  Manage Published Innovations ({publishedProjects.length})
                </h2>
                <Link
                  to="/publish"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 text-cream-100 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5 text-sky-300" />
                  <span>New Project</span>
                </Link>
              </div>

              {publishedProjects.length === 0 ? (
                <div className="bg-white border border-soil-200 rounded-2xl p-8">
                  <LegoEmptyState
                    type="no-projects"
                    actionLabel="Publish a Project"
                    actionLink="/publish"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {publishedProjects.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white border border-soil-200 rounded-xl p-5 shadow-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-soil-100 text-soil-800">
                            {p.category}
                          </span>
                          <span className="text-xs text-red-600 font-semibold flex items-center gap-1">
                            <Heart className="w-3 h-3 fill-red-600" />
                            {p.likesCount}
                          </span>
                        </div>
                        <Link to={`/project/${p.id}`} className="font-bold text-sm text-soil-950 hover:text-sky-700 block truncate">
                          {p.title}
                        </Link>
                        <p className="text-xs text-soil-500 mt-0.5 line-clamp-1">{p.shortDescription}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                        <Link
                          to={`/project/${p.id}`}
                          className="px-3 py-1.5 rounded-lg border border-soil-200 text-xs font-semibold text-soil-700 hover:bg-soil-50"
                        >
                          View
                        </Link>
                        <Link
                          to={`/edit/${p.id}`}
                          className="px-3 py-1.5 rounded-lg border border-soil-200 text-xs font-semibold text-soil-700 hover:bg-soil-50 flex items-center gap-1"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Link>
                        <button
                          onClick={() => handleDeleteProject(p.id, p.title)}
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs"
                          title="Delete project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DRAFT PROJECTS */}
          {activeTab === 'drafts' && (
            <div className="space-y-4 animate-in fade-in">
              <h2 className="text-lg font-bold text-soil-950 font-display">
                Draft Projects ({draftProjects.length})
              </h2>

              {draftProjects.length === 0 ? (
                <div className="bg-white border border-soil-200 rounded-2xl p-8">
                  <LegoEmptyState
                    type="empty-dashboard"
                    title="No drafts"
                    description="You don't have any unpublished drafts right now."
                    actionLabel="Start a draft"
                    actionLink="/publish"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {draftProjects.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white border border-soil-200 rounded-xl p-5 shadow-subtle flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-900 mb-1 inline-block">
                          Draft
                        </span>
                        <h3 className="font-bold text-sm text-soil-950 truncate">{p.title}</h3>
                        <p className="text-xs text-soil-500 mt-0.5 line-clamp-1">{p.shortDescription}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          to={`/edit/${p.id}`}
                          className="px-3.5 py-1.5 rounded-lg bg-sky-600 text-cream-100 text-xs font-semibold hover:bg-sky-700"
                        >
                          Continue Editing
                        </Link>
                        <button
                          onClick={() => handleDeleteProject(p.id, p.title)}
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: SAVED PROJECTS */}
          {activeTab === 'saved' && (
            <div className="space-y-4 animate-in fade-in">
              <h2 className="text-lg font-bold text-soil-950 font-display">
                Saved Projects ({savedProjects.length})
              </h2>

              {savedProjects.length === 0 ? (
                <div className="bg-white border border-soil-200 rounded-2xl p-8">
                  <LegoEmptyState
                    type="no-saved-projects"
                    actionLabel="Explore projects"
                    actionLink="/"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {savedProjects.map((p) => (
                    <ProjectCard key={p.id} project={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: PRIVATE RECOMMENDATIONS DASHBOARD */}
          {activeTab === 'recommendations' && (
            <div className="space-y-4 animate-in fade-in">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-soil-950 font-display">
                    Private Recommendations & Peer Remarks
                  </h2>
                  <p className="text-xs text-soil-500">
                    Strictly confidential technical suggestions and collaboration requests sent to you.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-soil-700 font-semibold bg-soil-100 px-2.5 py-1 rounded-md">
                  <Lock className="w-3.5 h-3.5 text-soil-600" />
                  <span>Private to You</span>
                </div>
              </div>

              {recommendations.length === 0 ? (
                <div className="bg-white border border-soil-200 rounded-2xl p-8">
                  <LegoEmptyState
                    type="no-recommendations"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  {recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className={`bg-white border rounded-xl p-5 shadow-subtle transition-colors ${
                        rec.read ? 'border-soil-200' : 'border-sky-300 bg-sky-50/20'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-soil-100 text-soil-800">
                            {rec.category}
                          </span>
                          {!rec.read && (
                            <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                          )}
                          <span className="text-xs font-semibold text-soil-900">
                            Re: "{rec.projectTitle}"
                          </span>
                        </div>

                        <span className="text-[11px] text-soil-400">
                          {new Date(rec.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <h4 className="font-bold text-sm text-soil-950 mb-1">{rec.subject}</h4>
                      <p className="text-xs text-soil-700 leading-relaxed whitespace-pre-line bg-[#FAFAFA] p-3 rounded-lg border border-soil-200/80 mb-3">
                        {rec.content}
                      </p>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-soil-100 text-soil-500">
                        <div className="flex items-center gap-2">
                          <span>From:</span>
                          <Link to={`/profile/${rec.senderId}`} className="font-semibold text-soil-800 hover:text-sky-700">
                            {rec.senderName} ({rec.senderCollege.split(',')[0]})
                          </Link>
                        </div>

                        {!rec.read && (
                          <button
                            onClick={() => markRecAsRead(rec.id)}
                            className="text-xs font-semibold text-sky-700 hover:underline"
                          >
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 6: EDIT PROFILE */}
          {activeTab === 'profile' && (
            <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle animate-in fade-in space-y-6">
              <h2 className="text-lg font-bold text-soil-950 font-display border-b border-soil-100 pb-2">
                Public Profile Details
              </h2>

              <form onSubmit={handleProfileSave} className="space-y-4 text-xs">
                <fieldset>
                  <legend className="block font-bold uppercase tracking-wider text-soil-700 mb-2">
                    Choose your avatar
                  </legend>
                  <div className="flex flex-col sm:flex-row gap-4 sm:items-start">
                    <img
                      src={avatarUrl}
                      alt="Your selected avatar"
                      className="w-20 h-20 rounded-2xl border-2 border-sky-500 shadow-sm shrink-0"
                    />
                    <div role="radiogroup" aria-label="Avatars" className="grid grid-cols-6 sm:grid-cols-8 gap-2 flex-1">
                      {INNOVATOR_AVATARS.map((src, i) => {
                        const selected = src === avatarUrl;
                        return (
                          <button
                            key={src}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            aria-label={`Avatar ${i + 1}`}
                            onClick={() => setAvatarUrl(src)}
                            className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all ${
                              selected
                                ? 'border-sky-500 ring-2 ring-sky-200 scale-105'
                                : 'border-transparent hover:border-soil-300 hover:scale-105'
                            }`}
                          >
                            <img src={src} alt="" loading="lazy" className="w-full h-full" />
                            {selected && (
                              <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-sky-600 text-white text-[10px] leading-4 font-bold">
                                ✓
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <p className="text-[11px] text-soil-500 mt-2">Pick one, then press Save Profile Changes below.</p>
                </fieldset>

                <div>
                  <label className="block font-bold uppercase tracking-wider text-soil-700 mb-1">
                    Short Bio (Innovator Statement)
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900 resize-none leading-relaxed"
                  ></textarea>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold uppercase tracking-wider text-soil-700 mb-1">
                      LinkedIn URL
                    </label>
                    <input
                      type="url"
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                      className="w-full bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold uppercase tracking-wider text-soil-700 mb-1">
                      GitHub URL <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://github.com/your-username"
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                      className="w-full bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                    />
                  </div>

                  <div>
                    <label className="block font-bold uppercase tracking-wider text-soil-700 mb-1">
                      Portfolio URL
                    </label>
                    <input
                      type="url"
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                      className="w-full bg-[#FAFAFA] border border-soil-200 rounded-lg p-2.5 text-soil-900"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-sky-600 text-cream-100 rounded-lg font-bold hover:bg-sky-700 transition-colors shadow-sm"
                  >
                    Save Profile Changes
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* TAB 7: PRIVACY & SETTINGS */}
          {activeTab === 'settings' && (
            <div className="bg-white border border-soil-200 rounded-2xl p-6 md:p-8 shadow-subtle animate-in fade-in space-y-6">
              <div>
                <h2 className="text-lg font-bold text-soil-950 font-display">
                  Profile Privacy Controls
                </h2>
                <p className="text-xs text-soil-500 mt-0.5">
                  Decide what information is publicly visible on your student profile page.
                </p>
              </div>

              {privacySaved && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>Privacy settings updated successfully.</span>
                </div>
              )}

              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between p-4 rounded-xl border border-soil-200 bg-[#FAFAFA]">
                  <div>
                    <p className="font-bold text-soil-900">Show Email ID</p>
                    <p className="text-soil-500 text-[11px]">Allow verified peers to view your academic email address.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showEmail}
                    onChange={(e) => setShowEmail(e.target.checked)}
                    className="w-4 h-4 accent-soil-700 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl border border-soil-200 bg-[#FAFAFA]">
                  <div>
                    <p className="font-bold text-soil-900">Show Mobile Number</p>
                    <p className="text-soil-500 text-[11px]">Allow students to view your phone number for project inquiries.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showMobile}
                    onChange={(e) => setShowMobile(e.target.checked)}
                    className="w-4 h-4 accent-soil-700 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl border border-soil-200 bg-[#FAFAFA]">
                  <div>
                    <p className="font-bold text-soil-900">Show Roll Number</p>
                    <p className="text-soil-500 text-[11px]">Display your official university roll number on your profile.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showRollNumber}
                    onChange={(e) => setShowRollNumber(e.target.checked)}
                    className="w-4 h-4 accent-soil-700 rounded cursor-pointer"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={handlePrivacySave}
                  className="px-5 py-2.5 bg-sky-600 text-cream-100 rounded-lg font-bold hover:bg-sky-700 transition-colors shadow-sm"
                >
                  Update Privacy Preferences
                </button>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="mt-6 space-y-6">
              <ChangePasswordCard />
              <DeleteAccountCard />
            </div>
          )}

        </div>

      </div>

      <AdSlot placement="dashboard" />
    </div>
  );
};
