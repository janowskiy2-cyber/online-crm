/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        obsidian: {
          950: '#05080f',
          900: '#090d16',
          850: '#0d1322',
          800: '#11192c',
          700: '#17223b',
        },
        crm: {
          dark: '#060911',
          sidebar: '#0a0f1c',
          card: '#0e1525',
          border: 'rgba(255, 255, 255, 0.08)',
          accent: '#3b82f6',
          amoGreen: '#10b981',
          amoYellow: '#f59e0b',
          amoRed: '#ef4444',
          amoPurple: '#8b5cf6',
          amoBlue: '#3b82f6',
        },
      },
      boxShadow: {
        'card': '0 1px 2px 0 rgba(0, 0, 0, 0.08), inset 0 1px 0 0 rgba(255, 255, 255, 0.06)',
        'card-hover': '0 12px 32px -8px rgba(0, 0, 0, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.12)',
        'specular': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.10)',
        'luxury': '0 16px 40px -12px rgba(0, 0, 0, 0.55), inset 0 1px 0 0 rgba(255, 255, 255, 0.10)',
        'luxury-hover': '0 24px 48px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(59, 130, 246, 0.25), inset 0 1px 0 0 rgba(255, 255, 255, 0.16)',
        'glow-blue': '0 0 24px -6px rgba(59, 130, 246, 0.45)',
        'halo-emerald': '0 0 10px rgba(52, 211, 153, 0.65)',
        'halo-amber': '0 0 10px rgba(251, 191, 36, 0.65)',
        'halo-rose': '0 0 12px rgba(244, 63, 94, 0.75)',
        'halo-blue': '0 0 12px rgba(59, 130, 246, 0.7)',
      },
      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
};
