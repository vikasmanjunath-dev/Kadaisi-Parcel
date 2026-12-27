// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import * as M from '../../src/pages/site/More'
import { OFFERINGS } from '../../src/content/services'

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
const live = OFFERINGS.find((o) => o.status === 'live')!

describe('a live service', () => {
  it('has Book now and the fare link, and no interest form', () => {
    open('/services/:slug', `/services/${live.slug}`, <M.ServiceDetail />)
    expect(screen.getByRole('link', { name: 'Book now' }).getAttribute('href')).toBe('/signup')
    expect(screen.getByRole('link', { name: 'Check the fare' }).getAttribute('href')).toBe('/pricing')
    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull()
  })
})
