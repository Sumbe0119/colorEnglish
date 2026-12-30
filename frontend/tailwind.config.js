/**
 * Өнгөнүүд CSS хувьсагчаас (globals.css :root = бараан, .theme-light = цайвар).
 * `rgb(var(--x) / <alpha-value>)` хэлбэр нь bg-brand/10 гэх мэт opacity-г хадгална.
 */
const v = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        // Гадаргуу — давхарга бүр илүү ялгагдана (хар-саарал биш, хөхөвтөр)
        ink: {
          950: v('ink-950'),
          900: v('ink-900'),
          800: v('ink-800'),
          700: v('ink-700'),
          600: v('ink-600'),
          500: v('ink-500'),
        },
        // Текст — secondary ч уншигдахуйц тод
        mist: {
          500: v('mist-500'),
          400: v('mist-400'),
          300: v('mist-300'),
          200: v('mist-200'),
          100: v('mist-100'),
          50: v('mist-50'),
        },
        // Өгүүлбэрийн гишүүдийг ялгах "color-coding" систем
        subject: { DEFAULT: v('subject'), dim: '#2A4A7A' },
        verb: { DEFAULT: v('verb'), dim: '#6B4536' },
        object: { DEFAULT: v('object'), dim: '#1F5C45' },
        modifier: { DEFAULT: v('modifier'), dim: '#6B5A2C' },
        // Brand — тод цэнхэр, хар дээр илүү ялгарна
        brand: {
          DEFAULT: v('brand'),
          hover: v('brand-hover'),
          muted: v('brand-muted'),
          // "chunky" товчны доод ирмэг (дарахад доош суух сүүдэр)
          shade: v('brand-shade'),
        },
        danger: v('danger'),
        success: v('success'),
        warning: v('warning'),
      },
      fontFamily: {
        // globals.css-ийн @font-face (fontpool). Гарчиг: Nunito 700/800, бичвэр: Andika 400/700
        display: ['Nunito', 'system-ui', 'sans-serif'],
        body: ['Andika', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        xl: '14px',
        '2xl': '20px',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(79, 140, 255, 0.25), 0 8px 28px rgba(79, 140, 255, 0.12)',
        card: '0 1px 0 rgba(255,255,255,0.04), 0 8px 24px rgba(0,0,0,0.35)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'word-cycle': {
          '0%, 100%': { opacity: '0' },
          '10%, 30%': { opacity: '1' },
        },
        'lazy-skill-fill': {
          from: { width: '0%' },
          to: { width: '100%' },
        },
        // Гялтганасан skeleton туяа — зүүнээс баруун тийш гүйнэ, төгсгөлд нь богино завсарлага
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '70%, 100%': { transform: 'translateX(100%)' },
        },
        // Footer-ийн цэгэн газрын зураг — цэгүүд зөөлөн анивчина
        'dot-blink': {
          '0%, 100%': { opacity: '0.25' },
          '50%': { opacity: '1' },
        },
      },
      animation: {
        shimmer: 'shimmer 2.4s ease-in-out infinite',
        'dot-blink': 'dot-blink 3.2s ease-in-out infinite',
        'fade-up': 'fade-up 0.5s ease-out forwards',
        'lazy-skill-fill': 'lazy-skill-fill 4.5s linear forwards',
      },
    },
  },
  plugins: [],
};
