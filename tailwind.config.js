const v = (n) => `rgb(var(--${n}) / <alpha-value>)`
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { bg: v('bg'), panel: v('panel'), line: v('line'), ink: v('ink'), muted: v('muted'), brand: v('brand') },
    fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] } } },
}
