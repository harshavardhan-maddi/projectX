import React from 'react';

interface LogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const SimplyCampusLogo: React.FC<LogoProps> = ({ compact = false, size = 'md' }) => {
  const boxClass =
    size === 'lg' ? 'w-10 h-10 rounded-xl' : size === 'sm' ? 'w-7 h-7 rounded-md' : 'w-8 h-8 rounded-lg';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`${boxClass} overflow-hidden bg-[#5C4033] shrink-0 inline-flex items-center justify-center shadow-xs`}
      >
        <img
          src="/assets/aistudio/image_c61f2499.png"
          alt="Simply Campus emblem"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-[1.15]"
        />
      </span>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-[#5C4033]">
          Simply Campus
        </span>
      )}
    </span>
  );
};
