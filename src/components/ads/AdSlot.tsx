import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { api } from '../../services/api';
import type { Advertisement, AdTheme } from '../../types';
import { pictureSrc } from '../../types/media';

export const AD_THEMES: Record<AdTheme, { label: string; bg: string; button: string }> = {
  red: { label: 'Red', bg: 'bg-gradient-to-r from-rose-600 to-red-500', button: 'bg-white text-rose-700' },
  blue: { label: 'Blue', bg: 'bg-gradient-to-r from-blue-600 to-indigo-600', button: 'bg-white text-blue-700' },
  green: { label: 'Green', bg: 'bg-gradient-to-r from-emerald-600 to-teal-500', button: 'bg-white text-emerald-700' },
  amber: { label: 'Amber', bg: 'bg-gradient-to-r from-amber-500 to-orange-500', button: 'bg-white text-amber-700' },
  purple: { label: 'Purple', bg: 'bg-gradient-to-r from-violet-600 to-fuchsia-600', button: 'bg-white text-violet-700' },
  dark: { label: 'Dark', bg: 'bg-gradient-to-r from-neutral-900 to-neutral-700', button: 'bg-white text-neutral-900' },
};

const isInternal = (link: string) => link.startsWith('/') && !link.startsWith('//');

const AdTag: React.FC<{ light?: boolean }> = ({ light }) => (
  <span
    className={`absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
      light ? 'bg-white/85 text-soil-700' : 'bg-black/35 text-white'
    }`}
  >
    Ad
  </span>
);

const CtaButton: React.FC<{ ad: Advertisement; className: string }> = ({ ad, className }) => (
  <span className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-bold shadow-sm shrink-0 ${className}`}>
    {ad.buttonLabel || 'Learn more'}
    {!isInternal(ad.linkUrl) && <ExternalLink className="w-3 h-3" />}
  </span>
);

/** One advertisement, drawn for its type. Clicking calls onOpen. */
export const AdView: React.FC<{ ad: Advertisement; onOpen?: () => void; className?: string }> = ({ ad, onOpen, className = '' }) => {
  const theme = AD_THEMES[ad.theme] ?? AD_THEMES.red;
  const shell = `relative block w-full text-left overflow-hidden rounded-2xl shadow-subtle focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-300 ${className}`;
  const label = `Advertisement: ${ad.title}`;

  if (ad.type === 'image') {
    return (
      <button type="button" onClick={onOpen} aria-label={label} className={`${shell} bg-soil-100`}>
        <AdTag />
        <img src={pictureSrc(ad.imageUrl)} alt={ad.title} className="w-full aspect-[3/1] sm:aspect-[5/1] object-cover" />
      </button>
    );
  }

  if (ad.type === 'video') {
    return (
      <button type="button" onClick={onOpen} aria-label={label} className={`${shell} bg-black`}>
        <AdTag />
        <video
          src={ad.videoUrl}
          poster={pictureSrc(ad.imageUrl)}
          autoPlay
          muted
          loop
          playsInline
          className="w-full aspect-[16/7] sm:aspect-[5/1] object-cover opacity-90"
        />
        <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 flex items-end justify-between gap-3 bg-gradient-to-t from-black/75 to-transparent">
          <div className="min-w-0">
            <p className="text-white font-bold text-sm sm:text-base truncate">{ad.title}</p>
            {ad.body && <p className="text-white/85 text-xs truncate">{ad.body}</p>}
          </div>
          <CtaButton ad={ad} className="bg-white text-soil-900" />
        </div>
      </button>
    );
  }

  if (ad.type === 'card') {
    return (
      <button type="button" onClick={onOpen} aria-label={label} className={`${shell} bg-white border border-soil-200 flex items-stretch min-h-[7rem]`}>
        <AdTag light />
        {/* The text sets the height; the picture fills its side */}
        <div className="relative w-28 sm:w-44 shrink-0 bg-soil-100">
          <img src={pictureSrc(ad.imageUrl)} alt="" className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="flex-1 min-w-0 p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
          <div className="min-w-0 flex-1 pr-6">
            <p className="font-bold text-sm sm:text-base text-soil-950 font-display leading-snug">{ad.title}</p>
            {ad.body && <p className="text-xs text-soil-600 mt-0.5 line-clamp-2">{ad.body}</p>}
          </div>
          <CtaButton ad={ad} className="bg-sky-600 text-cream-100 self-start sm:self-center" />
        </div>
      </button>
    );
  }

  // text
  return (
    <button type="button" onClick={onOpen} aria-label={label} className={`${shell} ${theme.bg}`}>
      <AdTag />
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
        <div className="min-w-0 flex-1 pr-6">
          <p className="font-extrabold text-base sm:text-lg text-white font-display leading-snug">{ad.title}</p>
          {ad.body && <p className="text-sm text-white/90 mt-0.5">{ad.body}</p>}
        </div>
        <CtaButton ad={ad} className={`${theme.button} self-start sm:self-center`} />
      </div>
    </button>
  );
};

/**
 * The ad area at the bottom of a page. Shows the active ads for this placement
 * one at a time; each blinks for 2 seconds when it appears, stays for its
 * display time, then the next one comes. A click opens the ad's link.
 */
export const AdSlot: React.FC<{ placement: 'explore' | 'dashboard'; className?: string }> = ({ placement, className = '' }) => {
  const navigate = useNavigate();
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    api.ads
      .list(placement)
      .then((list) => alive && setAds(list))
      .catch(() => undefined); // ads are optional: never break the page
    return () => {
      alive = false;
    };
  }, [placement]);

  const ad = ads.length ? ads[index % ads.length] : undefined;

  // Next ad after this one's display time; the blink restarts every time one appears
  useEffect(() => {
    if (!ad) return;
    const timer = window.setTimeout(() => {
      setIndex((i) => (i + 1) % ads.length);
      setRound((r) => r + 1);
    }, Math.max(3, ad.displaySeconds) * 1000);
    return () => window.clearTimeout(timer);
  }, [ad, ads.length, round]);

  if (!ad) return null;

  const open = () => {
    api.ads.click(ad.id).catch(() => undefined);
    if (isInternal(ad.linkUrl)) navigate(ad.linkUrl);
    else window.open(ad.linkUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <aside aria-label="Advertisement" className={`mt-10 ${className}`}>
      <div key={`${ad.id}-${round}`} className="rounded-2xl motion-safe:animate-ad-blink">
        <AdView ad={ad} onOpen={open} />
      </div>
      {ads.length > 1 && (
        <div className="flex justify-center gap-1.5 mt-2.5">
          {ads.map((a, i) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                setIndex(i);
                setRound((r) => r + 1);
              }}
              aria-label={`Show ad ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${i === index % ads.length ? 'w-5 bg-sky-600' : 'w-1.5 bg-soil-300 hover:bg-soil-400'}`}
            />
          ))}
        </div>
      )}
    </aside>
  );
};
