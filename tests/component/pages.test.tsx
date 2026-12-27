// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import NotFound from '../../src/pages/NotFound'
import Timeline from '../../src/components/Timeline'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList })
afterEach(cleanup)

describe('not found', () => {
  it('asks search engines to skip the page while it is shown, and not after', () => {
    const { unmount } = render(<MemoryRouter><NotFound /></MemoryRouter>)
    expect(document.head.querySelector('meta[name="robots"][content="noindex"]')).toBeTruthy()
    unmount()
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull()
  })
  it('offers the way home and the pages people look for', () => {
    render(<MemoryRouter><NotFound /></MemoryRouter>)
    expect(screen.getByRole('link', { name: 'Go home' }).getAttribute('href')).toBe('/')
    expect(screen.getByRole('link', { name: 'Pricing' })).toBeTruthy()
  })
})

describe('timeline', () => {
  const events = [{ status: 'booked' as const, at: '2026-12-01T05:00:00Z' }, { status: 'accepted' as const, at: '2026-12-01T05:10:00Z' }]
  it('marks the steps reached and the current one', () => {
    render(<Timeline events={events} status="accepted" />)
    expect(screen.getByTestId('track-progress').getAttribute('data-done')).toBe('2')
    expect(screen.getByText('Rider assigned').closest('li')?.getAttribute('aria-current')).toBe('step')
    expect(screen.getByText('Picked up').parentElement?.textContent).toContain('not yet')
  })
  it('shows a cancelled parcel as two steps with no progress bar', () => {
    render(<Timeline events={events} status="cancelled" />)
    expect(screen.queryByTestId('track-progress')).toBeNull()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })
})

describe('timeline times', () => {
  it('are Chennai times wherever the page is read', () => {
    const { container } = render(<Timeline status="booked" events={[{ status: 'booked', at: '2026-12-24T19:00:00Z' }]} />)
    expect(container.querySelector('time')?.textContent).toBe('25 Dec, 12:30 am')
  })
})
