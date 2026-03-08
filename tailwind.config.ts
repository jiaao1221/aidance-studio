import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';

const config: Config = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        lightbg: '#F3F4F6',
        lightcyan: '#06B6D4',
        lightpink: '#EC4899',
        lightpurple: '#8B5CF6',
        darkbg: '#0B0C10',
        darkcyan: '#45F3FF',
        darkpink: '#F92672',
        darkpurple: '#9D4EDD',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [typography],
};

export default config;
