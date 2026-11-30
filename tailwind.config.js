const v = (n) => `var(--${n})`
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(['bg','surface','surface-2','fill','label','label-2','label-3','separator','blue','green','red','orange','purple','pink'].map((n) => [n, v(n)])),
      borderRadius: { control: '12px', btn: '14px', card: '20px', sheet: '28px' },
      boxShadow: { card: v('shadow-card'), float: v('shadow-float'), sheet: v('shadow-sheet') },
      fontSize: {
        large: ['1.875rem', { lineHeight: '2.3125rem', letterSpacing: '-0.4px', fontWeight: '700' }],
        title1: ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.3px', fontWeight: '700' }],
        title2: ['1.375rem', { lineHeight: '1.75rem', letterSpacing: '-0.26px', fontWeight: '600' }],
        title3: ['1.25rem', { lineHeight: '1.5625rem', fontWeight: '600' }],
        headline: ['1.0625rem', { lineHeight: '1.375rem', fontWeight: '600' }],
        body: ['1.0625rem', '1.5rem'], callout: ['1rem', '1.375rem'], subhead: ['1rem', '1.375rem'],
        footnote: ['0.875rem', '1.25rem'], caption: ['0.8125rem', '1.125rem'], tab: ['0.75rem', '1rem'],
      },
    },
  },
}
