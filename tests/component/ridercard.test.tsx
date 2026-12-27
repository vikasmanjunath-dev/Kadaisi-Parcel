// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const calls: { fn: string; args?: Record<string, unknown> }[] = []
const app: { data: { shipments: unknown[]; requests: unknown[]; people: Map<string, unknown> }; userId: string; refresh: () => Promise<void> } = { data: { shipments: [], requests: [], people: new Map() }, userId: 'c1', refresh: async () => {} }
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({ ...(await orig<object>()), rpc: async (fn: string, args?: Record<string, unknown>) => { calls.push({ fn, args }); return null } }))
import { RequestCard, RiderCard, riderState } from '../../src/components/domain-ui'
import { ToastProvider } from '../../src/components/Toast'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { calls.length = 0; app.data = { shipments: [], requests: [], people: new Map() } })
afterEach(cleanup)

const rider = { id: 'r1', full_name: 'Ravi Kumar', area: 'Adyar', vehicle_type: 'bike', tags: ['Documents', 'Food safe'], bio: 'Ten years on the road', photo: null }
const parcel = (n: number, status = 'booked') => ({ service: 'same_day', pickup_lat: 13.0012, pickup_lng: 80.2565, drop_lat: 13.0382, drop_lng: 80.1565, id: `s${n}`, awb: `KP000000000${n}`, pickup_area: 'Adyar', drop_area: 'Porur', weight_kg: 2, price_paise: 12000, status })
const req = (status: string, over = {}) => ({ id: 'q1', shipment_id: 's1', customer_id: 'c1', rider_id: 'r1', status, created_at: '', responded_at: null, ...over })
const wrap = (ui: React.ReactNode) => render(<MemoryRouter><ToastProvider>{ui}</ToastProvider></MemoryRouter>)

describe('riderState', () => {
  it('is "none" with no requests', () => expect(riderState([], 'r1')).toEqual({ status: 'none' }))
  it('prefers an accepted request over a pending one, and ignores other riders', () => {
    const list = [req('pending', { id: 'a' }), req('accepted', { id: 'b' }), req('accepted', { id: 'c', rider_id: 'r2' })] as never
    expect(riderState(list, 'r1').request).toMatchObject({ id: 'b' })
  })
  it('keeps a decline in force for a day, then forgets it', () => {
    const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString()
    expect(riderState([req('declined', { responded_at: hoursAgo(2) })] as never, 'r1').status).toBe('declined')
    expect(riderState([req('declined', { responded_at: hoursAgo(25) })] as never, 'r1').status).toBe('none')
  })
})

describe('RiderCard', () => {
  it('counts down the hours after a decline', () => {
    app.data.requests = [req('declined', { responded_at: new Date(Date.now() - 22.5 * 3600_000).toISOString() })]
    wrap(<RiderCard rider={rider} />)
    expect(screen.getByText('This rider declined. You can ask again in 2 hours.')).toBeTruthy()
  })
  it('falls back to an open parcel when the chosen one is taken meanwhile', async () => {
    app.data.shipments = [parcel(1), parcel(2), parcel(3)]
    const view = wrap(<RiderCard rider={rider} />)
    await userEvent.selectOptions(screen.getByLabelText('Parcel'), 's2')
    app.data.shipments = [parcel(1), parcel(2, 'accepted'), parcel(3)]
    view.rerender(<MemoryRouter><ToastProvider><RiderCard rider={rider} /></ToastProvider></MemoryRouter>)
    await userEvent.click(screen.getByRole('button', { name: 'Request pickup' }))
    await waitFor(() => expect(calls[0].args).toEqual({ shipment: 's1', rider: 'r1' }))
  })
  it('shows the rider, the tags and the bio', () => {
    wrap(<RiderCard rider={rider} />)
    expect(screen.getByRole('heading', { name: 'Ravi Kumar' })).toBeTruthy()
    expect(screen.getByText('Food safe')).toBeTruthy()
    expect(screen.getByText('Ten years on the road')).toBeTruthy()
  })
  it('sends a customer with no open parcel to book one first', () => {
    wrap(<RiderCard rider={rider} />)
    expect(screen.getByRole('link', { name: 'Book a parcel first' }).getAttribute('href')).toBe('/app/book')
  })
  it('requests a pickup for the only open parcel', async () => {
    app.data.shipments = [parcel(1)]
    wrap(<RiderCard rider={rider} />)
    expect(screen.queryByLabelText('Parcel')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Request pickup' }))
    await waitFor(() => expect(calls[0]).toEqual({ fn: 'request_pickup', args: { shipment: 's1', rider: 'r1' } }))
  })
  it('lets the customer pick which of several open parcels the request is for', async () => {
    app.data.shipments = [parcel(1), parcel(2), parcel(3, 'delivered')]
    wrap(<RiderCard rider={rider} />)
    expect(screen.getAllByRole('option')).toHaveLength(2)
    await userEvent.selectOptions(screen.getByLabelText('Parcel'), 's2')
    await userEvent.click(screen.getByRole('button', { name: 'Request pickup' }))
    await waitFor(() => expect(calls[0].args).toEqual({ shipment: 's2', rider: 'r1' }))
  })
  it('shows a sent request as "Requested" with a way to cancel it', async () => {
    app.data.shipments = [parcel(1)]; app.data.requests = [req('pending')]
    wrap(<RiderCard rider={rider} />)
    expect((screen.getByRole('button', { name: 'Requested' }) as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Cancel request' }))
    await waitFor(() => expect(calls[0]).toEqual({ fn: 'cancel_request', args: { request: 'q1' } }))
  })
  it('shows "Connected" with contact and Release only while the parcel is only accepted', async () => {
    app.data.shipments = [parcel(1, 'accepted')]; app.data.requests = [req('accepted')]
    const { unmount } = wrap(<RiderCard rider={rider} />)
    expect(screen.getByText('Connected')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Release rider' })).toBeTruthy()
    unmount()
    app.data.shipments = [parcel(1, 'picked_up')]
    wrap(<RiderCard rider={rider} />)
    expect(screen.queryByRole('button', { name: 'Release rider' })).toBeNull()
  })
  it('explains a recent decline instead of offering the request again', () => {
    app.data.requests = [req('declined', { responded_at: new Date().toISOString() })]
    wrap(<RiderCard rider={rider} />)
    expect(screen.getByText(/declined\. You can ask again in 24 hours/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Request pickup' })).toBeNull()
  })
})

describe('RequestCard', () => {
  it('says the distance and the speed asked for', () => {
    app.data.shipments = [parcel(1)]
    wrap(<RequestCard request={req('pending') as never} />)
    expect(screen.getByText('About 15.1 km · Rush, within 2 hours')).toBeTruthy()
  })
  beforeEach(() => { app.userId = 'r1'; app.data.shipments = [parcel(1)]; app.data.people = new Map([['c1', { full_name: 'Asha Devi', photo: null }]]) })
  it('shows who asked and what the job is, with the fare', () => {
    wrap(<RequestCard request={req('pending') as never} />)
    expect(screen.getByText('Asha Devi')).toBeTruthy()
    expect(screen.getByText('Adyar → Porur · 2 kg · ₹120')).toBeTruthy()
  })
  it('accepts and declines through one call each', async () => {
    wrap(<RequestCard request={req('pending') as never} />)
    await userEvent.click(screen.getByRole('button', { name: 'Accept' }))
    await waitFor(() => expect(calls[0]).toEqual({ fn: 'respond_request', args: { request: 'q1', accept: true } }))
    await userEvent.click(screen.getByRole('button', { name: 'Decline' }))
    await waitFor(() => expect(calls[1]).toEqual({ fn: 'respond_request', args: { request: 'q1', accept: false } }))
  })
  it('still shows a name when the customer is not known yet', () => {
    app.data.people = new Map(); app.data.shipments = []
    wrap(<RequestCard request={req('pending') as never} />)
    expect(screen.getByText('Customer')).toBeTruthy()
  })
})

describe('releasing from the rider card', () => {
  it('does not offer booking while the parcels are still loading', () => {
    const was = app.data
    app.data = null as never
    wrap(<RiderCard rider={rider} />)
    expect(screen.queryByRole('link', { name: 'Book a parcel first' })).toBeNull()
    expect(screen.getByRole('status', { name: 'Loading' })).toBeTruthy()
    app.data = was
  })
  it('asks first and releases only on the answer', async () => {
    app.data.shipments = [parcel(1, 'accepted')]
    app.data.requests = [req('accepted')]
    wrap(<RiderCard rider={rider} />)
    await userEvent.click(screen.getByRole('button', { name: 'Release rider' }))
    expect(calls).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Yes, release' }))
    await waitFor(() => expect(calls.map((c) => c.fn)).toEqual(['cancel_request']))
  })
})
