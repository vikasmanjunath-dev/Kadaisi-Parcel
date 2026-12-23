const v = (n) => `var(--${n})`
const text = {
  large: ['2.125rem', { lineHeight: '2.5625rem', letterSpacing: '-0.4px', fontWeight: '700' }],
  title1: ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.3px', fontWeight: '700' }],
  title2: ['1.375rem', { lineHeight: '1.75rem', letterSpacing: '-0.26px', fontWeight: '600' }],
  title3: ['1.25rem', { lineHeight: '1.5625rem', fontWeight: '600' }],
  headline: ['1.0625rem', { lineHeight: '1.375rem', fontWeight: '600' }],
  body: ['1.0625rem', '1.375rem'], callout: ['1rem', '1.3125rem'], subhead: ['0.9375rem', '1.25rem'],
  footnote: ['0.8125rem', '1.125rem'], caption: ['0.75rem', '1rem'], tab: ['0.75rem', '1rem'],
}
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(['bg','surface','surface-2','fill','label','label-2','label-3','separator','blue','green','red','orange','purple','pink'].map((n) => [n, v(n)])),
      borderRadius: { control: '12px', btn: '14px', card: '20px', sheet: '28px' },
      boxShadow: { card: v('shadow-card'), float: v('shadow-float'), sheet: v('shadow-sheet'), knob: v('shadow-knob') },
      // `text-size-x` is the size of `text-x` alone: line height, weight and tracking stay the element's own
      fontSize: { ...text, ...Object.fromEntries(Object.entries(text).map(([n, [size]]) => [`size-${n}`, size])) },
    },
  },
}
