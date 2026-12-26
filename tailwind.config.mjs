/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // Dark mode: the "dark" class on <html> (see the theme toggle). The soil and sky
  // colours are CSS variables (src/index.css), so they switch with it.
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Neutrals — soft black to white (reversed in dark mode). Text, borders, surfaces, primary buttons.
        soil: {
          50: 'rgb(var(--soil-50) / <alpha-value>)',
          100: 'rgb(var(--soil-100) / <alpha-value>)',
          200: 'rgb(var(--soil-200) / <alpha-value>)',
          300: 'rgb(var(--soil-300) / <alpha-value>)',
          400: 'rgb(var(--soil-400) / <alpha-value>)',
          500: 'rgb(var(--soil-500) / <alpha-value>)',
          600: 'rgb(var(--soil-600) / <alpha-value>)',
          700: 'rgb(var(--soil-700) / <alpha-value>)',
          800: 'rgb(var(--soil-800) / <alpha-value>)',
          900: 'rgb(var(--soil-900) / <alpha-value>)',
          950: 'rgb(var(--soil-950) / <alpha-value>)',
        },
        // Accent — soft red. Buttons, links, focus, highlights.
        sky: {
          50: 'rgb(var(--sky-50) / <alpha-value>)',
          100: 'rgb(var(--sky-100) / <alpha-value>)',
          200: 'rgb(var(--sky-200) / <alpha-value>)',
          300: 'rgb(var(--sky-300) / <alpha-value>)',
          400: 'rgb(var(--sky-400) / <alpha-value>)',
          500: 'rgb(var(--sky-500) / <alpha-value>)',
          600: 'rgb(var(--sky-600) / <alpha-value>)',
          700: 'rgb(var(--sky-700) / <alpha-value>)',
          800: 'rgb(var(--sky-800) / <alpha-value>)',
          900: 'rgb(var(--sky-900) / <alpha-value>)',
          950: 'rgb(var(--sky-950) / <alpha-value>)',
        },
        // Canvas
        cream: {
          50: '#FFFFFF',
          100: '#FAFAFA',
          200: '#F0F0F0',
          300: '#E5E5E5',
          400: '#D4D4D4',
          500: '#A3A3A3',
        },
        sand: {
          light: '#F4F4F4',
          DEFAULT: '#E5E5E5',
          dark: '#D4D4D4',
        },
        brand: {
          dark: '#171717',
          soil: '#262626',
          earth: '#737373',
          sky: '#EEAAAA',
          deepsky: '#C94A4A',
          cream: '#FAFAFA',
          sand: '#E5E5E5',
        },
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'Manrope', 'system-ui', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px rgba(16, 15, 14, 0.05)',
        'card': '0 1px 2px rgba(16, 15, 14, 0.04), 0 4px 12px -4px rgba(16, 15, 14, 0.08)',
        'elevated': '0 2px 4px rgba(16, 15, 14, 0.04), 0 12px 28px -8px rgba(16, 15, 14, 0.14)',
        // Kept for the floating mobile action button
        'lego': '0 1px 0 rgba(255, 255, 255, 0.08) inset, 0 6px 16px -4px rgba(16, 15, 14, 0.35)',
        'lego-soil': '0 6px 16px -4px rgba(16, 15, 14, 0.35)',
      },
      transitionTimingFunction: {
        'out-soft': 'cubic-bezier(0.2, 0, 0, 1)',
        'spring': 'cubic-bezier(0.34, 1.4, 0.64, 1)',
      },
      animation: {
        'lego-bounce': 'legoBounce 1.5s ease-in-out infinite',
        'lego-snap': 'legoSnap 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
        'pulse-subtle': 'pulseSubtle 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'drawer-in': 'drawerIn 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
        'fade-in': 'fadeIn 0.2s ease-out',
        // Ads: four blinks, 2 seconds in all, each time an ad appears
        'ad-blink': 'adBlink 0.5s ease-in-out 4',
      },
      keyframes: {
        legoBounce: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        legoSnap: {
          '0%': { transform: 'translateY(-18px) scale(0.92)', opacity: '0' },
          '70%': { transform: 'translateY(2px) scale(1.02)', opacity: '1' },
          '100%': { transform: 'translateY(0) scale(1)', opacity: '1' },
        },
        drawerIn: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        adBlink: {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(201, 74, 74, 0)' },
          '50%': { opacity: '0.45', boxShadow: '0 0 0 4px rgba(201, 74, 74, 0.45)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
}
