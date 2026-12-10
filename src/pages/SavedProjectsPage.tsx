import React from 'react';
import { Bookmark, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useProjects } from '../context/ProjectContext';
import { ProjectCard } from '../components/project/ProjectCard';
import { LegoEmptyState } from '../components/lego/LegoEmptyState';

export const SavedProjectsPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { projects, savedProjectIds } = useProjects();

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <LegoEmptyState
          type="no-saved-projects"
          title="Sign in to see saved projects"
          description="Save projects you like and find them here later."
          actionLabel="Sign in"
          actionLink="/login?redirect=/saved"
        />
      </div>
    );
  }

  const savedProjects = projects.filter(p => savedProjectIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-soil-200">
        <div>
          <Link to="/" className="text-xs text-soil-500 hover:text-soil-900 flex items-center gap-1 mb-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Catalog</span>
          </Link>
          <h1 className="text-2xl md:text-3xl font-extrabold text-soil-950 font-display">
            Your Saved Innovations ({savedProjects.length})
          </h1>
          <p className="text-xs text-soil-500 mt-0.5">
            Handpicked university engineering prototypes and technical solutions bookmarked for reference.
          </p>
        </div>
      </div>

      {savedProjects.length === 0 ? (
        <div className="bg-white border border-soil-200 rounded-2xl p-10 shadow-subtle">
          <LegoEmptyState
            type="no-saved-projects"
            actionLabel="Explore projects"
            actionLink="/"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5">
          {savedProjects.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      )}
    </div>
  );
};
