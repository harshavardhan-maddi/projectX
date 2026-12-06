import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

export const LegoBrick: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  studColor?: string;
  studs?: number;
  strokeColor?: string;
}> = ({ x, y, w, h, color, studColor = color, studs = 2, strokeColor }) => {
  const studWidth = Math.min(18, (w - 12) / studs - 4);
  const gap = (w - studs * studWidth) / (studs + 1);
  return (
    <g>
      {Array.from({ length: studs }).map((_, i) => (
        <rect
          key={i}
          x={x + gap + i * (studWidth + gap)}
          y={y - 6}
          width={studWidth}
          height={7}
          rx={2}
          fill={studColor}
          stroke={strokeColor}
          strokeWidth={strokeColor ? 1.5 : undefined}
        />
      ))}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={4}
        fill={color}
        stroke={strokeColor}
        strokeWidth={strokeColor ? 2 : undefined}
      />
      <rect x={x + 4} y={y + 3} width={w - 8} height={3} rx={1.5} fill="#FFFFFF" fillOpacity={0.25} />
    </g>
  );
};

interface LegoLaptopEngineerSceneProps {
  className?: string;
  ariaLabel?: string;
  activeField?: string | null;
  filledCount?: number;
  typingPulse?: number;
  outlined?: boolean;
}

export const LegoLaptopEngineerScene: React.FC<LegoLaptopEngineerSceneProps> = ({
  className = 'w-full max-w-[340px] h-[210px]',
  ariaLabel = 'LEGO software engineer typing on a laptop',
  activeField = null,
  filledCount = 0,
  typingPulse = 0,
  outlined = false,
}) => {
  const prefersReduced = useReducedMotion();
  const ink = outlined ? '#5C4033' : undefined;
  const isPasswordField = Boolean(activeField && activeField.toLowerCase().includes('pass'));
  const isEmailField = Boolean(activeField && activeField.toLowerCase().includes('email'));
  const isTyping = typingPulse > 0;

  return (
    <svg
      viewBox="0 0 420 260"
      className={className}
      role="img"
      aria-label={ariaLabel}
      data-active-field={activeField || ''}
      data-filled-count={filledCount}
      data-typing-pulse={typingPulse}
    >
      {/* Baseplate */}
      <rect
        x="28"
        y="216"
        width="364"
        height="18"
        rx="4"
        fill={outlined ? '#5C4033' : '#8B6B4F'}
      />
      {[50, 95, 140, 185, 230, 275, 320, 365].map((cx, idx) => (
        <rect
          key={cx}
          x={cx - 8}
          y="210"
          width="16"
          height="6"
          rx="2"
          fill={idx < filledCount * 2 ? '#87CEEB' : '#E9DDC9'}
          fillOpacity={idx < filledCount * 2 ? 0.95 : 0.45}
        />
      ))}

      {/* Desk assembly */}
      <LegoBrick
        x={190}
        y={176}
        w={156}
        h={40}
        color="#E9DDC9"
        studColor="#D6C6AC"
        studs={4}
        strokeColor={ink}
      />

      {/* Laptop assembly */}
      <motion.g
        initial={prefersReduced ? false : { y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        <rect
          x="222"
          y="164"
          width="96"
          height="12"
          rx="3"
          fill="#4A9FC4"
          stroke={ink}
          strokeWidth={outlined ? 2 : undefined}
        />
        {/* Laptop Screen */}
        <rect
          x="236"
          y="106"
          width="84"
          height="58"
          rx="5"
          fill="#282522"
          stroke="#87CEEB"
          strokeWidth="3"
        />
        {/* Animated code blocks on laptop screen */}
        <motion.rect
          key={`line1-${typingPulse}`}
          x="246"
          y="118"
          width={isEmailField ? 48 : 36}
          height="6"
          rx="2"
          fill="#87CEEB"
          animate={
            prefersReduced
              ? undefined
              : isTyping
              ? { scaleX: [0.7, 1.08, 1], opacity: [0.5, 1, 0.9] }
              : { opacity: [0.45, 1, 0.45] }
          }
          transition={isTyping ? { duration: 0.2 } : { duration: 1.4, repeat: Infinity }}
        />
        <motion.rect
          key={`line2-${typingPulse}`}
          x="246"
          y="130"
          width={isPasswordField ? 44 : 54}
          height="6"
          rx="2"
          fill="#F7F3EB"
          animate={
            prefersReduced
              ? undefined
              : isTyping
              ? { scaleX: [0.65, 1.05, 1], opacity: [0.5, 1, 0.9] }
              : { opacity: [0.35, 0.95, 0.35] }
          }
          transition={isTyping ? { duration: 0.22 } : { duration: 1.4, delay: 0.25, repeat: Infinity }}
        />
        <motion.rect
          x="246"
          y="142"
          width={filledCount > 0 ? 52 : 40}
          height="6"
          rx="2"
          fill="#4A9FC4"
          animate={prefersReduced ? undefined : { opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 1.4, delay: 0.5, repeat: Infinity }}
        />
      </motion.g>

      {/* Reactive brick reaction on keystroke / active field */}
      <motion.g
        key={`action-brick-${activeField || 'idle'}-${Math.floor(typingPulse / 2)}`}
        initial={prefersReduced ? false : { y: 12, scale: 0.85, opacity: 0.6 }}
        animate={
          prefersReduced
            ? undefined
            : {
                y: isTyping ? [-10, -2, -6] : [0, -8, 0],
                scale: 1,
                opacity: 1,
              }
        }
        transition={
          isTyping
            ? { duration: 0.35, ease: [0.16, 1, 0.3, 1] }
            : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
        }
      >
        <LegoBrick
          x={242}
          y={56}
          w={52}
          h={24}
          color={isPasswordField ? '#5C4033' : '#87CEEB'}
          studColor="#4A9FC4"
          studs={2}
          strokeColor={ink}
        />
        {isPasswordField && (
          <text x="268" y="72" textAnchor="middle" fill="#F7F3EB" fontSize="11" fontWeight="800">
            ***
          </text>
        )}
        {isEmailField && (
          <text x="268" y="72" textAnchor="middle" fill="#5C4033" fontSize="12" fontWeight="800">
            @
          </text>
        )}
      </motion.g>

      <motion.g
        animate={prefersReduced ? undefined : { y: [-4, 4, -4], x: [0, -4, 0] }}
        transition={{ duration: 2.8, delay: 0.25, repeat: Infinity, ease: 'easeInOut' }}
      >
        <LegoBrick
          x={302}
          y={40}
          w={38}
          h={20}
          color={outlined ? '#FFFFFF' : '#F7F3EB'}
          studColor="#E9DDC9"
          studs={2}
          strokeColor={ink}
        />
      </motion.g>

      {/* Completion bricks stacked on right of desk */}
      {Array.from({ length: Math.min(3, filledCount) }).map((_, idx) => (
        <motion.g
          key={`desk-brick-${idx}`}
          initial={prefersReduced ? false : { y: -18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        >
          <LegoBrick
            x={338}
            y={192 - idx * 20}
            w={40}
            h={18}
            color={idx % 2 === 0 ? '#4A9FC4' : '#87CEEB'}
            studs={2}
            strokeColor={ink}
          />
        </motion.g>
      ))}

      {/* LEGO Software Engineer seated at laptop */}
      <g>
        {/* Chair */}
        <LegoBrick
          x={74}
          y={182}
          w={68}
          h={34}
          color="#8B6B4F"
          studs={2}
          strokeColor={ink}
        />
        {/* Legs */}
        <rect
          x="96"
          y="158"
          width="44"
          height="24"
          rx="4"
          fill="#4A9FC4"
          stroke={ink}
          strokeWidth={outlined ? 2 : undefined}
        />
        {/* Torso */}
        <rect
          x="90"
          y="112"
          width="46"
          height="48"
          rx="6"
          fill={outlined ? '#FFFFFF' : '#F7F3EB'}
          stroke={ink}
          strokeWidth={outlined ? 2 : undefined}
        />
        <rect x="104" y="124" width="18" height="10" rx="2" fill="#87CEEB" />
        {/* Typing Arm reacting vigorously on keystroke */}
        <motion.g
          key={`arm-${typingPulse}`}
          animate={
            prefersReduced
              ? undefined
              : isTyping
              ? { rotate: [-12, 10, -2] }
              : { rotate: [-4, 6, -4] }
          }
          style={{ originX: '132px', originY: '124px' }}
          transition={
            isTyping
              ? { duration: 0.22, ease: 'easeOut' }
              : { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <rect
            x="128"
            y="122"
            width="46"
            height="12"
            rx="6"
            fill="#E9DDC9"
            stroke={ink}
            strokeWidth={outlined ? 1.8 : undefined}
          />
          <circle cx="175" cy="128" r="6" fill="#87CEEB" stroke={ink} strokeWidth={outlined ? 1.5 : undefined} />
        </motion.g>

        {/* Minifig Head nodding gently on field entry */}
        <motion.g
          key={`head-${activeField || 'idle'}-${typingPulse % 3}`}
          animate={
            prefersReduced
              ? undefined
              : isTyping
              ? { y: [0, 2.5, 0], rotate: [0, 3, 0] }
              : activeField
              ? { rotate: [0, 4, 0] }
              : undefined
          }
          style={{ originX: '113px', originY: '96px' }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        >
          <rect x="105" y="64" width="16" height="7" rx="2" fill="#E9DDC9" />
          <rect
            x="95"
            y="70"
            width="36"
            height="36"
            rx="10"
            fill="#E9DDC9"
            stroke={ink}
            strokeWidth={outlined ? 2 : undefined}
          />
          {/* Eyes (privacy visor blink on password field) */}
          {isPasswordField ? (
            <>
              <line x1="103" y1="86" x2="111" y2="86" stroke="#282522" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="117" y1="86" x2="125" y2="86" stroke="#282522" strokeWidth="2.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="107" cy="86" r="2.5" fill="#282522" />
              <circle cx="121" cy="86" r="2.5" fill="#282522" />
            </>
          )}
          <path
            d={filledCount > 0 ? 'M106 94 Q114 102 122 94' : 'M107 95 Q114 100 121 95'}
            stroke="#5C4033"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Cap */}
          <path
            d="M93 74 C93 62 133 62 133 74 Z"
            fill="#4A9FC4"
            stroke={ink}
            strokeWidth={outlined ? 1.8 : undefined}
          />
        </motion.g>
      </g>
    </svg>
  );
};

const Lego3DEngineerScene = React.lazy(() =>
  import('./Lego3DEngineerScene').then((m) => ({ default: m.Lego3DEngineerScene }))
);

interface LegoEngineerLoaderProps {
  message?: string;
  submessage?: string;
  variant?: 'card' | 'compact' | 'inline';
}

export const LegoEngineerLoader: React.FC<LegoEngineerLoaderProps> = ({
  message = 'Assembling your workspace...',
  submessage = 'Syncing innovations from campus archive.',
  variant = 'card',
}) => {
  if (variant === 'inline') {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="lego-loader-inline"
        className="flex items-center gap-3 px-2 py-2 bg-transparent text-[#5C4033]"
      >
        <div className="shrink-0 w-32 h-24 flex items-center justify-center bg-transparent">
          <React.Suspense fallback={<div className="w-32 h-24 bg-transparent" />}>
            <Lego3DEngineerScene
              className="w-32 h-24"
              ariaLabel={message}
              showBufferingPill={false}
            />
          </React.Suspense>
        </div>
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-[#5C4033] truncate">{message}</p>
          {submessage && <p className="text-xs text-[#8B6B4F] truncate">{submessage}</p>}
        </div>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid="lego-loader-compact"
        className="py-4 px-4 bg-transparent flex flex-col items-center justify-center text-center"
      >
        <React.Suspense
          fallback={<div className="w-full max-w-[300px] h-[190px] bg-transparent" />}
        >
          <Lego3DEngineerScene
            className="w-full max-w-[300px] h-[190px]"
            ariaLabel={message}
            showBufferingPill
          />
        </React.Suspense>
        <p className="font-display text-base font-bold text-[#5C4033] mt-2">{message}</p>
        {submessage && <p className="text-xs text-[#8B6B4F] mt-1">{submessage}</p>}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="lego-loader-full"
      className="px-4 py-8 bg-transparent flex flex-col items-center justify-center text-center"
    >
      <React.Suspense
        fallback={<div className="w-full max-w-[400px] h-[250px] bg-transparent" />}
      >
        <Lego3DEngineerScene
          className="w-full max-w-[400px] h-[250px]"
          ariaLabel={message}
          showBufferingPill
        />
      </React.Suspense>
      <p className="font-display text-lg sm:text-xl font-bold text-[#5C4033] mt-3">{message}</p>
      {submessage && (
        <p className="text-xs sm:text-sm text-[#8B6B4F] mt-1 max-w-md">{submessage}</p>
      )}
    </div>
  );
};
