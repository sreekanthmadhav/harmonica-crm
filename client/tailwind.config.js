/** Harmonica brand: black / white / signal red, IBM Plex Sans. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'] },
      colors: {
        brand: { DEFAULT: '#CC0000', 50: '#fdeeee', 100: '#fbd5d5', 500: '#e01b1b', 600: '#CC0000', 700: '#a30000', 800: '#7a0000' },
        ink: { DEFAULT: '#111111', 900: '#0a0a0a', 800: '#161616', 700: '#1f1f1f', 600: '#2a2a2a' },
        phase: { r: '#e53935', y: '#f9a825', b: '#1e88e5' },
      },
      boxShadow: { card: '0 1px 2px rgba(16,16,16,.04), 0 1px 3px rgba(16,16,16,.06)', pop: '0 12px 40px rgba(0,0,0,.18)' },
      keyframes: { 'slide-in': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } }, 'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } } },
      animation: { 'slide-in': 'slide-in .22s ease-out', 'fade-in': 'fade-in .15s ease-out' },
    },
  },
  plugins: [],
};
