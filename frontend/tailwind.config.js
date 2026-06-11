/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        darkBg: '#090a0f',
        darkCard: '#12141c',
        darkBorder: '#1e2230',
        accentPrimary: '#6366f1',
        accentSuccess: '#10b981',
        accentWarning: '#f59e0b',
        accentMuted: '#94a3b8'
      }
    },
  },
  plugins: [],
}
