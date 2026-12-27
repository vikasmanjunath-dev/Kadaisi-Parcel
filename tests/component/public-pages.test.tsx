// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import * as P from '../../src/pages/site/Pages'
import { BUSINESS_USE, CANNOT_SEND, CAN_SEND, FAQ_RIDE, PRIVACY, TERMS, VEHICLE_GUIDE } from '../../src/content/site'
import { CANCELLATION, COOKIES, STANDARDS } from '../../src/content/library'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} takeRecords() { return [] } })
  Element.prototype.scrollTo ??= () => {}
})
const open = (page: React.ReactNode) => render(<MemoryRouter>{page}</MemoryRouter>)
const hrefs = () => screen.getAllByRole('link').map((a) => a.getAttribute('href')!)
const headings = () => screen.getAllByRole('heading').map((h) => h.textContent)
const text = () => document.body.textContent!

describe('pricing anchor', () => {
  it('has a section with the id fare-explorer', () => {
    open(<P.Pricing />)
    expect(document.getElementById('fare-explorer')).toBeTruthy()
  })
})
describe('riders page sign-up', () => {
  it('always carries the rider role', () => {
    open(<P.Riders />)
    const signups = hrefs().filter((h) => h.startsWith('/signup'))
    expect(signups.length).toBeGreaterThan(0)
    expect(new Set(signups)).toEqual(new Set(['/signup?role=rider']))
  })
})
describe('riders page vehicles', () => {
  it('has a card for each', () => {
    open(<P.Riders />)
    for (const v of VEHICLE_GUIDE) expect(headings()).toContain(v.title)
  })
})
describe('business page', () => {
  it('links to sign up and to contact, and lists each use', () => {
    open(<P.Business />)
    expect(hrefs()).toContain('/signup')
    expect(hrefs().some((h) => h.startsWith('/contact'))).toBe(true)
    for (const [title] of BUSINESS_USE) expect(headings()).toContain(title)
  })
})
describe('prohibited items', () => {
  it('shows every banned group with its items, and every allowed kind', () => {
    open(<P.Prohibited />)
    for (const g of CANNOT_SEND) { expect(headings()).toContain(g.group); expect(text()).toContain(g.items) }
    for (const item of CAN_SEND) expect(text()).toContain(item)
  })
})
describe('support page', () => {
  it('includes each rider question and a way to write', () => {
    open(<P.Support />)
    for (const f of FAQ_RIDE) expect(text()).toContain(f.q)
    expect(hrefs()).toContain('/contact')
  })
})
describe('policy pages render', () => {
  it.each([['Privacy', P.Privacy, PRIVACY], ['Terms', P.Terms, TERMS], ['Cancellation', P.Cancellation, CANCELLATION], ['Cookies', P.Cookies, COOKIES], ['Standards', P.Standards, STANDARDS]] as const)('%s', (_name, Page, doc) => {
    open(<Page />)
    for (const s of doc) { expect(headings()).toContain(s.heading); expect(text()).toContain(s.body) }
  })
})
