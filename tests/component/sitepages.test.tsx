// @vitest-environment jsdom
import axe from 'axe-core'
import { readFileSync } from 'node:fs'
import { cleanup, render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import * as P from '../../src/pages/site/Pages'
import { GUIDES } from '../../src/content/library'
import { OFFERINGS, slugify } from '../../src/content/services'
import { AREAS } from '../../src/lib/config'

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
  ;(window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} takeRecords() { return [] } }
  Element.prototype.scrollTo ??= () => {}
})
afterEach(cleanup)

// the public routes, as src/main.tsx lists them (a guard test below keeps this table in step with it)
const PAGES: [path: string, name: keyof typeof P, url: string][] = [
  ['services', 'Services', '/services'], ['services/:slug', 'ServiceDetail', `/services/${OFFERINGS[0].slug}`], ['solutions', 'Solutions', '/solutions'],
  ['pricing', 'Pricing', '/pricing'], ['areas', 'Areas', '/areas'], ['areas/:slug', 'AreaDetail', `/areas/${slugify(Object.keys(AREAS)[0])}`],
  ['riders', 'Riders', '/riders'], ['partners', 'Partners', '/partners'], ['business', 'Business', '/business'], ['about', 'About', '/about'],
  ['careers', 'Careers', '/careers'], ['guides', 'Guides', '/guides'], ['guides/:slug', 'Guide', `/guides/${GUIDES[0].slug}`],
  ['support', 'Support', '/support'], ['contact', 'Contact', '/contact'], ['prohibited-items', 'Prohibited', '/prohibited-items'],
  ['privacy', 'Privacy', '/privacy'], ['terms', 'Terms', '/terms'], ['safety', 'Safety', '/safety'], ['how-it-works', 'HowItWorks', '/how-it-works'],
  ['sitemap', 'Sitemap', '/sitemap'], ['cancellation', 'Cancellation', '/cancellation'], ['cookies', 'Cookies', '/cookies'], ['standards', 'Standards', '/standards'],
]

const OFF = ['color-contrast', 'color-contrast-enhanced', 'scrollable-region-focusable', 'region', 'landmark-one-main']

describe('the route table in this test', () => {
  it('is the same as the one in src/main.tsx', () => {
    const src = readFileSync('src/main.tsx', 'utf8')
    const block = /const SITE = Object\.entries\(\{([\s\S]*?)\} as const\)/.exec(src)![1]
    const real = [...block.matchAll(/'?([a-z:/-]+)'?: '(\w+)'/g)].map((m) => `${m[1]}=${m[2]}`).sort()
    expect(PAGES.map(([p, n]) => `${p}=${n}`).sort()).toEqual(real)
  })
})

describe.each(PAGES)('public page /%s', (path, name, url) => {
  it('has one h1, no empty heading, no repeated id and no axe violation that needs layout', async () => {
    const Page = P[name] as () => React.ReactElement
    const { container } = render(<MemoryRouter initialEntries={[url]}><Routes><Route path={`/${path}`} element={<Page />} /></Routes></MemoryRouter>)
    expect(container.querySelectorAll('h1')).toHaveLength(1)
    for (const h of container.querySelectorAll('h1,h2,h3,h4')) expect(h.textContent?.trim(), `empty ${h.tagName}`).toBeTruthy()
    const ids = [...container.querySelectorAll('[id]')].map((e) => e.id)
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
    const result = await axe.run(container, { rules: Object.fromEntries(OFF.map((r) => [r, { enabled: false }])) })
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(' | ')}`)).toEqual([])
  })
})
