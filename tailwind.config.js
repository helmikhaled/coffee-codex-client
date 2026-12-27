/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        // The text colour and two weaker ones, which turn light on dark pages. See styles.scss.
        ink: 'rgb(var(--ink) / <alpha-value>)',
        soft: 'rgb(var(--ink) / 0.74)',
        line: 'rgb(var(--ink) / 0.18)',
        page: 'var(--page)',
      },
      maxWidth: { page: '80rem' },
      fontFamily: {
        sans: ['"Albert Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
