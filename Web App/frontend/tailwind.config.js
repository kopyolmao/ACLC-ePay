/** @type {import('tailwindcss').Config} */
// ACLC brand theme: navy primary (#14225A), red accent (#E11D2E).
// blue/indigo/purple are remapped to the navy scale so existing pages inherit the brand.
const navy = {
  50: '#F1F4FB',
  100: '#E3E9F6',
  200: '#C7D2EA',
  300: '#9FB0D7',
  400: '#6C82BC',
  500: '#3F569E',
  600: '#22357F',
  700: '#1A2A66',
  800: '#14225A',
  900: '#0F1B47',
  950: '#0A1233',
};

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        blue: navy,
        indigo: navy,
        purple: navy,
        brand: navy,
        accent: {
          50: '#FDECEE',
          100: '#FAD5D9',
          200: '#F5AAB3',
          300: '#EF7485',
          400: '#E7485D',
          500: '#E11D2E',
          600: '#C41427',
          700: '#A21021',
          800: '#82101D',
          900: '#6B1220',
        },
        canvas: '#F8F9FC',
        line: '#E6E9F2',
        ink: '#0F172A',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
