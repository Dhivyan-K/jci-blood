/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // ~70% of the interface: blood reds, blush and warm neutrals.
        blood: {
          50: '#FFF1F1',
          100: '#FFE0E0',
          200: '#FDC4C6',
          300: '#F9979C',
          400: '#EE5C66',
          500: '#DC2F45',
          600: '#C21833',
          700: '#9E1229',
          800: '#7A0F22',
          900: '#560B18',
          950: '#380710',
        },
        blush: {
          50: '#FFF9F8',
          100: '#FEF0EF',
          200: '#FBE0DF',
        },
        warm: {
          50: '#FAF8F7',
          100: '#F2EEEC',
          200: '#E5DFDC',
          300: '#CFC7C3',
          400: '#A39A96',
          500: '#7A716D',
          600: '#5C5450',
          700: '#433D3A',
          800: '#2C2725',
          900: '#1A1615',
        },
        // ~30% of the interface: the JCI colour. Values live in CSS variables
        // (src/styles/index.css) so the real brand colour can be set in one place.
        jci: {
          DEFAULT: 'rgb(var(--jci-rgb) / <alpha-value>)',
          deep: 'rgb(var(--jci-deep-rgb) / <alpha-value>)',
          soft: 'rgb(var(--jci-soft-rgb) / <alpha-value>)',
        },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        pill: '0 1px 2px rgba(86,11,24,0.06), 0 10px 30px -10px rgba(86,11,24,0.25)',
        soft: '0 1px 2px rgba(86,11,24,0.05), 0 18px 40px -18px rgba(86,11,24,0.22)',
        panel: '0 2px 4px rgba(56,7,16,0.1), 0 32px 60px -24px rgba(122,15,34,0.55)',
        button: '0 10px 24px -10px rgba(194,24,51,0.7)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        shimmer: 'shimmer 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
