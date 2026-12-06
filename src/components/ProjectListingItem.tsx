import React from 'react';
import { ArrowUpRight, Bookmark, Star, Users, User } from 'lucide-react';
import { PublicProjectCard } from '../types';
import { formatShortDate } from '../utils/api';

interface ProjectListingItemProps {
  project: PublicProjectCard;
  onSelect: (projectId: number) => void;
  onPublisherClick?: (publisherId: number) => void;
  variant?: 'editorial' | 'featured';
}

export const ProjectListingItem: React.FC<ProjectListingItemProps> = ({
  project,
  onSelect,
  onPublisherClick,
  variant = 'editorial',
}) => {
  const isFeatured = variant === 'featured';

  return (
    <article
      className={`group transition-colors ${
        isFeatured
          ? 'h-full flex flex-col justify-between bg-[#FFFFFF] border border-[#E9DDC9] rounded-xl p-6 hover:border-[#4A9FC4]'
          : 'py-6 border-b border-[#E9DDC9] last:border-b-0'
      }`}
    >
      <div
        className={
          isFeatured
            ? 'flex flex-col justify-between h-full gap-5'
            : 'flex flex-col sm:flex-row sm:items-start justify-between gap-4'
        }
      >
        <div className="min-w-0 flex-1 space-y-2">
          {/* Unboxed quiet 1-line metadata lead-in */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8B6B4F]">
            <span className="font-semibold text-[#4A9FC4]">{project.category.name}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              {project.projectType === 'team' ? (
                <>
                  <Users className="w-3.5 h-3.5" />
                  <span>Team ({project.teamMemberCount})</span>
                </>
              ) : (
                <>
                  <User className="w-3.5 h-3.5" />
                  <span>Individual</span>
                </>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <time dateTime={project.publishedAt || project.createdAt}>
              {formatShortDate(project.publishedAt || project.createdAt)}
            </time>
            {project.isFeatured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[#5C4033]">Featured</span>
              </>
            )}
          </div>

          {/* Primary visual priority: Title & Short description */}
          <h3 className="font-display text-lg sm:text-xl font-bold text-[#5C4033] tracking-tight leading-snug break-words">
            <button
              type="button"
              onClick={() => onSelect(project.id)}
              className="text-left hover:text-[#4A9FC4] transition-colors focus-visible:outline-2 focus-visible:outline-[#4A9FC4] rounded max-w-full"
            >
              <span>{project.title}</span>
              <ArrowUpRight className="inline-block align-baseline w-4 h-4 ml-1 shrink-0 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </button>
          </h3>

          <p className="text-sm sm:text-[15px] text-[#282522]/85 leading-relaxed max-w-3xl break-words">
            {project.shortDescription}
          </p>

          {/* Clean unboxed technology stack & publisher info */}
          <div className="pt-1.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[#5C4033] min-w-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onPublisherClick) onPublisherClick(project.publisher.id);
                  else onSelect(project.id);
                }}
                className="font-semibold hover:text-[#4A9FC4] transition-colors break-words text-left"
              >
                {project.publisher.fullName}
              </button>
              {project.publisher.collegeName && (
                <>
                  <span aria-hidden="true" className="text-[#8B6B4F]">
                    ·
                  </span>
                  <span className="text-[#8B6B4F] break-words">{project.publisher.collegeName}</span>
                </>
              )}
            </div>

            {project.technologies.length > 0 && (
              <div className="font-mono text-[11px] text-[#8B6B4F] break-words max-w-full">
                {project.technologies.slice(0, 5).join(' / ')}
                {project.technologies.length > 5 ? ` +${project.technologies.length - 5}` : ''}
              </div>
            )}
          </div>
        </div>

        {/* Public Appreciation Metric & Explore Action */}
        <div
          className={
            isFeatured
              ? 'flex items-center justify-between gap-3 pt-3.5 border-t border-[#E9DDC9]/70 shrink-0'
              : 'flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-3 shrink-0 pt-1'
          }
        >
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F7F3EB] border border-[#E9DDC9] text-sm font-semibold text-[#5C4033] tabular-nums"
            title={`${project.likesCount} appreciations`}
          >
            <Star
              className={`w-4 h-4 ${
                project.isLikedByMe ? 'fill-[#4A9FC4] text-[#4A9FC4]' : 'text-[#8B6B4F]'
              }`}
            />
            <span>{project.likesCount}</span>
          </div>

          <div className="flex items-center gap-2">
            {project.isSavedByMe && (
              <span className="text-[#4A9FC4]" title="Saved to your workspace">
                <Bookmark className="w-4 h-4 fill-current" />
              </span>
            )}
            <button
              type="button"
              onClick={() => onSelect(project.id)}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-[#5C4033] border border-[#E9DDC9] bg-[#FFFFFF] hover:border-[#4A9FC4] hover:text-[#4A9FC4] transition-colors whitespace-nowrap"
            >
              Inspect Build
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
