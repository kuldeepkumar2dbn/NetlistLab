import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        'foreground-secondary': 'var(--foreground-secondary)',
        card: 'var(--card)',
        secondary: 'var(--secondary)',
        'surface-subtle': 'var(--surface-subtle)',
        muted: 'var(--muted)',
        border: 'var(--border)',
        primary: 'var(--primary)',
        'primary-hover': 'var(--primary-hover)',
        'btn-primary': 'var(--btn-primary)',
        'btn-primary-hover': 'var(--btn-primary-hover)',
        'brand-blue': 'var(--brand-blue)',
        'brand-blue-hover': 'var(--brand-blue-hover)',
        'brand-red': 'var(--brand-red)',
        'brand-red-cta': 'var(--brand-red-cta)',
        'brand-red-hover': 'var(--brand-red-hover)',
        crimson: 'var(--crimson)',
        'crimson-hover': 'var(--crimson-hover)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
