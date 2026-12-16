/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          950: '#04140f',
          900: '#072219',
          800: '#0c3629',
          700: '#124e3b',
          600: '#17694f',
        },
        navy: {
          950: '#040b18',
          900: '#08152b',
          800: '#0b1f3a',
        },
        emerald: {
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
        },
        azure: {
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px rgba(4, 20, 15, 0.14)',
        premium: '0 20px 50px rgba(4, 20, 15, 0.28)',
        neon: '0 0 30px rgba(16, 185, 129, 0.24)',
      },
    },
  },
  plugins: [],
};
