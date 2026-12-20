import React, { useMemo } from 'react';
import { Filter, X, RotateCcw } from 'lucide-react';
import { useProjects } from '../../context/ProjectContext';

/** stacked: one column without its own card, for the filter drawer */
export const ProjectFilters: React.FC<{ stacked?: boolean }> = ({ stacked = false }) => {
  const { projects, categories, filters, setFilter, clearFilters } = useProjects();

  // Extract unique options from current database
  const colleges = useMemo(() => {
    const list = Array.from(new Set(projects.map(p => p.publisherCollege))).filter(Boolean);
    return ['All', ...list];
  }, [projects]);

  const departments = useMemo(() => {
    const list = Array.from(new Set(projects.map(p => p.publisherDepartment))).filter(Boolean);
    return ['All', ...list];
  }, [projects]);

  const technologies = useMemo(() => {
    const set = new Set<string>();
    projects.forEach(p => p.technologies.forEach(t => set.add(t)));
    return ['All', ...Array.from(set).sort()];
  }, [projects]);

  const hasActiveFilters = 
    filters.category !== 'All' ||
    filters.college !== 'All' ||
    filters.department !== 'All' ||
    filters.technology !== 'All' ||
    filters.projectType !== 'all' ||
    Boolean(filters.searchQuery.trim());

  return (
    <div className={stacked ? '' : 'bg-white border border-soil-200 rounded-xl p-4 md:p-5 shadow-subtle mb-6'}>
      
      {/* Filter Header with Clear All Button */}
      <div className={`flex items-center justify-between pb-3 mb-4 border-b border-soil-100 ${stacked ? 'hidden' : ''}`}>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-soil-700" />
          <h3 className="text-sm font-bold text-soil-900 font-display uppercase tracking-wide">
            Filter Innovations
          </h3>
        </div>

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1.5 text-xs font-semibold text-soil-600 hover:text-soil-900 bg-soil-100 hover:bg-soil-200/80 px-2.5 py-1 rounded-md transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {/* Main Filter Dropdowns Grid */}
      <div className={stacked ? 'grid grid-cols-1 gap-3' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3'}>
        
        {/* 1. Category */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1">
            Category
          </label>
          <select
            value={filters.category}
            onChange={(e) => setFilter('category', e.target.value)}
            className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg py-2 px-2.5 text-soil-900 focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium"
          >
            <option value="All">All Categories</option>
            {categories.map((cat, idx) => (
              <option key={idx} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* 2. College */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1">
            College / University
          </label>
          <select
            value={filters.college}
            onChange={(e) => setFilter('college', e.target.value)}
            className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg py-2 px-2.5 text-soil-900 focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium truncate"
          >
            {colleges.map((col, idx) => (
              <option key={idx} value={col}>
                {col === 'All' ? 'All Colleges' : col}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Department */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1">
            Department
          </label>
          <select
            value={filters.department}
            onChange={(e) => setFilter('department', e.target.value)}
            className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg py-2 px-2.5 text-soil-900 focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium truncate"
          >
            {departments.map((dep, idx) => (
              <option key={idx} value={dep}>
                {dep === 'All' ? 'All Departments' : dep}
              </option>
            ))}
          </select>
        </div>

        {/* 4. Technology */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1">
            Tech Stack
          </label>
          <select
            value={filters.technology}
            onChange={(e) => setFilter('technology', e.target.value)}
            className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg py-2 px-2.5 text-soil-900 focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium"
          >
            {technologies.map((tech, idx) => (
              <option key={idx} value={tech}>
                {tech === 'All' ? 'All Technologies' : tech}
              </option>
            ))}
          </select>
        </div>

        {/* 5. Project Type (Individual vs Team) */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-soil-600 mb-1">
            Project Type
          </label>
          <select
            value={filters.projectType}
            onChange={(e) => setFilter('projectType', e.target.value as any)}
            className="w-full text-xs bg-[#FAFAFA] border border-soil-200 rounded-lg py-2 px-2.5 text-soil-900 focus:outline-none focus:ring-1 focus:ring-sky-500 font-medium"
          >
            <option value="all">Individual & Team</option>
            <option value="team">Team Projects Only</option>
            <option value="individual">Individual Projects Only</option>
          </select>
        </div>

      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 mt-4 pt-3 border-t border-soil-100">
          <span className="text-[11px] font-semibold text-soil-500">Active:</span>

          {filters.searchQuery && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-sky-100 text-sky-800 font-medium">
              Keyword: "{filters.searchQuery}"
              <button onClick={() => setFilter('searchQuery', '')}><X className="w-3 h-3 hover:text-red-600" /></button>
            </span>
          )}

          {filters.category !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-soil-100 text-soil-800 font-medium">
              Category: {filters.category}
              <button onClick={() => setFilter('category', 'All')}><X className="w-3 h-3 hover:text-red-600" /></button>
            </span>
          )}

          {filters.college !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-soil-100 text-soil-800 font-medium">
              College: {filters.college.split(',')[0]}
              <button onClick={() => setFilter('college', 'All')}><X className="w-3 h-3 hover:text-red-600" /></button>
            </span>
          )}

          {filters.technology !== 'All' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-soil-100 text-soil-800 font-medium">
              Tech: {filters.technology}
              <button onClick={() => setFilter('technology', 'All')}><X className="w-3 h-3 hover:text-red-600" /></button>
            </span>
          )}

          {filters.projectType !== 'all' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs bg-soil-100 text-soil-800 font-medium">
              Type: {filters.projectType === 'team' ? 'Team' : 'Individual'}
              <button onClick={() => setFilter('projectType', 'all')}><X className="w-3 h-3 hover:text-red-600" /></button>
            </span>
          )}
        </div>
      )}

    </div>
  );
};
