/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Enterprise palette — Navy, Steel Blue, Silver, and Electric Blue.
        // (Token group kept as "wood" so existing utility classes recolor app-wide.)
        wood: {
          dark: '#071B34', // Primary Navy — headings / sidebar top
          medium: '#123E73', // Secondary Navy (muted text, readable)
          warm: '#245C97', // Steel Blue
          light: '#3B82F6', // Electric Blue
          blonde: '#C7CCD5', // Silver
          cream: '#E7EBF0', // Light Silver
          white: '#FFFFFF', // White
        },
        gold: {
          DEFAULT: '#3B82F6', // Electric Blue accent
          light: '#C7CCD5', // Silver
        },
        silver: '#C7CCD5',
        'light-silver': '#E7EBF0',
        sage: '#22C55E', // Success
        terracotta: '#DC2626', // Danger / debt / alerts
        charcoal: '#071B34', // Body text — Primary Navy
      },
      fontFamily: {
        display: ['Inter', 'Cairo', 'sans-serif'],
        sans: ['Inter', 'Cairo', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
        arabic: ['Cairo', 'sans-serif'],
      },
      backgroundImage: {
        'wood-sidebar': 'linear-gradient(180deg, #071B34 0%, #123E73 55%, #1F4E85 100%)',
        'wood-header': 'linear-gradient(135deg, #071B34 0%, #123E73 45%, #245C97 100%)',
        'wood-btn': 'linear-gradient(135deg, #0A2540 0%, #1E5FA8 100%)',
        'wood-bg': 'linear-gradient(135deg, #F5F7FA 0%, #E7EBF0 100%)',
        'wood-card': 'linear-gradient(145deg, #FFFFFF 0%, #F5F7FA 100%)',
        'gold-shine': 'linear-gradient(135deg, #0A2540 0%, #1E5FA8 100%)',
        'rose-shine': 'linear-gradient(135deg, #071B34 0%, #123E73 45%, #245C97 100%)',
      },
      boxShadow: {
        wood: '0 4px 20px rgba(7, 27, 52, 0.08)',
        'wood-lg': '0 12px 40px rgba(7, 27, 52, 0.15)',
        'wood-inset': 'inset 0 1px 0 rgba(255,255,255,0.8)',
        gold: '0 4px 16px rgba(59, 130, 246, 0.2)',
        rose: '0 6px 20px rgba(36, 92, 151, 0.25)',
      },
      borderColor: {
        woodborder: 'rgba(199, 204, 213, 0.4)',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        bloom: {
          '0%': { transform: 'scale(0.96)', opacity: '0.7' },
          '50%': { transform: 'scale(1.02)', opacity: '1' },
          '100%': { transform: 'scale(0.96)', opacity: '0.7' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(226, 74, 106, 0.45)' },
          '50%': { boxShadow: '0 0 0 6px rgba(226, 74, 106, 0)' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        shimmer: 'shimmer 2.5s linear infinite',
        float: 'float 6s ease-in-out infinite',
        bloom: 'bloom 4s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'gradient-shift': 'gradientShift 8s ease infinite',
      },
    },
  },
  plugins: [],
}
