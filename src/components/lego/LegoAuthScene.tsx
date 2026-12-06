import React from 'react';

export type LegoAuthMode = 'login' | 'signup' | 'forgot' | 'reset' | 'success';

const Lego3DAuthScene = React.lazy(() =>
  import('./Lego3DAuthScene').then((m) => ({ default: m.Lego3DAuthScene }))
);

interface LegoAuthSceneProps {
  mode: LegoAuthMode;
  compact?: boolean;
  activeField?: string | null;
  filledCount?: number;
  typingPulse?: number;
}

export const LegoAuthScene: React.FC<LegoAuthSceneProps> = ({
  mode,
  compact = false,
  activeField = null,
  filledCount = 0,
  typingPulse = 0,
}) => {
  const captions: Record<LegoAuthMode, { title: string; subtitle: string }> = {
    login: {
      title: 'Brick by brick, ideas take form',
      subtitle: 'Step back into your campus workshop and continue building.',
    },
    signup: {
      title: 'Start your innovation journey',
      subtitle: 'Assemble your technical portfolio and connect with creators across campuses.',
    },
    forgot: {
      title: 'Recover your missing block',
      subtitle: 'We verify your identity and snap your account back into place securely.',
    },
    reset: {
      title: 'Lock in your new credentials',
      subtitle: 'Restore full access to your projects, drafts, and private remarks.',
    },
    success: {
      title: 'Workspace assembled',
      subtitle: 'Taking you straight into Simply Campus.',
    },
  };

  const copy = captions[mode];

  const sceneElement = (
    <React.Suspense
      fallback={
        <div
          className={`bg-transparent ${
            compact ? 'w-full max-w-[340px] h-[200px]' : 'w-full max-w-[420px] h-[270px]'
          }`}
        />
      }
    >
      <Lego3DAuthScene
        mode={mode}
        activeField={activeField}
        filledCount={filledCount}
        typingPulse={typingPulse}
        className={compact ? 'w-full max-w-[340px] h-[200px]' : 'w-full max-w-[420px] h-[270px]'}
        ariaLabel={`Animated 3D LEGO guide for ${mode}`}
      />
    </React.Suspense>
  );

  if (compact) {
    return (
      <div
        data-testid="lego-mobile-scene"
        className="bg-transparent flex flex-col items-center justify-center pt-1 pb-1"
      >
        {sceneElement}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden bg-[#5C4033] text-[#F7F3EB] flex flex-col justify-between p-10 lg:p-14 h-full min-h-[540px]">
      {/* Subtle architectural brick grid background */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
        aria-hidden="true"
      >
        <defs>
          <pattern id="sc-brick-grid" width="64" height="32" patternUnits="userSpaceOnUse">
            <rect width="62" height="30" rx="3" fill="none" stroke="#F7F3EB" strokeWidth="1" />
            <circle cx="16" cy="15" r="4" fill="#F7F3EB" />
            <circle cx="46" cy="15" r="4" fill="#F7F3EB" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#sc-brick-grid)" />
      </svg>

      <div className="relative z-10">
        <p className="text-xs font-medium tracking-wider uppercase text-[#87CEEB]">
          Simply Campus Studio
        </p>
        <h2 className="font-display font-bold tracking-tight text-[#F7F3EB] mt-2 text-balance text-3xl lg:text-4xl">
          {copy.title}
        </h2>
        <p className="mt-3 text-sm lg:text-base text-[#E9DDC9] max-w-md leading-relaxed">
          {copy.subtitle}
        </p>
      </div>

      {/* Animated 3D LEGO Scene */}
      <div className="relative z-10 flex items-center justify-center my-6">
        {sceneElement}
      </div>

      <div className="relative z-10 flex items-center gap-4 text-xs text-[#E9DDC9]/80 border-t border-[#8B6B4F]/40 pt-4">
        <span>Discover Innovations</span>
        <span aria-hidden="true">·</span>
        <span>Explore Ideas</span>
        <span aria-hidden="true">·</span>
        <span>Connect with Creators</span>
      </div>
    </div>
  );
};
