/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{html,js,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#6366f1', // Indigo-500
          hover: '#4f46e5',   // Indigo-600
          light: '#818cf8',   // Indigo-400
        },
        secondary: {
          DEFAULT: '#06b6d4', // Cyan-500
          hover: '#0891b2',   // Cyan-600
        },
        dark: {
          DEFAULT: '#0f172a', // Slate-900
          lighter: '#1e293b', // Slate-800
          card: 'rgba(30, 41, 59, 0.7)', // Glassmorphism base
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
