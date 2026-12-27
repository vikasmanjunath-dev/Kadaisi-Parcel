// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { SectionNav } from '../../src/components/interactive'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

let seen: (entries: { target: Element; isIntersecting: boolean }[]) => void
const scrolled = vi.fn()
beforeAll(() => {
  vi.stubGlobal('IntersectionObserver', class { constructor(cb: typeof seen) { seen = cb } observe() {} disconnect() {} })
  Element.prototype.scrollIntoView = scrolled
})
const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>)
const ITEMS: [string, string][] = [['one', 'First'], ['two', 'Second']]
const page = () => wrap(<><SectionNav items={ITEMS} />{ITEMS.map(([id]) => <section key={id}><h2 id={id}>{id}</h2></section>)}</>)
const current = () => screen.getByRole('navigation', { name: 'On this page' }).querySelector('[aria-current]')?.textContent

describe('SectionNav', () => {
  it('marks the first section and gives every entry an address', () => {
    page()
    expect(current()).toBe('First')
    expect(screen.getByRole('link', { name: 'Second' }).getAttribute('href')).toBe('#two')
  })
})
describe('SectionNav press', () => {
  it('scrolls the section into view and highlights it', async () => {
    scrolled.mockClear()
    page()
    await userEvent.click(screen.getByRole('link', { name: 'Second' }))
    expect(scrolled).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    expect(current()).toBe('Second')
  })
})
describe('SectionNav while scrolling', () => {
  it('highlights the first section still in view', () => {
    page()
    const [one, two] = [...document.querySelectorAll('section')]
    act(() => seen([{ target: one, isIntersecting: false }, { target: two, isIntersecting: true }]))
    expect(current()).toBe('Second')
    act(() => seen([{ target: one, isIntersecting: true }]))
    expect(current()).toBe('First')
  })
})
