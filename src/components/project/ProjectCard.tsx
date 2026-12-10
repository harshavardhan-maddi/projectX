import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Heart, Users, User, Calendar, ExternalLink, Bookmark, Cpu } from 'lucide-react';
import { Project } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useProjects } from '../../context/ProjectContext';

interface ProjectCardProps {
  project: Project;
  viewMode?: 'grid' | 'list';
}

export const ProjectCard: React.FC<ProjectCardProps> = ({ project, viewMode = 'grid' }) => {
  const { isAuthenticated, user, setReturnUrl } = useAuth();
  const { likeProject, isLikedByUser, saveProject, isSavedByUser } = useProjects();
  const navigate = useNavigate();

  const isLiked = isLikedByUser(project.id);
  const isSaved = isSavedByUser(project.id);
  const isOwner = user?.id === project.publisherId;

  const handleCardClick = () => {
    if (!isAuthenticated) {
      // Save intended destination and redirect to login
      setReturnUrl(`/project/${project.id}`);
      navigate(`/login?redirect=/project/${project.id}`);
    } else {
      navigate(`/project/${project.id}`);
    }
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      setReturnUrl(`/project/${project.id}`);
      navigate(`/login?redirect=/project/${project.id}`);
      return;
    }
    if (isOwner) {
      alert("You cannot like your own published innovation.");
      return;
    }
    likeProject(project.id).catch((err: any) => {
      alert(err.message || "Failed to update like");
    });
  };

  const handleSaveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      setReturnUrl(`/project/${project.id}`);
      navigate(`/login?redirect=/project/${project.id}`);
      return;
    }
    saveProject(project.id).catch((err: any) => {
      alert(err.message || "Failed to save project");
    });
  };

  const formattedDate = new Date(project.createdAt).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // Editorial style: crisp rectangular structure with subtle borders, generous whitespace, strong typography
  return (
    <article
      onClick={handleCardClick}
      className={`group relative bg-white border border-soil-200/90 rounded-xl p-5 md:p-6 transition-all duration-200 hover:border-soil-400 hover:shadow-card cursor-pointer flex flex-col justify-between ${
        viewMode === 'list' ? 'md:flex-row md:items-center md:gap-6' : 'h-full'
      }`}
    >
      <div className="flex-1">
        {/* Category & Metadata Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-soil-100 text-soil-800 rounded-md">
              {project.category}
            </span>
            
            {/* Team or Individual Indicator */}
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-soil-600 bg-sand-light/80 px-2 py-0.5 rounded-md">
              {project.isTeamProject ? (
                <>
                  <Users className="w-3 h-3 text-soil-700" />
                  <span>Team ({project.teamMembers?.length || 'Collab'})</span>
                </>
              ) : (
                <>
                  <User className="w-3 h-3 text-soil-700" />
                  <span>Individual</span>
                </>
              )}
            </span>

            {project.featured && (
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-sky-100 text-sky-800 rounded-md">
                Featured
              </span>
            )}
          </div>

          {/* Bookmark Action */}
          <button
            onClick={handleSaveClick}
            className={`p-1.5 rounded-md transition-colors ${
              isSaved
                ? 'text-sky-600 bg-sky-50'
                : 'text-soil-400 hover:text-soil-700 hover:bg-soil-100'
            }`}
            title={isSaved ? "Saved in your library" : "Save project for later"}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-sky-600' : ''}`} />
          </button>
        </div>

        {/* Project Title (Visual Priority) */}
        <h3 className="text-lg md:text-xl font-bold text-soil-950 font-display tracking-tight leading-snug group-hover:text-sky-700 transition-colors mb-2">
          {project.title}
        </h3>

        {/* Short Description */}
        <p className="text-sm text-soil-700 leading-relaxed mb-4 line-clamp-2 md:line-clamp-3">
          {project.shortDescription}
        </p>

        {/* Technology Stack Pills */}
        <div className="flex flex-wrap items-center gap-1.5 mb-5">
          {project.technologies.slice(0, 5).map((tech, idx) => (
            <span
              key={idx}
              className="px-2 py-0.5 text-[11px] font-mono font-medium bg-[#FAFAFA] border border-soil-200 text-soil-800 rounded"
            >
              {tech}
            </span>
          ))}
          {project.technologies.length > 5 && (
            <span className="text-[10px] text-soil-500 font-mono">
              +{project.technologies.length - 5} more
            </span>
          )}
        </div>
      </div>

      {/* Footer / Attribution & Stats */}
      <div className={`pt-4 border-t border-soil-100 flex items-center justify-between gap-3 text-xs text-soil-600 ${
        viewMode === 'list' ? 'md:border-t-0 md:pt-0 md:w-64 md:flex-col md:items-end md:justify-center' : ''
      }`}>
        {/* Publisher Info */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-full bg-soil-200 flex items-center justify-center text-soil-700 font-bold text-[10px] shrink-0 overflow-hidden">
            {project.publisherAvatar ? (
              <img src={project.publisherAvatar} alt={project.publisherName} className="w-full h-full object-cover" />
            ) : (
              project.publisherName[0]
            )}
          </div>
          <div className="truncate">
            <span className="font-semibold text-soil-900 block truncate leading-none">
              {project.publisherName}
            </span>
            <span className="text-[11px] text-soil-500 truncate block mt-0.5">
              {project.publisherCollege.split(',')[0]}
            </span>
          </div>
        </div>

        {/* Right Info: Like Button & Date */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={handleLikeClick}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
              isLiked
                ? 'bg-red-50 text-red-600 border border-red-200'
                : 'bg-soil-50 text-soil-700 hover:bg-soil-100 border border-soil-200/80'
            }`}
            title={isAuthenticated ? (isLiked ? "Unlike project" : "Appreciate innovation") : "Log in to like"}
          >
            <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-red-600' : ''}`} />
            <span>{project.likesCount}</span>
          </button>

          <span className="text-[11px] text-soil-400 hidden sm:inline flex items-center gap-1">
            <Calendar className="w-3 h-3 text-soil-400" />
            {formattedDate}
          </span>
        </div>
      </div>
    </article>
  );
};
