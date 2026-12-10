import React from 'react';
import { Link } from 'react-router-dom';
import {
  FolderPlus,
  SearchX,
  WifiOff,
  MapPinOff,
  MessageSquare,
  BellOff,
  LayoutDashboard,
  Bookmark,
  type LucideIcon,
} from 'lucide-react';

export type LegoEmptyStateType =
  | 'no-projects'
  | 'no-search-results'
  | 'network-error'
  | '404'
  | 'no-recommendations'
  | 'empty-notifications'
  | 'empty-dashboard'
  | 'no-saved-projects';

interface LegoEmptyStateProps {
  type: LegoEmptyStateType;
  title?: string;
  description?: string;
  actionLabel?: string;
  actionLink?: string;
  onActionClick?: () => void;
  className?: string;
}

const CONFIG: Record<LegoEmptyStateType, { icon: LucideIcon; title: string; desc: string }> = {
  'no-projects': {
    icon: FolderPlus,
    title: 'No projects yet',
    desc: 'Published projects will show up here.',
  },
  'no-search-results': {
    icon: SearchX,
    title: 'No projects found',
    desc: 'Try a different search or clear some filters.',
  },
  'network-error': {
    icon: WifiOff,
    title: 'Can’t connect',
    desc: 'Check your internet connection and try again.',
  },
  '404': {
    icon: MapPinOff,
    title: 'Page not found',
    desc: 'This page may have been moved or no longer exists.',
  },
  'no-recommendations': {
    icon: MessageSquare,
    title: 'No feedback yet',
    desc: 'Private feedback from other students will appear here.',
  },
  'empty-notifications': {
    icon: BellOff,
    title: 'You’re all caught up',
    desc: 'New stars, feedback and notices will appear here.',
  },
  'empty-dashboard': {
    icon: LayoutDashboard,
    title: 'Nothing here yet',
    desc: 'Publish a project to start building your portfolio.',
  },
  'no-saved-projects': {
    icon: Bookmark,
    title: 'No saved projects',
    desc: 'Bookmark projects you like to find them here later.',
  },
};

/** Simple empty state: an icon that fits the situation, a title, a line of help, and an optional action. */
export const LegoEmptyState: React.FC<LegoEmptyStateProps> = ({
  type,
  title,
  description,
  actionLabel,
  actionLink,
  onActionClick,
  className = '',
}) => {
  const { icon: Icon, title: defaultTitle, desc: defaultDesc } = CONFIG[type];
  const buttonCls =
    'inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-semibold bg-sky-600 text-white hover:bg-sky-700 transition-colors';

  return (
    <div className={`flex flex-col items-center justify-center text-center px-6 py-12 max-w-md mx-auto ${className}`}>
      <div className="w-14 h-14 rounded-full bg-soil-100 text-soil-500 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6" strokeWidth={1.75} />
      </div>

      <h3 className="text-lg font-semibold text-soil-900">{title || defaultTitle}</h3>
      <p className="text-sm text-soil-600 mt-1 max-w-sm">{description || defaultDesc}</p>

      {actionLabel && (actionLink || onActionClick) && (
        <div className="mt-5">
          {actionLink ? (
            <Link to={actionLink} className={buttonCls}>
              {actionLabel}
            </Link>
          ) : (
            <button onClick={onActionClick} className={buttonCls}>
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
