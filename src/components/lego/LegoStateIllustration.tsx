import React from 'react';
import type { Lego3DStateVariant } from './Lego3DStateScene';

const Lego3DStateScene = React.lazy(() =>
  import('./Lego3DStateScene').then((m) => ({ default: m.Lego3DStateScene }))
);

export type LegoStateKind =
  | 'no-projects'
  | 'no-search'
  | 'network-error'
  | 'not-found'
  | 'no-recommendations'
  | 'no-notifications'
  | 'empty-dashboard'
  | 'no-saved'
  | 'server-error'
  | 'logged-out';

interface LegoStateIllustrationProps {
  kind: LegoStateKind;
  title?: string;
  action?: React.ReactNode;
}

const DEFAULT_MESSAGES: Record<LegoStateKind, { headline: string; detail: string }> = {
  'no-projects': {
    headline: 'Nothing here yet — start assembling!',
    detail: 'No published projects match this space yet. Publish your first campus innovation to begin.',
  },
  'no-search': {
    headline: 'Nothing here! Try another search.',
    detail: 'Adjust your keywords, clear active category or technology filters, and explore again.',
  },
  'network-error': {
    headline: 'Connection lost. Please check your internet and try again.',
    detail: 'The blocks could not connect to the campus server right now.',
  },
  'not-found': {
    headline: '404 Error — Page Not Found',
    detail: 'The page or innovation path you requested has moved or does not exist.',
  },
  'no-recommendations': {
    headline: 'Nothing here yet — no recommendations.',
    detail: 'Private remarks from fellow innovators and mentors will appear here once submitted.',
  },
  'no-notifications': {
    headline: "Zero Updates — You're all caught up!",
    detail: 'Appreciation alerts, private remark notices, and campus updates will show up here.',
  },
  'empty-dashboard': {
    headline: 'Nothing here yet — start building.',
    detail: 'Publish a mini-project, hackathon prototype, or research hardware build to begin.',
  },
  'no-saved': {
    headline: 'Nothing here — no saved projects yet.',
    detail: 'Bookmark campus innovations you want to revisit and study later.',
  },
  'server-error': {
    headline: 'Server unavailable. Please try again shortly.',
    detail: 'We ran into a temporary backend issue fetching these records.',
  },
  'logged-out': {
    headline: 'You have been logged out!',
    detail: 'Your Simply Campus session was closed securely. Come back anytime to build and explore.',
  },
};

function resolve3DVariant(kind: LegoStateKind): Lego3DStateVariant {
  if (kind === 'not-found') return 'not-found';
  if (kind === 'logged-out') return 'logged-out';
  if (kind === 'no-notifications') return 'zero-updates';
  return 'nothing-here';
}

export const LegoStateIllustration: React.FC<LegoStateIllustrationProps> = ({
  kind,
  title,
  action,
}) => {
  const copy = DEFAULT_MESSAGES[kind];
  const variant = resolve3DVariant(kind);

  return (
    <div
      data-testid={`lego-state-${kind}`}
      className="flex flex-col items-center justify-center text-center py-8 px-4 bg-transparent"
    >
      <React.Suspense
        fallback={<div className="w-full max-w-[380px] h-[230px] bg-transparent mb-3" />}
      >
        <Lego3DStateScene
          variant={variant}
          className="w-full max-w-[380px] h-[230px] mb-3"
          ariaLabel={title || copy.headline}
        />
      </React.Suspense>

      <h3 className="font-display text-lg sm:text-xl font-semibold text-[#5C4033] text-balance">
        {title || copy.headline}
      </h3>
      <p className="mt-1.5 text-sm text-[#8B6B4F] max-w-md leading-relaxed">
        {copy.detail}
      </p>
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">{action}</div>}
    </div>
  );
};
