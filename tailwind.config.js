/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        'evolv-bg': '#050816',
        'evolv-surface': 'rgba(15,23,42,0.65)',
        'evolv-primary': '#8B5CF6',
        'evolv-secondary': '#00E5FF',
        'evolv-text': '#F8FAFC',
        'evolv-muted': '#94A3B8'
      },
      fontFamily: {
        sora: ['Orbitron', 'sans-serif'],
        inter: ['Rajdhani', 'sans-serif'],
      },
      boxShadow: {
        'holographic-primary': '0 0 15px rgba(139, 92, 246, 0.3), inset 0 0 10px rgba(139, 92, 246, 0.2)',
        'holographic-secondary': '0 0 15px rgba(0, 229, 255, 0.3), inset 0 0 10px rgba(0, 229, 255, 0.2)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
      }
    },
  },
  plugins: [],
}
