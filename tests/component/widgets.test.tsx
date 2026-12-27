// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AudiencePicker, SectionNav, ServiceFinder, StatusTimeline, VehiclePicker } from '../../src/components/interactive'
import { FLOW, SERVICES, STATUS_LABEL, rupees } from '../../src/lib/domain'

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
describe('ServiceFinder speed', () => {
  it('shows the target and base fare of the speed picked', async () => {
    wrap(<ServiceFinder />)
    for (const [answer, speed] of [['Tomorrow is fine', 'standard'], ['Within 2 hours', 'same_day'], ['Today', 'express']] as const) {
      await userEvent.click(screen.getByRole('button', { name: answer }))
      const suggestion = within(screen.getByText('We suggest').closest<HTMLElement>('[aria-live]')!)
      expect(suggestion.getByText(SERVICES[speed].eta)).toBeTruthy()
      expect(suggestion.getByText(rupees(SERVICES[speed].base))).toBeTruthy()
    }
  })
})
describe('ServiceFinder answers', () => {
  it('moves the pressed state to the new answer', async () => {
    wrap(<ServiceFinder />)
    const pressed = () => screen.getAllByRole('button', { pressed: true }).map((b) => b.textContent)
    expect(pressed()).toEqual(['Documents', 'Today'])
    await userEvent.click(screen.getByRole('button', { name: 'Several cartons' }))
    await userEvent.click(screen.getByRole('button', { name: 'Tomorrow is fine' }))
    expect(pressed()).toEqual(['Several cartons', 'Tomorrow is fine'])
  })
})
describe('AudiencePicker for riders', () => {
  it('links to sign up with the rider role', async () => {
    wrap(<AudiencePicker />)
    await userEvent.click(screen.getByRole('tab', { name: 'I want to deliver' }))
    expect(screen.getByRole('link', { name: /^Sign/ }).getAttribute('href')).toBe('/signup?role=rider')
  })
})
describe('AudiencePicker panel', () => {
  it('is labelled by the selected tab and offers three services', async () => {
    wrap(<AudiencePicker />)
    await userEvent.click(screen.getByRole('tab', { name: 'An office' }))
    const panel = screen.getByRole('tabpanel', { name: 'An office' })
    expect([...panel.querySelectorAll('a[href^="/services/"]')]).toHaveLength(3)
  })
})
describe('VehiclePicker links', () => {
  it('points each vehicle at a service page', async () => {
    wrap(<VehiclePicker />)
    for (const radio of screen.getAllByRole('radio')) {
      await userEvent.click(radio)
      expect(screen.getByRole('link', { name: /What customers book/ }).getAttribute('href')).toMatch(/^\/services\/(two-wheeler|auto|van-and-mini-truck)$/)
    }
  })
})
describe('StatusTimeline steps', () => {
  it('lists every status in the order a parcel passes them', () => {
    wrap(<StatusTimeline />)
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(FLOW.map((s, i) => `Step ${i + 1}: ${STATUS_LABEL[s]}`))
  })
})
describe('StatusTimeline pick', () => {
  it('keeps the chosen step while time passes', () => {
    vi.useFakeTimers()
    try {
      wrap(<StatusTimeline />)
      act(() => seen([{ target: document.querySelector('ol')!, isIntersecting: true }]))
      fireEvent.click(screen.getByRole('button', { name: /^Step 3/ }))
      act(() => { vi.advanceTimersByTime(20_000) })
      expect(screen.getByRole('button', { pressed: true }).getAttribute('aria-label')).toMatch(/^Step 3/)
    } finally { vi.useRealTimers() }
  })
})
