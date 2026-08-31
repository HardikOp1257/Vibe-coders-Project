/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0A121C',
        panel: '#0F1D2E',
        accent: '#FF9F1C',
        trace: '#4CD9E0',
      },
    },
  },
  plugins: [],
};
