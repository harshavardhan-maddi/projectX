import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'light' | 'dark';
const KEY = 'px-theme';

/** The theme now: the saved choice, or the device's own setting */
export function currentTheme(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0F0F0F' : '#FAFAFA');
  window.dispatchEvent(new CustomEvent('px-theme', { detail: theme }));
}

/** Switches between light and dark mode, and remembers the choice on this device. */
export const ThemeToggle: React.FC<{ className?: string; withLabel?: boolean }> = ({ className = '', withLabel = false }) => {
  const [theme, setTheme] = useState<Theme>(currentTheme);

  useEffect(() => {
    const sync = () => setTheme(currentTheme());
    window.addEventListener('px-theme', sync);
    // Follow the device's setting until a choice is made here
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystem = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem(KEY)) applyTheme(e.matches ? 'dark' : 'light');
    };
    media.addEventListener?.('change', onSystem);
    return () => {
      window.removeEventListener('px-theme', sync);
      media.removeEventListener?.('change', onSystem);
    };
  }, []);

  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  const toggle = () => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: still switch for now */
    }
    applyTheme(next);
  };

  const label = next === 'dark' ? 'Dark mode' : 'Light mode';
  return (
    <button
      type="button"
      onClick={toggle}
      role="switch"
      aria-checked={theme === 'dark'}
      aria-label={`Switch to ${label.toLowerCase()}`}
      title={`Switch to ${label.toLowerCase()}`}
      className={`relative inline-flex items-center gap-2 p-2 rounded-lg text-soil-700 hover:text-soil-900 hover:bg-soil-100 transition-colors ${className}`}
    >
      <span className="relative w-5 h-5">
        <Sun className={`absolute inset-0 w-5 h-5 transition-all duration-300 ${theme === 'dark' ? 'opacity-0 -rotate-90 scale-50' : 'opacity-100 rotate-0 scale-100'}`} />
        <Moon className={`absolute inset-0 w-5 h-5 transition-all duration-300 ${theme === 'dark' ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 rotate-90 scale-50'}`} />
      </span>
      {withLabel && <span className="text-sm font-medium">{label}</span>}
    </button>
  );
};
