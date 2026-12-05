/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#020817', side: '#050D22', accent: '#3b6bff', violet: '#7c4dff',
        cyan2: '#22d3ee', neon: '#22e58a', mute: '#9db0d6',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
}
