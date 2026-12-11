/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        safegrid: {
          bg: '#0B1712',
          panel: '#12241C',
          panelHover: '#183025',
          border: '#1F3A2E',
          borderLight: '#2D5543',
          accent: '#34D399',
          accentHover: '#10B981',
          accentMuted: '#065F46',
          text: '#ECFDF5',
          textMuted: '#9CA3AF',
          textDim: '#6B7280',
          danger: '#EF4444',
          dangerBg: '#450A0A',
          warning: '#F59E0B',
          warningBg: '#451A03',
          info: '#3B82F6',
          infoBg: '#172554'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
