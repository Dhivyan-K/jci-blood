/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        wine: { 50: '#fff3f3', 100: '#ffe2e2', 500: '#c92d42', 600: '#b41e35', 700: '#92172c', 900: '#52101d' },
        ink: '#27252a',
        muted: '#77747c',
        canvas: '#fbf8f6',
      },
      boxShadow: {
        soft: '0 10px 32px rgba(48, 25, 30, .055)',
        pop: '0 24px 70px rgba(39, 20, 26, .18)',
      },
      fontFamily: {
        sans: ['DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
