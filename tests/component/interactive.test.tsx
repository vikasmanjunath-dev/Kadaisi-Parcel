// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { AudiencePicker, FareExplorer, ServiceFinder, StatusTimeline, TrackBox, VehiclePicker } from '../../src/components/interactive'
import { FLOW, farePaise, rupees } from '../../src/lib/domain'

let visible: (v: boolean) => void = () => {}
beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
  class IO { cb: IntersectionObserverCallback; constructor(cb: IntersectionObserverCallback) { this.cb = cb; visible = (v) => cb([{ isIntersecting: v } as IntersectionObserverEntry], this as unknown as IntersectionObserver) } observe() {} disconnect() {} unobserve() {} takeRecords() { return [] } }
  ;(window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = IO
})
afterEach(() => { cleanup(); vi.useRealTimers() })
const Where = () => { const l = useLocation(); return <p data-testid="where">{l.pathname}</p> }
const wrap = (ui: React.ReactNode) => render(<MemoryRouter>{ui}<Routes><Route path="*" element={<Where />} /></Routes></MemoryRouter>)

describe('TrackBox', () => {
  it('goes to the parcel for a number typed in lower case with spaces', async () => {
    wrap(<TrackBox />)
    await userEvent.type(screen.getByLabelText('Tracking number'), 'kp 0123-456789')
    await userEvent.click(screen.getByRole('button', { name: 'Track' }))
    expect(screen.getByTestId('where').textContent).toBe('/track/KP0123456789')
  })
  it.each(['', 'KP123', 'AB0123456789', 'KP01234567890'])('stays and explains for "%s"', async (v) => {
    wrap(<TrackBox />)
    if (v) await userEvent.type(screen.getByLabelText('Tracking number'), v)
    await userEvent.click(screen.getByRole('button', { name: 'Track' }))
    expect(screen.getByText('A tracking number is KP followed by 10 digits.')).toBeTruthy()
    expect(screen.getByTestId('where').textContent).toBe('/')
  })
})

describe('FareExplorer', () => {
  const total = () => screen.getByText('Total for this trip').closest('div')!.querySelector('dd')!.textContent
  it('starts at 8 km, 2 kg, Express and shows the real formula result', () => {
    wrap(<FareExplorer />)
    expect(total()).toBe(rupees(farePaise(8, 2, 'express')))
  })
  it('follows the sliders and the chosen speed, for several combinations', () => {
    wrap(<FareExplorer />)
    for (const [km, kg, label, key] of [[1, 1, 'Standard', 'standard'], [30, 30, 'Rush', 'same_day'], [12.5, 7, 'Express', 'express']] as const) {
      fireEvent.change(screen.getByLabelText('Road distance'), { target: { value: String(km) } })
      fireEvent.change(screen.getByLabelText('Weight'), { target: { value: String(kg) } })
      fireEvent.click(within(screen.getByRole('radiogroup', { name: 'Compare speeds' })).getByRole('radio', { name: new RegExp(`^${label}`) }))
      expect(total()).toBe(rupees(farePaise(km, kg, key)))
    }
  })
  it('moves the speed choice with the arrow keys', async () => {
    wrap(<FareExplorer />)
    const radios = within(screen.getByRole('radiogroup', { name: 'Compare speeds' })).getAllByRole('radio')
    radios[1].focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(radios[2].getAttribute('aria-checked')).toBe('true')
    expect(radios[1].getAttribute('tabindex')).toBe('-1')
  })
})

describe('ServiceFinder', () => {
  it('changes the suggestion and the link when the kind of parcel changes', async () => {
    wrap(<ServiceFinder />)
    await userEvent.click(screen.getByRole('button', { name: 'A gift for family' }))
    expect(screen.getByRole('link', { name: /About personal courier/i }).getAttribute('href')).toBe('/services/personal-courier')
    expect(screen.getByRole('button', { name: 'A gift for family' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Documents' }).getAttribute('aria-pressed')).toBe('false')
  })
})

describe('AudiencePicker', () => {
  it('is a tab list that moves with the arrows, Home and End, and shows the matching panel', async () => {
    wrap(<AudiencePicker />)
    const tabs = screen.getAllByRole('tab')
    tabs[0].focus()
    await userEvent.keyboard('{End}')
    expect(tabs[tabs.length - 1].getAttribute('aria-selected')).toBe('true')
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(tabs[tabs.length - 1].id)
    expect(screen.getByRole('link', { name: 'Sign up as a rider' }).getAttribute('href')).toBe('/signup?role=rider')
    await userEvent.keyboard('{ArrowRight}')
    expect(tabs[0].getAttribute('aria-selected')).toBe('true')
    await userEvent.keyboard('{ArrowLeft}')
    expect(tabs[tabs.length - 1].getAttribute('aria-selected')).toBe('true')
  })
})

describe('VehiclePicker', () => {
  it('shows an example fare from the real formula for each vehicle', async () => {
    wrap(<VehiclePicker />)
    const group = screen.getByRole('radiogroup', { name: 'Your vehicle' })
    for (const r of within(group).getAllByRole('radio')) {
      await userEvent.click(r)
      const fig = screen.getByRole('figure')
      expect(fig.textContent).toMatch(/₹[0-9,]+/)
      expect(fig.textContent).toMatch(/Pickup · .+Drop · /)
    }
  })
})

describe('StatusTimeline', () => {
  it('walks the steps only while it is on screen, and stops for good once a step is picked', () => {
    vi.useFakeTimers()
    wrap(<StatusTimeline />)
    expect(screen.getAllByRole('button', { name: /^Step \d/ })).toHaveLength(FLOW.length)
    const current = () => screen.getAllByRole('button', { name: /^Step \d/ }).findIndex((b) => b.getAttribute('aria-pressed') === 'true')
    expect(current()).toBe(0)
    act(() => { vi.advanceTimersByTime(10_000) })
    expect(current()).toBe(0) // off screen: stays
    act(() => visible(true))
    act(() => { vi.advanceTimersByTime(2700) })
    expect(current()).toBe(1)
    act(() => { fireEvent.click(screen.getByRole('button', { name: /^Step 4/ })) })
    expect(current()).toBe(3)
    act(() => { vi.advanceTimersByTime(20_000) })
    expect(current()).toBe(3) // picked by hand: it no longer moves
  })
})
