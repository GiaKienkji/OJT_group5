/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb', // Royal Blue
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        ai: {
          50: '#faf5ff',
          100: '#f3e8ff',
          500: '#a855f7',
          600: '#9333ea',
          700: '#7e22ce',
          800: '#6b21a8',
          900: '#581c87',
          950: '#3b0764',
        },
        surface: {
          page: '#F5F7FB',
          card: '#FFFFFF',
          border: '#E6EAF2',
          darkPage: '#0B1120',
          darkCard: '#131F37',
          darkBorder: '#1E293B',
        }
      },
      fontFamily: {
        sans: ["'Be Vietnam Pro'", "'Plus Jakarta Sans'", 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'soft-xs': '0 1px 2px 0 rgba(16, 24, 40, 0.05)',
        'soft-sm': '0 1px 3px 0 rgba(16, 24, 40, 0.1), 0 1px 2px -1px rgba(16, 24, 40, 0.1)',
        'soft-md': '0 4px 6px -1px rgba(37, 99, 235, 0.08), 0 2px 4px -2px rgba(16, 24, 40, 0.06)',
        'soft-lg': '0 10px 15px -3px rgba(37, 99, 235, 0.1), 0 4px 6px -4px rgba(16, 24, 40, 0.05)',
        'glow-blue': '0 0 20px -3px rgba(37, 99, 235, 0.35)',
        'glow-purple': '0 0 20px -3px rgba(124, 58, 237, 0.35)',
      }
    },
  },
  plugins: [],
}
