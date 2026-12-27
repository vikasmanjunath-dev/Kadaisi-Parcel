// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const app: { me: { role: string; full_name: string }; userId: string; data: unknown; error: string; refresh: () => Promise<void>; duty: object; setOnDuty: () => void } = { me: { role: 'customer', full_name: 'Asha Devi' }, userId: 'c1', data: null, error: '', refresh: async () => {}, duty: { on: false, ghost: false, position: null, error: '' }, setOnDuty() {} }
let older: unknown[] = []
let riders = 3
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({
  ...(await orig<object>()),
  countLiveRiders: async () => (lookups++, riders),
  deliveredSince: async () => [],
  listShipments: async () => older,
  allShipments: async () => [],
  getContacts: async () => ({ phone: '9876543210', share_phone: true, share_email: false, email: '' }),
}))
import Dashboard from '../../src/pages/Dashboard'
import { ToastProvider } from '../../src/components/Toast'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { older = []; riders = 3; app.error = ''; app.me = { role: 'customer', full_name: 'Asha Devi' }; app.userId = 'c1'; app.data = null })
afterEach(cleanup)

const parcel = (n: number, over = {}) => ({ id: `s${n}`, awb: `KP${String(n).padStart(10, '0')}`, rider_id: null, customer_id: 'c1', pickup_area: 'Adyar', drop_area: 'Porur', price_paise: 9900, status: 'booked', service: 'express', ...over })
const set = (shipments: unknown[], requests: unknown[] = []) => { app.data = { shipments, requests, people: new Map([['r1', { id: 'r1', full_name: 'Ravi Kumar', photo: null }]]) } }
let lookups = 0
const show = () => render(<MemoryRouter><ToastProvider><Dashboard /></ToastProvider></MemoryRouter>)
const rows = () => screen.queryAllByRole('link').filter((a) => a.getAttribute('href')?.startsWith('/app/shipment/'))

describe('dashboard', () => {
  it('greets by first name, whatever the hour', () => {
    set([])
    show()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toMatch(/^Good (morning|afternoon|evening), Asha$/)
  })
  it('counts the riders that are on duty', async () => {
    set([])
    show()
    expect(await screen.findByText(/riders active now/)).toBeTruthy()
    expect(screen.getByText(/riders active now/).textContent).toBe('3 riders active now')
  })
  it('invites a customer with no parcels to book the first one', () => {
    set([])
    show()
    expect(screen.getByText('No parcels yet')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Book a parcel' }).getAttribute('href')).toBe('/app/book')
  })
  it('shows a failed refresh with a Retry that asks again', async () => {
    set([parcel(1)]); app.error = 'Could not refresh'
    let again = 0; app.refresh = async () => { again++ }
    show()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(again).toBe(1)
  })
  it('shows twenty parcels first and twenty more on request, with the count in the button', async () => {
    set(Array.from({ length: 45 }, (_, i) => parcel(i + 1)))
    show()
    expect(rows()).toHaveLength(20)
    await userEvent.click(screen.getByRole('button', { name: 'Show more (20 of 45)' }))
    expect(rows()).toHaveLength(40)
    await userEvent.click(screen.getByRole('button', { name: 'Show more (40 of 45)' }))
    expect(rows()).toHaveLength(45)
    expect(screen.queryByRole('button', { name: /Show more/ })).toBeNull()
  })
  it('offers the search only past five parcels, finds one by number with spaces, and goes back to twenty', async () => {
    set(Array.from({ length: 4 }, (_, i) => parcel(i + 1)))
    const { unmount } = show()
    expect(screen.queryByLabelText('Find a parcel')).toBeNull()
    unmount()
    set(Array.from({ length: 30 }, (_, i) => parcel(i + 1)))
    show()
    await userEvent.type(screen.getByLabelText('Find a parcel'), 'kp 0000 000007')
    expect(rows()).toHaveLength(1)
    await userEvent.clear(screen.getByLabelText('Find a parcel'))
    expect(rows()).toHaveLength(20)
    await userEvent.type(screen.getByLabelText('Find a parcel'), 'nothing like this')
    expect(screen.getByText('Nothing matches “nothing like this”.')).toBeTruthy()
  })
  it('loads older parcels once, skips repeats, and stops when a page is short', async () => {
    set(Array.from({ length: 200 }, (_, i) => parcel(i + 1)))
    older = [parcel(200), ...Array.from({ length: 3 }, (_, i) => parcel(500 + i))]
    show()
    for (let i = 0; i < 9; i++) { const b = screen.queryByRole('button', { name: /Show more/ }); if (b) await userEvent.click(b) }
    await userEvent.click(await screen.findByRole('button', { name: 'Load older parcels' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Load older parcels' })).toBeNull())
    expect(screen.getByRole('link', { name: /KP0000000500/ })).toBeTruthy()
    expect(screen.getAllByRole('link', { name: /KP0000000200/ })).toHaveLength(1)
  })
  it('lists connections and waiting requests for a customer', () => {
    set([parcel(1, { rider_id: 'r1', status: 'accepted' })], [{ id: 'q1', shipment_id: 's1', customer_id: 'c1', rider_id: 'r1', status: 'accepted' }, { id: 'q2', shipment_id: 's2', customer_id: 'c1', rider_id: 'r1', status: 'pending' }])
    show()
    const g = screen.getByText('Connections').closest('section,div') as HTMLElement
    expect(within(g.parentElement as HTMLElement).getAllByText('Ravi Kumar').length).toBeGreaterThan(0)
    expect(screen.getByText('Waiting for a reply')).toBeTruthy()
  })
  it('shows a rider only their own jobs', () => {
    app.me = { role: 'rider', full_name: 'Ravi Kumar' }; app.userId = 'r1'
    set([parcel(1, { rider_id: 'r1' }), parcel(2, { rider_id: 'r9' })])
    show()
    expect(rows()).toHaveLength(1)
    expect(screen.getByText('Your jobs')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Download my parcels/ })).toBeNull()
  })
})

describe('rider count', () => {
  it('is not asked for while the tab is hidden, and is read again on return', async () => {
    vi.useFakeTimers()
    const hidden = (v: boolean) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')) }
    set([]); hidden(true); lookups = 0; show()
    await vi.advanceTimersByTimeAsync(60_000)
    expect(lookups).toBe(1) // the first reading only
    hidden(false)
    await vi.advanceTimersByTimeAsync(0)
    expect(lookups).toBe(2)
    vi.useRealTimers()
  })
})

describe('which parcels', () => {
  it('keeps only those in progress, or only the finished ones', async () => {
    const p = (n: number, status: string) => ({ id: `w${n}`, awb: `KP00000000${10 + n}`, customer_id: 'u1', rider_id: null, pickup_area: 'Adyar', drop_area: 'Porur', price_paise: 100, status, service: 'express', created_at: '2026-12-01T10:00:00Z' })
    app.me = { ...app.me, role: 'customer' }
    app.data = { shipments: [1, 2, 3, 4].map((n) => p(n, 'booked')).concat(p(5, 'delivered'), p(6, 'cancelled')), requests: [], people: new Map() }
    show()
    const rows = () => screen.queryAllByRole('link', { name: /KP00000000/ }).length
    expect(rows()).toBe(6)
    await userEvent.click(screen.getByRole('radio', { name: 'Finished' }))
    expect(rows()).toBe(2)
    await userEvent.click(screen.getByRole('radio', { name: 'Active' }))
    expect(rows()).toBe(4)
  })
})

describe('an empty filter', () => {
  it('names what there is none of', async () => {
    const p = (n: number) => ({ id: `e${n}`, awb: `KP00000001${10 + n}`, customer_id: 'u1', rider_id: null, pickup_area: 'Adyar', drop_area: 'Porur', price_paise: 100, status: 'booked', service: 'express', created_at: '2026-12-01T10:00:00Z' })
    app.me = { ...app.me, role: 'customer' }
    app.data = { shipments: [1, 2, 3, 4, 5, 6].map(p), requests: [], people: new Map() }
    show()
    await userEvent.click(screen.getByRole('radio', { name: 'Finished' }))
    expect(screen.getByText('No finished parcels yet.')).toBeTruthy()
  })
})
