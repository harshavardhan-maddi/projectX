import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, RotateCcw, Search, X } from 'lucide-react';
import { LegoEngineerLoader } from '../components/lego/LegoEngineerLoader';
import { LegoStateIllustration } from '../components/lego/LegoStateIllustration';
import { ProjectListingItem } from '../components/ProjectListingItem';
import { useAuth } from '../context/AuthContext';
import { ProjectCategory, PublicProjectCard } from '../types';
import { apiRequest } from '../utils/api';

interface DiscoveryPageProps {
  onNavigate: (path: string) => void;
  focusExplore?: boolean;
}

interface FilterMetadata {
  categories: ProjectCategory[];
  technologies: Array<{ id: number; name: string; slug: string }>;
  colleges: string[];
  departments: string[];
}

export const DiscoveryPage: React.FC<DiscoveryPageProps> = ({
  onNavigate,
  focusExplore = false,
}) => {
  const { user, setIntendedRedirect } = useAuth();

  // Editorial overview lists (real DB data)
  const [allShowcase, setAllShowcase] = useState<PublicProjectCard[]>([]);
  const [filterMeta, setFilterMeta] = useState<FilterMetadata>({
    categories: [],
    technologies: [],
    colleges: [],
    departments: [],
  });

  // Chip & search filter state
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTechs, setSelectedTechs] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState('');
  const [showAllTechChips, setShowAllTechChips] = useState(false);
  const [page, setPage] = useState(1);

  const [filteredProjects, setFilteredProjects] = useState<PublicProjectCard[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingShowcase, setLoadingShowcase] = useState(true);
  const [loadingFiltered, setLoadingFiltered] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  const loadInitialData = useCallback(async () => {
    setLoadingShowcase(true);
    setErrorMsg('');
    try {
      const [metaRes, projRes] = await Promise.all([
        apiRequest<FilterMetadata>('/api/filters'),
        apiRequest<{ projects: PublicProjectCard[] }>('/api/projects?sort=popular&limit=40'),
      ]);
      setFilterMeta(metaRes);
      setAllShowcase(projRes.projects);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load campus innovations.');
    } finally {
      setLoadingShowcase(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const hasActiveFilters = Boolean(
    debouncedSearch.trim() ||
      selectedCategory ||
      selectedTechs.length ||
      selectedType
  );

  const shouldShowFilteredFeed = focusExplore || hasActiveFilters;

  const loadFilteredProjects = useCallback(async () => {
    if (!shouldShowFilteredFeed) return;
    setLoadingFiltered(true);
    try {
      const params = new URLSearchParams();
      if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
      if (selectedCategory) params.set('category', selectedCategory);
      if (selectedTechs.length) params.set('technology', selectedTechs.join(','));
      if (selectedType) params.set('projectType', selectedType);
      params.set('sort', 'popular');
      params.set('page', String(page));
      params.set('limit', '12');

      const res = await apiRequest<{
        projects: PublicProjectCard[];
        pagination: { total: number; totalPages: number };
      }>(`/api/projects?${params.toString()}`);

      setFilteredProjects(res.projects);
      setTotalPages(res.pagination.totalPages);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to fetch projects.');
    } finally {
      setLoadingFiltered(false);
    }
  }, [
    shouldShowFilteredFeed,
    debouncedSearch,
    selectedCategory,
    selectedTechs,
    selectedType,
    page,
  ]);

  useEffect(() => {
    loadFilteredProjects();
  }, [loadFilteredProjects]);

  const handleSelectProject = (projectId: number) => {
    const targetPath = `/projects/${projectId}`;
    if (!user) {
      setIntendedRedirect(targetPath);
      onNavigate(`/auth?redirect=${encodeURIComponent(targetPath)}`);
      return;
    }
    onNavigate(targetPath);
  };

  const handleSelectPublisher = (publisherId: number) => {
    onNavigate(`/profile/${publisherId}`);
  };

  const clearAllFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setSelectedCategory('');
    setSelectedTechs([]);
    setSelectedType('');
    setPage(1);
  };

  const toggleTechFilter = (techName: string) => {
    setPage(1);
    setSelectedTechs((prev) =>
      prev.includes(techName) ? prev.filter((t) => t !== techName) : [...prev, techName]
    );
  };

  const visibleTechChips = useMemo(() => {
    if (showAllTechChips) return filterMeta.technologies;
    const base = filterMeta.technologies.slice(0, 8);
    const baseNames = new Set(base.map((t) => t.name));
    const activeExtras = filterMeta.technologies.filter(
      (t) => selectedTechs.includes(t.name) && !baseNames.has(t.name)
    );
    return [...base, ...activeExtras];
  }, [filterMeta.technologies, selectedTechs, showAllTechChips]);

  // Derived real DB editorial sections
  const trendingProjects = useMemo(() => {
    const featured = allShowcase.filter((p) => p.isFeatured);
    return (featured.length >= 2 ? featured : allShowcase).slice(0, 3);
  }, [allShowcase]);

  const mostAppreciated = useMemo(() => {
    return [...allShowcase]
      .sort((a, b) => b.likesCount - a.likesCount)
      .slice(0, 4);
  }, [allShowcase]);

  const recentlyPublished = useMemo(() => {
    return [...allShowcase]
      .sort(
        (a, b) =>
          new Date(b.publishedAt || b.createdAt).getTime() -
          new Date(a.publishedAt || a.createdAt).getTime()
      )
      .slice(0, 4);
  }, [allShowcase]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-12">
      {/* Editorial Masthead Hero */}
      {!focusExplore && (
        <section className="pb-8 border-b border-[#E9DDC9]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 min-w-0 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#4A9FC4]">
                Centralised Campus Innovation Archive
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-[#5C4033] tracking-tight leading-[1.1] text-balance break-words">
                Discover Innovations. Explore Ideas. Connect with Creators.
              </h1>
              <p className="text-base sm:text-lg text-[#8B6B4F] max-w-2xl leading-relaxed">
                Explore authentic college mini-projects, hackathon builds, IoT telemetry networks,
                and engineering research published directly by student builders across campuses.
              </p>
            </div>

            <div className="lg:col-span-4 min-w-0 flex flex-col sm:flex-row lg:flex-col items-stretch gap-3 lg:w-full lg:max-w-[260px] lg:ml-auto">
              <button
                type="button"
                onClick={() => onNavigate(user ? '/publish' : '/auth?mode=signup&redirect=/publish')}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] transition-colors whitespace-nowrap"
              >
                <span>Publish Your Innovation</span>
                <ArrowRight className="w-4 h-4 text-[#87CEEB]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/explore')}
                className="inline-flex items-center justify-center px-5 py-3 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-[#5C4033] text-sm font-medium hover:border-[#4A9FC4] transition-colors whitespace-nowrap"
              >
                Browse All Builds ({allShowcase.length})
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Search Bar & Filter/Category Chips */}
      <section
        id="discover-controls"
        aria-label="Search and filter projects"
        className={`${focusExplore ? 'pb-6' : 'py-6 border-b border-[#E9DDC9]'} space-y-4`}
      >
        <div className="relative">
          <Search className="w-4 h-4 text-[#8B6B4F] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="innovation-search" className="sr-only">
            Search by project name, technology, or theme
          </label>
          <input
            id="innovation-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects, technologies, or themes..."
            className="w-full pl-11 pr-10 py-3 rounded-xl bg-[#FFFFFF] border border-[#E9DDC9] text-sm text-[#282522] placeholder:text-[#8B6B4F]/70 focus:outline-none focus:border-[#4A9FC4]"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDebouncedSearch('');
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#8B6B4F] hover:text-[#5C4033]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category + Format Chips */}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Project category and format filters">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('');
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedCategory === ''
                ? 'bg-[#5C4033] text-[#F7F3EB]'
                : 'bg-[#FFFFFF] border border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4]'
            }`}
          >
            All Categories
          </button>

          {filterMeta.categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(active ? '' : cat.slug);
                  setPage(1);
                }}
                aria-pressed={active}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#5C4033] text-[#F7F3EB]'
                    : 'bg-[#FFFFFF] border border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}

          <span aria-hidden="true" className="hidden sm:inline-block h-5 w-px bg-[#E9DDC9] mx-1" />

          {[
            { label: 'Team', val: 'team' },
            { label: 'Individual', val: 'individual' },
          ].map((opt) => {
            const active = selectedType === opt.val;
            return (
              <button
                key={opt.val}
                type="button"
                onClick={() => {
                  setSelectedType(active ? '' : opt.val);
                  setPage(1);
                }}
                aria-pressed={active}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#4A9FC4] text-white'
                    : 'bg-[#FFFFFF] border border-[#E9DDC9] text-[#5C4033] hover:border-[#4A9FC4]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#4A9FC4] bg-[#FFFFFF] border border-[#4A9FC4]/40 hover:border-[#4A9FC4] hover:text-[#5C4033] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>

        {/* Technology Filter Chips */}
        {visibleTechChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Technology filters">
            {visibleTechChips.map((tech) => {
              const active = selectedTechs.includes(tech.name);
              return (
                <button
                  key={tech.id}
                  type="button"
                  onClick={() => toggleTechFilter(tech.name)}
                  aria-pressed={active}
                  className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors border ${
                    active
                      ? 'bg-[#4A9FC4] text-white border-[#4A9FC4]'
                      : 'bg-[#FFFFFF] text-[#5C4033] border-[#E9DDC9] hover:border-[#4A9FC4]'
                  }`}
                >
                  {tech.name}
                </button>
              );
            })}
            {filterMeta.technologies.length > 8 && (
              <button
                type="button"
                onClick={() => setShowAllTechChips((v) => !v)}
                className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold text-[#8B6B4F] hover:text-[#5C4033] border border-dashed border-[#E9DDC9] bg-transparent transition-colors"
              >
                {showAllTechChips
                  ? 'Show fewer'
                  : `+${filterMeta.technologies.length - 8} more technologies`}
              </button>
            )}
          </div>
        )}
      </section>

      {errorMsg && (
        <div className="my-8">
          <LegoStateIllustration
            kind="network-error"
            action={
              <button
                type="button"
                onClick={() => {
                  loadInitialData();
                  loadFilteredProjects();
                }}
                className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] transition-colors"
              >
                Retry Connection
              </button>
            }
          />
        </div>
      )}

      {/* Filtered Results Feed (whenever any chip/search is active OR on /explore) */}
      {!errorMsg && shouldShowFilteredFeed && (
        <section className="pt-6" aria-label="Filtered innovations">
          {loadingFiltered ? (
            <LegoEngineerLoader
              message="Filtering campus innovations..."
              submessage="Matching categories, technologies, and project themes."
            />
          ) : filteredProjects.length === 0 ? (
            <LegoStateIllustration
              kind={hasActiveFilters ? 'no-search' : 'no-projects'}
              action={
                hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-4 py-2 rounded-lg bg-[#5C4033] text-[#F7F3EB] text-sm font-semibold hover:bg-[#4A3329] transition-colors"
                  >
                    Reset All Filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl px-5 sm:px-6">
                {filteredProjects.map((proj) => (
                  <ProjectListingItem
                    key={proj.id}
                    project={proj}
                    onSelect={handleSelectProject}
                    onPublisherClick={handleSelectPublisher}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-between">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-xs font-semibold text-[#5C4033] disabled:opacity-40 hover:border-[#4A9FC4]"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-medium text-[#8B6B4F] tabular-nums">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-4 py-2 rounded-lg border border-[#E9DDC9] bg-[#FFFFFF] text-xs font-semibold text-[#5C4033] disabled:opacity-40 hover:border-[#4A9FC4]"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* Default Curated Editorial Showcase (when on / with no active search/chip filter) */}
      {!errorMsg && !shouldShowFilteredFeed && (
        <>
          {/* 1. Trending Innovations */}
          <section className="py-10 border-b border-[#E9DDC9]" aria-labelledby="heading-trending">
            <div className="flex items-baseline justify-between gap-4 mb-6">
              <div>
                <h2 id="heading-trending" className="font-display text-2xl font-bold text-[#5C4033]">
                  Trending Innovations
                </h2>
                <p className="text-sm text-[#8B6B4F] mt-1">
                  Featured campus builds gaining momentum across institutions.
                </p>
              </div>
            </div>

            {loadingShowcase ? (
              <LegoEngineerLoader
                message="Assembling trending innovations..."
                submessage="Fetching featured campus builds and builder highlights."
              />
            ) : trendingProjects.length === 0 ? (
              <LegoStateIllustration kind="no-projects" />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {trendingProjects.map((proj) => (
                  <ProjectListingItem
                    key={proj.id}
                    project={proj}
                    variant="featured"
                    onSelect={handleSelectProject}
                    onPublisherClick={handleSelectPublisher}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 2 & 3. Most Appreciated & Recently Published (2-column editorial split) */}
          <section className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-6 min-w-0">
              <h2 className="font-display text-2xl font-bold text-[#5C4033]">
                Most Appreciated Projects
              </h2>
              <p className="text-sm text-[#8B6B4F] mt-1 mb-4">
                Ranked directly by verified student appreciation counts.
              </p>
              <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl px-5 py-4">
                {loadingShowcase ? (
                  <LegoEngineerLoader
                    variant="inline"
                    message="Loading top appreciated builds..."
                    submessage="Ranking verified campus appreciations."
                  />
                ) : (
                  mostAppreciated.map((proj) => (
                    <ProjectListingItem
                      key={proj.id}
                      project={proj}
                      onSelect={handleSelectProject}
                      onPublisherClick={handleSelectPublisher}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <h2 className="font-display text-2xl font-bold text-[#5C4033]">
                Recently Published
              </h2>
              <p className="text-sm text-[#8B6B4F] mt-1 mb-4">
                Latest prototypes and research projects added to the archive.
              </p>
              <div className="bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl px-5 py-4">
                {loadingShowcase ? (
                  <LegoEngineerLoader
                    variant="inline"
                    message="Loading recent publications..."
                    submessage="Syncing newest student builds."
                  />
                ) : (
                  recentlyPublished.map((proj) => (
                    <ProjectListingItem
                      key={proj.id}
                      project={proj}
                      onSelect={handleSelectProject}
                      onPublisherClick={handleSelectPublisher}
                    />
                  ))
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
