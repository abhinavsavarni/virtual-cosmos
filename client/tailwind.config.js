/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cosmos: {
          deep: '#07111f',
          panel: '#0f1d35',
          accent: '#7dd3fc',
          glow: '#facc15',
        },
      },
      boxShadow: {
        glow: '0 0 40px rgba(125, 211, 252, 0.18)',
      },
    },
  },
  plugins: [],
};
