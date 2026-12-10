import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, LayoutGrid, List, SlidersHorizontal } from 'lucide-react';
import { useProjects } from '../context/ProjectContext';
import { useAuth } from '../context/AuthContext';
import { ProjectCard } from '../components/project/ProjectCard';
import { ProjectFilters } from '../components/project/ProjectFilters';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';

export const ExplorePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { filteredProjects, filters, setFilter, clearFilters } = useProjects();
  const { isAuthenticated } = useAuth();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showFiltersPanel, setShowFiltersPanel] = useState(true);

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl md:text-4xl font-extrabold text-soil-950 font-display tracking-tight">
          Student projects
        </h1>
        <p className="text-sm text-soil-600 mt-1 max-w-2xl leading-relaxed">
          Browse what students across colleges are building. Search and filter by category, college, department or technology.
        </p>
        {!isAuthenticated && (
          <p className="text-sm text-soil-600 mt-2">
            <Link to="/login" className="font-semibold text-sky-700 hover:underline">Sign in</Link>
            {' '}or{' '}
            <Link to="/signup" className="font-semibold text-sky-700 hover:underline">create an account</Link>
            {' '}to open a project and see the full details.
          </p>
        )}
      </div>

      {/* Main Search & Control Bar */}
      <div className="bg-white border border-soil-200 rounded-xl p-3 md:p-4 mb-4 shadow-subtle flex flex-col md:flex-row gap-3 items-center justify-between">
        
        {/* Full-width Search Input */}
        <div className="relative w-full md:max-w-md">
          <input
            type="text"
            placeholder="Search by title, technology, student, or college..."
            value={filters.searchQuery}
            onChange={(e) => setFilter('searchQuery', e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs md:text-sm bg-[#FAFAFA] border border-soil-200 rounded-lg placeholder-soil-400 text-soil-900 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
          <Search className="w-4 h-4 text-soil-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        {/* Right Controls: Sort & Layout Toggle */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end">
          
          {/* Toggle Filters Panel */}
          <button
            onClick={() => setShowFiltersPanel(!showFiltersPanel)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              showFiltersPanel
                ? 'bg-sky-600 text-cream-100 border-sky-600'
                : 'bg-white text-soil-700 border-soil-200 hover:bg-soil-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>

          {/* Sort By Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-soil-500 font-medium hidden sm:inline">Sort:</span>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilter('sortBy', e.target.value as any)}
              className="text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg py-1.5 px-2.5 text-soil-900 font-semibold focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              <option value="most_liked">Most Appreciated (Likes)</option>
              <option value="most_popular">Most Popular (Trending)</option>
              <option value="newest">Recently Published (Newest)</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          {/* View Mode Toggle (Grid vs List) */}
          <div className="hidden sm:flex items-center border border-soil-200 rounded-lg p-0.5 bg-[#FAFAFA]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'grid' ? 'bg-white text-soil-900 shadow-sm' : 'text-soil-500 hover:text-soil-800'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'list' ? 'bg-white text-soil-900 shadow-sm' : 'text-soil-500 hover:text-soil-800'
              }`}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* Filter Component */}
      {showFiltersPanel && <ProjectFilters />}

      {/* Results Count Header */}
      <div className="flex items-center justify-between text-xs text-soil-600 mb-4 px-1">
        <span>
          Showing <strong className="text-soil-900 font-bold">{filteredProjects.length}</strong> innovation{filteredProjects.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Projects Listing or Empty State */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white border border-soil-200 rounded-2xl py-12 px-4 shadow-subtle my-6">
          <LegoEmptyState
            type="no-search-results"
            actionLabel="Clear filters"
            onActionClick={clearFilters}
          />
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5'
              : 'space-y-4'
          }
        >
          {filteredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} viewMode={viewMode} />
          ))}
        </div>
      )}

    </div>
  );
};
