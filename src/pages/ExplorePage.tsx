import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { Search, LayoutGrid, List, SlidersHorizontal, X, RotateCcw } from 'lucide-react';
import { useProjects } from '../context/ProjectContext';
import { ProjectCard } from '../components/project/ProjectCard';
import { ProjectFilters } from '../components/project/ProjectFilters';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';
import { AdSlot } from '../components/ads/AdSlot';
import { SarvaWidget } from '../components/sarva/SarvaWidget';

/**
 * Landing page: the innovations straight away. Search, sort, layout and the
 * filters live behind the Filters button at the top right.
 */
export const ExplorePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { projects, filteredProjects, filters, setFilter, clearFilters } = useProjects();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Sync URL search params if provided (e.g. ?sort=most_liked or ?q=drone)
  useEffect(() => {
    const sortParam = searchParams.get('sort');
    if (sortParam && ['newest', 'oldest', 'most_liked', 'most_popular'].includes(sortParam)) {
      setFilter('sortBy', sortParam as any);
    }
    const qParam = searchParams.get('q');
    if (qParam) {
      setFilter('searchQuery', qParam);
    }
  }, [searchParams]);

  // While the drawer is open: Escape closes it and the page behind does not scroll
  useEffect(() => {
    if (!filtersOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFiltersOpen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [filtersOpen]);

  // Narrowing filters in use (sort order is not counted)
  const activeCount = [
    filters.searchQuery.trim() !== '',
    filters.category !== 'All',
    filters.college !== 'All',
    filters.department !== 'All',
    filters.technology !== 'All',
    filters.projectType !== 'all',
  ].filter(Boolean).length;

  const resultLabel = `${filteredProjects.length} innovation${filteredProjects.length === 1 ? '' : 's'}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-8">
      {/* Count on the left, Filters button on the top right */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-xs text-soil-600">
          {activeCount > 0 ? (
            <>
              <strong className="text-soil-900">{filteredProjects.length}</strong> of {projects.length} shown
              <button onClick={clearFilters} className="ml-2 font-semibold text-sky-700 hover:underline">
                Clear
              </button>
            </>
          ) : (
            <strong className="text-soil-900 font-semibold">{resultLabel}</strong>
          )}
        </p>

        <button
          onClick={() => setFiltersOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={filtersOpen}
          className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border shadow-subtle transition-colors ${
            activeCount > 0
              ? 'bg-sky-600 text-cream-100 border-sky-600 hover:bg-sky-700'
              : 'bg-white text-soil-800 border-soil-200 hover:bg-soil-50'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filters</span>
          {activeCount > 0 && (
            <span className="ml-0.5 min-w-[1.15rem] h-[1.15rem] px-1 rounded-full bg-white text-sky-700 text-[10px] font-bold flex items-center justify-center">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {/* Innovations */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-soil-200 rounded-2xl py-12 px-4 shadow-subtle my-6">
          <LegoEmptyState type="no-search-results" actionLabel="Clear filters" onActionClick={clearFilters} />
        </div>
      ) : (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 gap-5' : 'space-y-4'}>
          {filteredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} viewMode={viewMode} />
          ))}
        </div>
      )}

      <AdSlot placement="explore" />

      {/* Sarva, the assistant (innovators and the admin) */}
      <SarvaWidget />

      {/* Filter drawer: slides in from the right (full width on phones) */}
      {filtersOpen &&
        createPortal(
          <div className="fixed inset-0 z-[90]">
            <div aria-hidden className="absolute inset-0 bg-black/40 animate-fade-in" onClick={() => setFiltersOpen(false)} />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Search and filter innovations"
              className="absolute inset-y-0 right-0 w-full sm:max-w-sm bg-white shadow-2xl flex flex-col animate-drawer-in"
            >
              <div className="flex items-center justify-between px-5 h-16 border-b border-soil-100 shrink-0">
                <h2 className="text-sm font-bold uppercase tracking-wide text-soil-900 font-display flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-soil-600" />
                  Filters
                </h2>
                <button
                  onClick={() => setFiltersOpen(false)}
                  className="p-2 -mr-2 rounded-lg text-soil-600 hover:bg-soil-100"
                  aria-label="Close filters"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 space-y-5">
                {/* Search */}
                <div>
                  <label htmlFor="explore-search" className="block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1">
                    Search
                  </label>
                  <div className="relative">
                    <input
                      id="explore-search"
                      type="search"
                      placeholder="Title, technology, student or college…"
                      value={filters.searchQuery}
                      onChange={(e) => setFilter('searchQuery', e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg placeholder-soil-400 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                    <Search className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                {/* Sort */}
                <div>
                  <label htmlFor="explore-sort" className="block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1">
                    Sort by
                  </label>
                  <select
                    id="explore-sort"
                    value={filters.sortBy}
                    onChange={(e) => setFilter('sortBy', e.target.value as any)}
                    className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg py-2 px-2.5 text-soil-900 font-medium focus:outline-none focus:ring-1 focus:ring-sky-500"
                  >
                    <option value="most_liked">Most Appreciated (Likes)</option>
                    <option value="most_popular">Most Popular (Trending)</option>
                    <option value="newest">Recently Published (Newest)</option>
                    <option value="oldest">Oldest First</option>
                  </select>
                </div>

                {/* Layout */}
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1">Layout</span>
                  <div className="grid grid-cols-2 gap-1 border border-soil-200 rounded-lg p-0.5 bg-[#FAFAFA]">
                    {(
                      [
                        ['grid', 'Grid', LayoutGrid],
                        ['list', 'List', List],
                      ] as const
                    ).map(([mode, label, Icon]) => (
                      <button
                        key={mode}
                        onClick={() => setViewMode(mode)}
                        aria-pressed={viewMode === mode}
                        className={`flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                          viewMode === mode ? 'bg-white text-soil-900 shadow-sm' : 'text-soil-500 hover:text-soil-800'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <ProjectFilters stacked />
              </div>

              <div className="flex gap-2 px-5 py-4 border-t border-soil-100 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
                <button
                  onClick={clearFilters}
                  disabled={activeCount === 0}
                  className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-soil-700 bg-soil-100 hover:bg-soil-200 disabled:opacity-50 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  onClick={() => setFiltersOpen(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-cream-100 bg-sky-600 hover:bg-sky-700 transition-colors"
                >
                  Show {resultLabel}
                </button>
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </div>
  );
};
