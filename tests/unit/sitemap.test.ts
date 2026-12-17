import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GUIDES } from '../../src/content/library'
import { OFFERINGS, slugify } from '../../src/content/services'
import { AREAS } from '../../src/lib/config'

const SITE = 'https://kadaisi-parcel.vercel.app'
const PAGES = ['', 'services', 'solutions', 'pricing', 'areas', 'riders', 'partners', 'business', 'about', 'careers', 'guides', 'support', 'contact', 'prohibited-items', 'privacy', 'terms', 'safety', 'cancellation', 'cookies', 'standards', 'how-it-works', 'sitemap', 'track']
const paths = () => [
  ...PAGES.map((p) => `/${p}`),
  ...OFFERINGS.filter((o) => o.status === 'live').map((o) => `/services/${o.slug}`),
  ...Object.keys(AREAS).map((a) => `/areas/${slugify(a)}`),
  ...GUIDES.map((g) => `/guides/${g.slug}`),
]
const xml = () => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths().map((p) => `  <url><loc>${SITE}${p === '/' ? '/' : p}</loc></url>`).join('\n')}\n</urlset>\n`

describe('sitemap.xml', () => {
  // after adding a page, guide, area or live service: UPDATE_SITEMAP=1 npx vitest run tests/unit/sitemap.test.ts
  it('lists every public page and nothing else', () => {
    if (process.env.UPDATE_SITEMAP) writeFileSync('public/sitemap.xml', xml())
    expect(readFileSync('public/sitemap.xml', 'utf8')).toBe(xml())
  })
  it('is announced in robots.txt', () => {
    expect(readFileSync('public/robots.txt', 'utf8')).toContain(`Sitemap: ${SITE}/sitemap.xml`)
  })
  it('keeps private and per-parcel pages out of search results, but not the tracking page itself', () => {
    const robots = readFileSync('public/robots.txt', 'utf8').split('\n')
    for (const rule of ['Disallow: /app', 'Disallow: /reset', 'Disallow: /track/']) expect(robots).toContain(rule)
    expect(robots).not.toContain('Disallow: /track')
  })
})
