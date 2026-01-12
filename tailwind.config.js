/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        critical: '#DC2626',
        warning: '#F59E0B',
        healthy: '#10B981',
        info: '#3B82F6',
      }
    },
  },
  plugins: [],
}
