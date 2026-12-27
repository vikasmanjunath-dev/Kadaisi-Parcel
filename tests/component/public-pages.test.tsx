// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import * as P from '../../src/pages/site/Pages'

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
