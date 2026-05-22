/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#2563EB',
          secondary: '#22C55E',
          accent: '#0EA5E9',
          background: '#F8FAFC',
          card: '#FFFFFF',
          dark: '#0F172A',
          light: '#64748B',
          border: '#E2E8F0',
          error: '#EF4444',
          success: '#22C55E',
        },
      },
      boxShadow: {
        soft: '0 20px 60px rgba(15, 23, 42, 0.08)',
        glass: '0 8px 40px rgba(37, 99, 235, 0.12)',
      },
      backgroundImage: {
        'hero-grid':
          'radial-gradient(circle at top left, rgba(37,99,235,0.18), transparent 28%), radial-gradient(circle at top right, rgba(34,197,94,0.16), transparent 24%), linear-gradient(135deg, rgba(248,250,252,1), rgba(239,246,255,1))',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'sans-serif'],
        body: ['"Manrope"', 'sans-serif'],
      },
      animation: {
        float: 'float 5s ease-in-out infinite',
        pulseSlow: 'pulse 4s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
