// @vitest-environment jsdom
import axe from 'axe-core'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { THEME_KEY } from '../../src/lib/theme'

vi.mock('../../src/components/FilmBackground', () => ({ default: () => null }))
vi.mock('../../src/components/SearchPalette', () => ({ default: ({ onClose }: { onClose: () => void }) => <div role="dialog" aria-label="Search the site"><button onClick={onClose}>close search</button></div> }))
import SiteLayout from '../../src/components/SiteLayout'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
  window.scrollTo = (() => {}) as never
})
beforeEach(() => { localStorage.clear(); document.head.querySelectorAll('link[rel=canonical]').forEach((l) => l.remove()) })
afterEach(cleanup)

const at = (url: string) => render(
  <MemoryRouter initialEntries={[url]}><Routes><Route element={<SiteLayout />}><Route path="*" element={<h1>Page body</h1>} /></Route></Routes></MemoryRouter>)
const canonical = () => document.head.querySelector<HTMLLinkElement>('link[rel=canonical]')?.href

describe('canonical address', () => {
  it('is one per page, without a query or a trailing slash', () => {
    at('/pricing/?utm_source=x')
    expect(canonical()).toBe('https://kadaisi-parcel.vercel.app/pricing')
  })
  it('is the bare site address on the home page', () => {
    at('/')
    expect(canonical()).toBe('https://kadaisi-parcel.vercel.app/')
  })
  it('is removed again when the layout goes away', () => {
    const { unmount } = at('/about')
    unmount()
    expect(canonical()).toBeUndefined()
  })
})

describe('theme button', () => {
  it('goes System → Light → Dark → System and saves the choice for the app', async () => {
    at('/about')
    const names: string[] = []
    for (let i = 0; i < 4; i++) {
      const b = screen.getByRole('button', { name: /^Theme: / })
      names.push(b.getAttribute('aria-label')!)
      await userEvent.click(b)
    }
    expect(names).toEqual(['Theme: System', 'Theme: Light', 'Theme: Dark', 'Theme: System'])
    expect(localStorage.getItem(THEME_KEY)).toBe('light')
  })
  it('follows a change made in another tab', async () => {
    at('/about')
    localStorage.setItem(THEME_KEY, 'dark')
    fireEvent(window, new StorageEvent('storage', { key: THEME_KEY }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Theme: Dark' })).toBeTruthy())
  })
})

describe('search', () => {
  it.each([['Ctrl+K', { key: 'k', ctrlKey: true }], ['Cmd+K', { key: 'k', metaKey: true }], ['/', { key: '/' }]])('opens with %s and closes again', async (_n, init) => {
    at('/about')
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.keyDown(document.body, init)
    expect(await screen.findByRole('dialog', { name: 'Search the site' })).toBeTruthy()
    await userEvent.click(screen.getByText('close search'))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('does not steal "/" while someone is typing in a field', async () => {
    render(<MemoryRouter><Routes><Route element={<SiteLayout />}><Route path="*" element={<input aria-label="Box" />} /></Route></Routes></MemoryRouter>)
    fireEvent.keyDown(screen.getByLabelText('Box'), { key: '/' })
    await new Promise((r) => setTimeout(r, 20))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('opens from the header button', async () => {
    at('/about')
    await userEvent.click(screen.getByRole('button', { name: 'Search the site' }))
    expect(await screen.findByRole('dialog')).toBeTruthy()
  })
})

describe('menu and landmarks', () => {
  it('the small-screen menu opens, names what it controls, and closes on Escape', async () => {
    at('/about')
    const b = screen.getByRole('button', { name: 'Menu' })
    expect(b.getAttribute('aria-expanded')).toBe('false')
    await userEvent.click(b)
    expect(b.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('navigation', { name: 'Site menu' }).id).toBe(b.getAttribute('aria-controls'))
    fireEvent.keyDown(window, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('navigation', { name: 'Site menu' })).toBeNull())
  })
  it('has a skip link to the content, one main, and no inner-page "Keep exploring" on the home page', () => {
    const { unmount } = at('/')
    expect(screen.getByText('Skip to content').getAttribute('href')).toBe('#content')
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.queryByRole('complementary', { name: 'Explore' })).toBeNull()
    unmount()
    at('/about')
    expect(screen.getByRole('complementary', { name: 'Explore' })).toBeTruthy()
  })
  it('has no axe violation that needs no layout', async () => {
    const { container } = at('/about')
    const r = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 2).join(' | ')}`)).toEqual([])
  })
})
