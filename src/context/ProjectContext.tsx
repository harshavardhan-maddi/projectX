import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode, useMemo } from 'react';
import { Project, ProjectCategory, ProjectInput, FilterOptions, Recommendation, ProjectReport } from '../types';
import { api, type NewProject } from '../services/api';
import { useAuth } from './AuthContext';

interface ProjectContextType {
  projects: Project[];
  categories: ProjectCategory[];
  /** True while the project list is being fetched. */
  loading: boolean;
  /** Set when the list could not be loaded (e.g. server offline). */
  loadError: string | null;
  filters: FilterOptions;
  setFilter: <K extends keyof FilterOptions>(key: K, value: FilterOptions[K]) => void;
  clearFilters: () => void;
  filteredProjects: Project[];
  trendingProjects: Project[];
  mostAppreciatedProjects: Project[];
  recentlyPublishedProjects: Project[];
  savedProjectIds: string[];
  getProject: (id: string) => Project | undefined;
  likeProject: (id: string) => Promise<{ liked: boolean; totalLikes: number }>;
  isLikedByUser: (id: string) => boolean;
  saveProject: (id: string) => Promise<boolean>;
  isSavedByUser: (id: string) => boolean;
  createProject: (project: NewProject) => Promise<Project>;
  updateProject: (id: string, changes: Partial<ProjectInput> & { status?: 'published' | 'draft' }) => Promise<Project>;
  deleteProject: (id: string) => Promise<boolean>;
  submitRecommendation: (rec: {
    projectId: string;
    subject: string;
    content: string;
    category: Recommendation['category'];
  }) => Promise<Recommendation>;
  submitReport: (report: { projectId: string; reason: string; details: string }) => Promise<ProjectReport>;
  adminModerateProject: (id: string, status: Project['status']) => Promise<void>;
  adminToggleFeatured: (id: string) => Promise<void>;
  addCategory: (name: string) => Promise<void>;
  removeCategory: (name: string) => Promise<void>;
  refreshProjects: () => Promise<void>;
}

const defaultFilters: FilterOptions = {
  searchQuery: '',
  category: 'All',
  college: 'All',
  department: 'All',
  technology: 'All',
  projectType: 'all',
  sortBy: 'most_liked',
};

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user, isAdmin } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterOptions>(defaultFilters);

  const refreshProjects = useCallback(async () => {
    try {
      const [list, cats, likes, saved] = await Promise.all([
        api.projects.list(),
        api.categories.list(),
        user ? api.me.likes() : Promise.resolve([] as string[]),
        user ? api.me.saved() : Promise.resolve([] as string[]),
      ]);
      setProjects(list);
      setCategories(cats);
      setLikedIds(new Set(likes));
      setSavedIds(saved);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.role]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reload whenever the signed-in user changes (drafts, likes and saves differ per user)
  useEffect(() => {
    refreshProjects();
  }, [refreshProjects]);

  const replaceProject = (updated: Project) =>
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  const setFilter = <K extends keyof FilterOptions>(key: K, value: FilterOptions[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => setFilters(defaultFilters);

  const getProject = (id: string) => projects.find((p) => p.id === id);

  const isLikedByUser = (id: string) => Boolean(user) && likedIds.has(id);
  const isSavedByUser = (id: string) => Boolean(user) && savedIds.includes(id);

  const likeProject = async (id: string) => {
    if (!user) throw new Error('Authentication required to like projects');
    const result = await api.projects.like(id);
    setLikedIds((prev) => {
      const next = new Set(prev);
      if (result.liked) next.add(id);
      else next.delete(id);
      return next;
    });
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, likesCount: result.totalLikes } : p)));
    return result;
  };

  const saveProject = async (id: string) => {
    if (!user) throw new Error('Authentication required to save projects');
    const { saved } = await api.projects.save(id);
    setSavedIds((prev) => (saved ? [id, ...prev.filter((x) => x !== id)] : prev.filter((x) => x !== id)));
    return saved;
  };

  const createProject = async (projectData: NewProject) => {
    if (!user) throw new Error('Authentication required to publish a project');
    const created = await api.projects.create(projectData);
    setProjects((prev) => [created, ...prev]);
    return created;
  };

  const updateProject = async (id: string, changes: Partial<ProjectInput> & { status?: 'published' | 'draft' }) => {
    if (!user) throw new Error('Authentication required');
    const updated = await api.projects.update(id, changes);
    replaceProject(updated);
    return updated;
  };

  const deleteProject = async (id: string) => {
    if (!user) throw new Error('Authentication required');
    await api.projects.remove(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setSavedIds((prev) => prev.filter((x) => x !== id));
    return true;
  };

  const submitRecommendation: ProjectContextType['submitRecommendation'] = async (rec) => {
    if (!user) throw new Error('Authentication required');
    const { projectId, ...body } = rec;
    return api.projects.recommend(projectId, body);
  };

  const submitReport: ProjectContextType['submitReport'] = async (report) => {
    if (!user) throw new Error('Authentication required to submit reports');
    const { projectId, ...body } = report;
    return api.projects.report(projectId, body);
  };

  const adminModerateProject = async (id: string, status: Project['status']) => {
    if (!isAdmin) throw new Error('Admin rights required');
    replaceProject(await api.admin.updateProject(id, { status }));
  };

  const adminToggleFeatured = async (id: string) => {
    if (!isAdmin) throw new Error('Admin rights required');
    const current = getProject(id);
    if (!current) return;
    replaceProject(await api.admin.updateProject(id, { featured: !current.featured }));
  };

  const addCategory = async (name: string) => {
    await api.categories.add(name);
    setCategories(await api.categories.list());
  };

  const removeCategory = async (name: string) => {
    await api.categories.remove(name);
    setCategories(await api.categories.list());
  };

  // Filter and sort (client-side; the server already limits what this user may see)
  const filteredProjects = useMemo(() => {
    return projects
      .filter((project) => {
        if (project.status !== 'published') {
          const isOwner = user && project.publisherId === user.id;
          if (!isOwner && !isAdmin) return false;
        }

        if (filters.searchQuery.trim()) {
          const query = filters.searchQuery.toLowerCase();
          const matchesTitle = project.title.toLowerCase().includes(query);
          const matchesDesc =
            project.shortDescription.toLowerCase().includes(query) ||
            project.detailedDescription.toLowerCase().includes(query);
          const matchesTech = project.technologies.some((t) => t.toLowerCase().includes(query));
          const matchesPublisher = project.publisherName.toLowerCase().includes(query);
          const matchesCollege = project.publisherCollege.toLowerCase().includes(query);
          const matchesTeam = project.teamMembers?.some((m) => m.name.toLowerCase().includes(query));
          if (!matchesTitle && !matchesDesc && !matchesTech && !matchesPublisher && !matchesCollege && !matchesTeam) {
            return false;
          }
        }

        if (filters.category !== 'All' && project.category !== filters.category) return false;
        if (filters.college !== 'All' && project.publisherCollege !== filters.college) return false;
        if (filters.department !== 'All' && project.publisherDepartment !== filters.department) return false;
        if (filters.technology !== 'All' && !project.technologies.includes(filters.technology)) return false;
        if (filters.projectType === 'team' && !project.isTeamProject) return false;
        if (filters.projectType === 'individual' && project.isTeamProject) return false;
        return true;
      })
      .sort((a, b) => {
        if (filters.sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (filters.sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        if (filters.sortBy === 'most_liked' || filters.sortBy === 'most_popular') {
          if (b.likesCount !== a.likesCount) return b.likesCount - a.likesCount;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return 0;
      });
  }, [projects, filters, user, isAdmin]);

  const published = useMemo(() => projects.filter((p) => p.status === 'published'), [projects]);

  const trendingProjects = useMemo(
    () =>
      [...published]
        .sort((a, b) => (b.viewsCount || 0) + b.likesCount * 2 - ((a.viewsCount || 0) + a.likesCount * 2))
        .slice(0, 4),
    [published],
  );

  const mostAppreciatedProjects = useMemo(
    () =>
      [...published]
        .sort((a, b) => {
          if (b.likesCount !== a.likesCount) return b.likesCount - a.likesCount;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        })
        .slice(0, 4),
    [published],
  );

  const recentlyPublishedProjects = useMemo(
    () =>
      [...published].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 4),
    [published],
  );

  if (loading) {
    // First load only; later refreshes happen in the background.
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream-100" aria-busy="true">
        <div className="w-10 h-10 rounded-xl bg-sky-600 flex items-center justify-center text-white font-display font-bold text-sm animate-pulse">
          PX
        </div>
      </div>
    );
  }

  return (
    <ProjectContext.Provider
      value={{
        projects,
        categories,
        loading,
        loadError,
        filters,
        setFilter,
        clearFilters,
        filteredProjects,
        trendingProjects,
        mostAppreciatedProjects,
        recentlyPublishedProjects,
        savedProjectIds: savedIds,
        getProject,
        likeProject,
        isLikedByUser,
        saveProject,
        isSavedByUser,
        createProject,
        updateProject,
        deleteProject,
        submitRecommendation,
        submitReport,
        adminModerateProject,
        adminToggleFeatured,
        addCategory,
        removeCategory,
        refreshProjects,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProjects = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjects must be used within a ProjectProvider');
  }
  return context;
};
