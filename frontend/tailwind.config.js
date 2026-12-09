/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Semantic tokens — use these in components instead of raw slate/indigo
        // so surfaces, borders and the accent stay consistent app-wide.
        surface: {
          DEFAULT: '#0f172a', // slate-900 — cards, panels, inputs
          raised:  '#1e293b', // slate-800 — nested blocks, hover fills
        },
        line: 'rgb(51 65 85 / 0.6)', // slate-700 @ 60% — every border/divider
        accent: {
          DEFAULT: '#4f46e5', // indigo-600 — selected, primary actions
          hover:   '#6366f1', // indigo-500
          ring:    '#6366f1', // focus ring
        },
        // Status colours: the emerald-400 and red-400 the app already used for good and bad.
        ok:   '#34d399',
        bad:  '#f87171',
        warn: '#fbbf24', // amber-400: needs a decision (rotation, doubt)
        info: '#38bdf8', // sky-400: a measured reading
        pos: {
          gk:  '#34d399', // emerald-400
          def: '#60a5fa', // blue-400
          mid: '#c084fc', // purple-400
          fwd: '#f87171', // red-400
        },
      },
    },
  },
  plugins: [
    // State variants that also match a forcing class, so the /ui preview page can show
    // hover, focus and active without a pointer: `hov:` = :hover or .is-hover, and so on.
    ({ addVariant }) => {
      addVariant('hov', ['&:hover', '&.is-hover']);
      addVariant('foc', ['&:focus-visible', '&.is-focus']);
      addVariant('act', ['&:active', '&.is-active']);
    },
  ],
}
