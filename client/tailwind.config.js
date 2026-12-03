/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: {
        ledger: {
          ground: '#0B0C0E',
          rail: '#0D0F12',
          surface: '#121418',
          elevated: '#181B20',
          rule: '#1F2227',
          ruleStrong: '#2C313A',
          ink: '#E6EDF3',
          muted: '#8B949E',
          faint: '#5A626D',
          cobalt: '#2F81F7',
          cobaltHover: '#388BFD',
          green: '#2EA043',
          amber: '#D29922',
          red: '#F85149',
        }
      },
      fontFamily: {
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"SF Mono"', 'Menlo', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.03em',
        tighter: '-0.02em',
        tight: '-0.01em',
      }
    },
  },
  plugins: [],
};
