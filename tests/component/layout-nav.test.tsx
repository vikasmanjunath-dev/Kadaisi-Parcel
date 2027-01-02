// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import SiteLayout from '../../src/components/SiteLayout'
import { APP_NAME } from '../../src/lib/config'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

vi.mock('../../src/components/FilmBackground', () => ({ default: () => null }))
beforeAll(() => { window.scrollTo = (() => {}) as never })
const at = (url: string) => render(<MemoryRouter initialEntries={[url]}><Routes><Route element={<SiteLayout />}><Route path="*" element={<h1>Page body</h1>} /></Route></Routes></MemoryRouter>)

describe('current page', () => {
  it('is marked in the site menu', () => {
    at('/pricing')
    const marked = [...document.querySelectorAll('nav a[aria-current="page"]')].map((a) => a.getAttribute('href'))
    expect(marked.length).toBeGreaterThan(0)
    expect(new Set(marked)).toEqual(new Set(['/pricing']))
  })
})
describe('footer line', () => {
  it('has this year', () => {
    at('/about')
    expect(screen.getByRole('contentinfo').textContent).toContain(`© ${new Date().getFullYear()} ${APP_NAME} · Chennai`)
  })
})
describe('phone menu', () => {
  it('gives the keyboard back to its button when Escape closes it', () => {
    at('/about')
    const button = screen.getByRole('button', { name: 'Menu' })
    fireEvent.click(button)
    document.querySelector<HTMLElement>('#menu a')!.focus()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button)
  })
})
