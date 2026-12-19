import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GUIDES } from '../../src/content/library'
import { OFFERINGS, slugify } from '../../src/content/services'
import { AREAS } from '../../src/lib/config'

// Every link written into the content and the page files must lead somewhere: a page in the sitemap, one of the generated
// service, guide or area pages, or one of the app's own routes. A link to a page that was renamed would be a dead end for a visitor.
const sitemap = new Set([...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]))
const own = new Set(['/', '/track', '/login', '/signup', '/forgot', '/reset', '/world', '/app', '/app/book', '/app/map', '/app/find', '/app/profile'])
const generated = (p: string) =>
  (/^\/services\/(.+)$/.exec(p) && OFFERINGS.some((o) => o.slug === p.slice(10))) ||
  (/^\/guides\/(.+)$/.exec(p) && GUIDES.some((g) => g.slug === p.slice(8))) ||
  (/^\/areas\/(.+)$/.exec(p) && Object.keys(AREAS).some((a) => slugify(a) === p.slice(7))) ||
  /^\/track\/KP\d{10}$/.test(p)

const files = ['src/content', 'src/pages/site', 'src/components'].flatMap((d) => readdirSync(d).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f}`))
// any quoted or backticked string that is a plain path: /pricing, /services/same-day, '/guides/pack-a-parcel#fragile'
const found = files.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/["'`](\/[a-z0-9][a-z0-9\-/]*)(?:[#?][^"'`]*)?["'`]/g)].map((m) => [f, m[1].replace(/\/$/, '') || '/'] as const))

describe('links written into the site', () => {
  it('are found by this test at all', () => expect(found.length).toBeGreaterThan(80))
  it('all lead to a page that exists', () => {
    const dead = found.filter(([, p]) => !sitemap.has(p) && !own.has(p) && !generated(p))
    expect(dead.map(([f, p]) => `${f}: ${p}`)).toEqual([])
  })
})
