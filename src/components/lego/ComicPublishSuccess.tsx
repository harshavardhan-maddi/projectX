import React, { Suspense } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ExternalLink, LayoutDashboard } from 'lucide-react';

const Lego3DCelebration = React.lazy(() =>
  import('./Lego3DCelebration').then((m) => ({ default: m.Lego3DCelebration }))
);

interface ComicPublishSuccessProps {
  title: string;
  projectId: number;
  onViewProject: () => void;
  onGoDashboard: () => void;
}

export const ComicPublishSuccess: React.FC<ComicPublishSuccessProps> = ({
  title,
  onViewProject,
  onGoDashboard,
}) => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      data-testid="publish-success-view"
      className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-12 text-center"
    >
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="space-y-5"
      >
        {/* Cardless, Background-Free 3D LEGO Celebration Stage with Comic Callouts */}
        <div className="relative mx-auto max-w-[460px] flex flex-col items-center">
          {/* Comic Callout Row above/flanking the 3D LEGO without covering the character */}
          <div className="w-full flex items-center justify-between px-2 sm:px-4 -mb-4 sm:-mb-6 relative z-10 pointer-events-none">
            <motion.svg
              viewBox="0 0 150 110"
              className="w-[104px] sm:w-[126px] h-auto"
              aria-hidden="true"
              initial={prefersReduced ? false : { scale: 0.4, rotate: -14, opacity: 0 }}
              animate={{ scale: 1, rotate: -5, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.08 }}
            >
              <polygon
                points="75,6 92,32 122,18 112,48 144,58 112,72 124,102 92,88 75,108 58,86 24,100 36,70 6,58 38,44 26,16 58,32"
                fill="#87CEEB"
                stroke="#5C4033"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <text
                x="75"
                y="62"
                textAnchor="middle"
                fill="#5C4033"
                fontSize="16"
                fontWeight="900"
                letterSpacing="0.5"
              >
                BOOM!
              </text>
            </motion.svg>

            <motion.svg
              viewBox="0 0 156 84"
              className="w-[116px] sm:w-[136px] h-auto"
              aria-hidden="true"
              initial={prefersReduced ? false : { scale: 0.4, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18, delay: 0.16 }}
            >
              <rect
                x="6"
                y="6"
                width="144"
                height="52"
                rx="16"
                fill="#FFFFFF"
                stroke="#5C4033"
                strokeWidth="3.5"
              />
              <polygon
                points="32,56 16,76 52,56"
                fill="#FFFFFF"
                stroke="#5C4033"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              <line x1="30" y1="56" x2="54" y2="56" stroke="#FFFFFF" strokeWidth="5" />
              <text
                x="78"
                y="37"
                textAnchor="middle"
                fill="#5C4033"
                fontSize="15"
                fontWeight="900"
              >
                CONGRATS!
              </text>
            </motion.svg>
          </div>

          {/* True 3D LEGO Character on Transparent WebGL Canvas */}
          <Suspense
            fallback={
              <div className="mx-auto w-full max-w-[360px] sm:max-w-[420px] h-[250px] sm:h-[290px] bg-transparent" />
            }
          >
            <Lego3DCelebration />
          </Suspense>
        </div>

        <div className="space-y-2.5">
          <span className="inline-block px-3.5 py-1 rounded-md bg-[#87CEEB] border-2 border-[#5C4033] text-xs font-extrabold uppercase tracking-wider text-[#5C4033] shadow-[2px_2px_0px_#5C4033]">
            Mission Accomplished
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#5C4033] tracking-tight pt-1">
            Congratulations! Innovation Published
          </h1>
          <p className="text-sm sm:text-base text-[#282522] max-w-lg mx-auto leading-relaxed">
            &ldquo;<span className="font-bold text-[#5C4033]">{title}</span>&rdquo; is now live across Simply Campus for peers, builders, and mentors to discover.
          </p>
        </div>

        <div className="pt-3 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={onViewProject}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#5C4033] text-[#F7F3EB] border-2 border-[#5C4033] text-sm font-bold shadow-[4px_4px_0px_#4A9FC4] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
          >
            <ExternalLink className="w-4 h-4 text-[#87CEEB]" />
            <span>View Live Project</span>
          </button>
          <button
            type="button"
            onClick={onGoDashboard}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#FFFFFF] border-2 border-[#5C4033] text-[#5C4033] text-sm font-bold shadow-[4px_4px_0px_#E9DDC9] hover:bg-[#F7F3EB] transition-colors"
          >
            <LayoutDashboard className="w-4 h-4 text-[#4A9FC4]" />
            <span>Go to Dashboard</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};
