/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        surface: {
          50: '#f4f7fb',
          100: '#e4e8f2',
          900: '#0b1221',
        },
        primary: {
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
        },
        accent: {
          500: '#22d3ee',
          600: '#0ea5e9',
        },
      },
      boxShadow: {
        soft: '0 24px 60px -35px rgba(79, 70, 229, 0.45)',
      },
    },
  },
  plugins: [],
}
