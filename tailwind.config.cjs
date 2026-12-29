/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './*.{ts,tsx}', './{components,context,hooks,lib,services}/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
};
