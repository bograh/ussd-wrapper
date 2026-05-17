/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        mtn: { DEFAULT: '#FFCC00', ink: '#1A1A1A' },
        telecel: { DEFAULT: '#E60000', ink: '#FFFFFF' },
        canvas: { DEFAULT: '#FFFFFF', muted: '#F5F5F7' },
        ink: { DEFAULT: '#1A1A1A', soft: '#6B6B70' },
        line: '#E5E5EA',
        success: '#0E7C3A',
        danger: '#C0392B',
      },
      fontFamily: {
        sans: ['System'],
      },
    },
  },
  plugins: [],
};
