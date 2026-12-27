// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import * as M from '../../src/pages/site/More'
import { Sitemap } from '../../src/pages/site/Extra'
import { GUIDES } from '../../src/content/library'
import { OFFERINGS, slugify } from '../../src/content/services'
import { AREAS } from '../../src/lib/config'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} takeRecords() { return [] } })
  Element.prototype.scrollTo ??= () => {}
})
const open = (path: string, url: string, page: React.ReactNode) => render(
  <MemoryRouter initialEntries={[url]}><Routes><Route path={path} element={page} /><Route path="*" element={<p>somewhere else</p>} /></Routes></MemoryRouter>)
const hrefs = () => screen.getAllByRole('link').map((a) => a.getAttribute('href'))
const live = OFFERINGS.find((o) => o.status === 'live')!
const planned = OFFERINGS.find((o) => o.status === 'planned')!

describe('a live service', () => {
  it('has Book now and the fare link, and no interest form', () => {
    open('/services/:slug', `/services/${live.slug}`, <M.ServiceDetail />)
    expect(screen.getByRole('link', { name: 'Book now' }).getAttribute('href')).toBe('/signup')
    expect(screen.getByRole('link', { name: 'Check the fare' }).getAttribute('href')).toBe('/pricing')
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
  })
})
describe('a planned service', () => {
  it('says it is not available and takes interest instead', () => {
    open('/services/:slug', `/services/${planned.slug}`, <M.ServiceDetail />)
    expect(screen.getByText('Not available to book yet.')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Book now' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Register interest' }).getAttribute('href')).toBe('#interest')
    expect(screen.getByRole('form', { name: 'Register interest' })).toBeTruthy()
  })
})
describe('unknown addresses', () => {
  it.each([['/services/:slug', '/services/none', <M.ServiceDetail key="s" />], ['/guides/:slug', '/guides/none', <M.Guide key="g" />], ['/areas/:slug', '/areas/none', <M.AreaDetail key="a" />]])('%s leaves %s', (path, url, page) => {
    open(path, url, page)
    expect(screen.getByText('somewhere else')).toBeTruthy()
  })
})
describe('a guide', () => {
  it('has its sections as headings, in order, and a way back', () => {
    const g = GUIDES[0]
    const { container } = open('/guides/:slug', `/guides/${g.slug}`, <M.Guide />)
    expect([...container.querySelectorAll('article h2')].map((h) => h.textContent)).toEqual(g.sections.map((s) => s.heading))
    expect(screen.getByRole('link', { name: 'All guides' }).getAttribute('href')).toBe('/guides')
  })
})
describe('an area page', () => {
  it('has the fare table of its own area', () => {
    const area = Object.keys(AREAS)[1]
    open('/areas/:slug', `/areas/${slugify(area)}`, <M.AreaDetail />)
    expect(screen.getByRole('region', { name: `Fare table for ${area}` })).toBeTruthy()
  })
})
describe('the areas list', () => {
  it('links to each area page', () => {
    open('/areas', '/areas', <M.Areas />)
    for (const a of Object.keys(AREAS)) expect(hrefs()).toContain(`/areas/${slugify(a)}`)
  })
})
describe('contact with a topic', () => {
  it('preselects the topic from the address', () => {
    open('/contact', '/contact?topic=Business%20delivery', <M.Contact />)
    expect((screen.getByLabelText('Topic') as HTMLSelectElement).value).toBe('Business delivery')
  })
})
describe('contact with a made-up topic', () => {
  it('stays on the general question', () => {
    open('/contact', '/contact?topic=Free%20money', <M.Contact />)
    expect((screen.getByLabelText('Topic') as HTMLSelectElement).value).toBe('General question')
    expect(screen.queryByRole('option', { name: 'Free money' })).toBeNull()
  })
})
describe('careers', () => {
  it('sends with the Careers topic', () => {
    open('/careers', '/careers', <M.Careers />)
    expect((screen.getByLabelText('Topic') as HTMLSelectElement).value).toBe('Careers')
  })
})
describe('partners', () => {
  it('uses the rider sign-up address throughout', () => {
    open('/partners', '/partners', <M.Partners />)
    const signups = hrefs().filter((h) => h?.startsWith('/signup'))
    expect(signups.length).toBeGreaterThan(0)
    expect(new Set(signups)).toEqual(new Set(['/signup?role=rider']))
  })
})
describe('services', () => {
  it('links to each offering, live or planned', () => {
    open('/services', '/services', <M.Services />)
    for (const o of OFFERINGS) expect(hrefs()).toContain(`/services/${o.slug}`)
  })
})
describe('sitemap services', () => {
  it('has a link for each offering', () => {
    open('/sitemap', '/sitemap', <Sitemap />)
    for (const o of OFFERINGS) expect(hrefs()).toContain(`/services/${o.slug}`)
  })
})
describe('sitemap guides and areas', () => {
  it('has a link for each', () => {
    open('/sitemap', '/sitemap', <Sitemap />)
    for (const g of GUIDES) expect(hrefs()).toContain(`/guides/${g.slug}`)
    for (const a of Object.keys(AREAS)) expect(hrefs()).toContain(`/areas/${slugify(a)}`)
  })
})
