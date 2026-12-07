/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

// Type scale: 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 / 48 / 60. Body copy is
// 16px on a 1.6 line height; headings tighten both leading and tracking.
const fontSize = {
  xs: ['0.75rem', { lineHeight: '1rem' }],
  sm: ['0.875rem', { lineHeight: '1.375rem' }],
  base: ['1rem', { lineHeight: '1.6' }],
  lg: ['1.125rem', { lineHeight: '1.75rem' }],
  xl: ['1.25rem', { lineHeight: '1.75rem', letterSpacing: '-0.01em' }],
  '2xl': ['1.5rem', { lineHeight: '2rem', letterSpacing: '-0.015em' }],
  '3xl': ['1.875rem', { lineHeight: '2.375rem', letterSpacing: '-0.02em' }],
  '4xl': ['2.25rem', { lineHeight: '2.75rem', letterSpacing: '-0.025em' }],
  '5xl': ['3rem', { lineHeight: '3.5rem', letterSpacing: '-0.03em' }],
  '6xl': ['3.75rem', { lineHeight: '4.125rem', letterSpacing: '-0.035em' }],
};

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    fontSize,
    extend: {
      colors: {
        paper: token('paper'),
        surface: token('surface'),
        sunken: token('sunken'),
        ink: token('ink'),
        muted: token('muted'),
        subtle: token('subtle'),
        line: token('line'),
        accent: token('accent'),
        'accent-hover': token('accent-hover'),
        'accent-soft': token('accent-soft'),
        'accent-ink': token('accent-ink'),
        info: token('info'),
        ok: token('ok'),
        warn: token('warn'),
        bad: token('bad'),
      },
      fontFamily: {
        sans: ['"Geist Variable"', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      maxWidth: {
        prose: '68ch',
      },
      boxShadow: {
        xs: '0 1px 2px rgb(var(--shadow) / 0.06)',
        soft: '0 1px 2px rgb(var(--shadow) / 0.05), 0 4px 16px -6px rgb(var(--shadow) / 0.10)',
        lift: '0 2px 4px rgb(var(--shadow) / 0.05), 0 20px 40px -20px rgb(var(--shadow) / 0.28)',
        ring: '0 0 0 4px rgb(var(--accent) / 0.18)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        'fade-in': 'fade-in .2s ease-out',
      },
    },
  },
  plugins: [],
};
