/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F8F2DC',
        panel: '#FBF6E6',
        ink: '#181818',
        green: '#4BA97A',
        orange: '#F6B74B',
        coral: '#EF8B6E',
      },
      fontFamily: {
        display: ['Lalezar', 'Tajawal', 'cursive'],
        body: ['Tajawal', 'sans-serif'],
      },
      boxShadow: {
        sticker: '4px 5px 0 #181818',
        soft: '0 12px 30px rgba(24, 24, 24, 0.10)',
      },
      keyframes: {
        pop: {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        pop: 'pop 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2) both',
        fadeUp: 'fadeUp 0.4s ease both',
      },
    },
  },
  plugins: [],
}
