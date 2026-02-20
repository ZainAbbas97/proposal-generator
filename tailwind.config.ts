import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}'
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)'
        },
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)'
        },
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)'
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)'
        }
      },
      borderRadius: {
        lg: '0.85rem',
        md: '0.7rem',
        sm: '0.55rem'
      },
      boxShadow: {
        violet: '0 0 0 1px rgba(139,92,246,0.22), 0 0 36px rgba(124,58,237,0.25)',
        chip: '0 0 0 1px color-mix(in srgb, var(--tool-accent) 38%, transparent), 0 0 28px color-mix(in srgb, var(--tool-accent) 20%, transparent)'
      },
      keyframes: {
        'soft-pulse': {
          '0%, 100%': { opacity: '0.45', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.02)' }
        }
      },
      animation: {
        'soft-pulse': 'soft-pulse 6s ease-in-out infinite'
      }
    }
  },
  plugins: [require('tailwindcss-animate')]
};

export default config;
