// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const app: { me: { role: string; full_name: string }; userId: string; data: unknown; refresh: () => Promise<void> } = { me: { role: 'rider', full_name: 'Ravi' }, userId: 'r1', data: null, refresh: async () => {} }
const calls: { fn: string; args: Record<string, unknown> }[] = []
let reply: (fn: string) => Promise<unknown> = async () => 'ok'
let fetched: unknown = null
let fetchFails = false
let extrasFail = false
let noContacts = false
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({
  ...(await orig<object>()),
  rpc: async (fn: string, args: Record<string, unknown>) => { calls.push({ fn, args }); return reply(fn) },
  shipmentExtras: async () => { if (extrasFail) throw new TypeError('Failed to fetch'); return { events: [], otp: '4821', contacts: noContacts ? null : { pickup_address: '1 A St', drop_address: '2 B St', receiver_name: 'Meena', receiver_phone: '9123456789' } } },
  getShipment: async () => { if (fetchFails) throw new Error('offline'); return fetched },
}))
import ShipmentDetail from '../../src/pages/ShipmentDetail'
import { ToastProvider } from '../../src/components/Toast'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
  Object.assign(navigator, { clipboard: { writeText: async () => {} } })
})
beforeEach(() => { calls.length = 0; reply = async () => 'ok'; fetched = null; fetchFails = false; extrasFail = false; noContacts = false; app.me = { role: 'rider', full_name: 'Ravi' }; app.userId = 'r1'; app.data = null })
afterEach(cleanup)

const parcel = (over = {}) => ({ id: '11111111-1111-4111-8111-111111111111', awb: 'KP0000000001', customer_id: 'c1', rider_id: 'r1', pickup_area: 'Adyar', drop_area: 'Porur', weight_kg: 2, service: 'express', price_paise: 12000, status: 'accepted', ...over })
const set = (shipments: unknown[], requests: unknown[] = []) => { app.data = { shipments, requests, people: new Map([['c1', { id: 'c1', full_name: 'Asha Devi', photo: null }], ['r1', { id: 'r1', full_name: 'Ravi', photo: null }]]) } }
const show = (id = parcel().id) => render(<MemoryRouter initialEntries={[`/app/shipment/${id}`]}><ToastProvider><Routes><Route path="/app/shipment/:id" element={<ShipmentDetail />} /><Route path="/app" element={<p>dashboard</p>} /></Routes></ToastProvider></MemoryRouter>)
const accepted = { id: 'q1', shipment_id: parcel().id, customer_id: 'c1', rider_id: 'r1', status: 'accepted' }

describe('parcel page: rider', () => {
  it('gives the rider a call button for the receiver', async () => {
    set([parcel()], [accepted]); show()
    expect((await screen.findByRole('link', { name: /^Call / })).getAttribute('href')).toBe('tel:+919123456789')
  })
  it('marks the box as a one-time code', async () => {
    set([parcel({ status: 'in_transit' })], [accepted]); show()
    expect((await screen.findByLabelText('Delivery code')).getAttribute('autocomplete')).toBe('one-time-code')
  })
  it('delivers when Enter is pressed in the code box', async () => {
    set([parcel({ status: 'in_transit' })], [accepted]); show()
    await userEvent.type(await screen.findByLabelText('Delivery code'), '4821{Enter}')
    await waitFor(() => expect(calls.find((c) => c.fn === 'advance_shipment')?.args).toMatchObject({ next_status: 'delivered', code: '4821' }))
  })
  it('reads a pasted code with spaces and letters around it', async () => {
    set([parcel({ status: 'in_transit' })], [accepted]); show()
    const box = await screen.findByLabelText('Delivery code')
    await userEvent.click(box); await userEvent.paste(' 48 21 is the code')
    expect((box as HTMLInputElement).value).toBe('4821')
  })
  it('moves the parcel on with one tap', async () => {
    set([parcel()], [accepted]); show()
    await userEvent.click(await screen.findByRole('button', { name: 'Mark picked up' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'advance_shipment')?.args).toMatchObject({ next_status: 'picked_up', code: null }))
  })
  it('asks for the code before delivering, and refuses anything but four digits without a request', async () => {
    set([parcel({ status: 'in_transit' })], [accepted]); show()
    const go = await screen.findByRole('button', { name: 'Mark delivered' })
    await userEvent.click(go)
    expect(screen.getByText('Enter the 4-digit code from the receiver.')).toBeTruthy()
    await userEvent.type(screen.getByLabelText('Delivery code'), '12ab')
    await userEvent.click(go)
    expect(calls.filter((c) => c.fn === 'advance_shipment')).toHaveLength(0)
  })
  it('says when the code is wrong or locked, and clears the message when typing again', async () => {
    set([parcel({ status: 'in_transit' })], [accepted]); show()
    await userEvent.type(await screen.findByLabelText('Delivery code'), '1234')
    reply = async () => 'wrong_code'
    await userEvent.click(screen.getByRole('button', { name: 'Mark delivered' }))
    expect(await screen.findByText('That code is not right.')).toBeTruthy()
    await userEvent.type(screen.getByLabelText('Delivery code'), '{Backspace}')
    expect(screen.queryByText('That code is not right.')).toBeNull()
    await userEvent.type(screen.getByLabelText('Delivery code'), '4')
    reply = async () => 'locked'
    await userEvent.click(screen.getByRole('button', { name: 'Mark delivered' }))
    expect(await screen.findByText('Too many wrong codes. Contact support.')).toBeTruthy()
  })
  it('shows the addresses and the receiver to the rider who has the job', async () => {
    set([parcel()], [accepted]); show()
    expect(await screen.findByText('1 A St')).toBeTruthy()
    expect(screen.getByText('Receiver · 9123456789')).toBeTruthy()
    expect(screen.queryByTestId('otp')).toBeNull()
  })
  it('lets the rider release the job after a question, and goes back to the dashboard', async () => {
    set([parcel()], [accepted]); show()
    await userEvent.click(await screen.findByRole('button', { name: 'Release job' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, release' }))
    await screen.findByText('dashboard')
    expect(calls.find((c) => c.fn === 'cancel_request')?.args).toEqual({ request: 'q1' })
  })
})

describe('parcel page: customer', () => {
  beforeEach(() => { app.me = { role: 'customer', full_name: 'Asha Devi' }; app.userId = 'c1' })
  it('shows the delivery code with the way to text it, until the parcel is closed', async () => {
    set([parcel()], [accepted]); const { unmount } = show()
    expect((await screen.findByTestId('otp')).textContent).toBe('4821')
    expect(screen.getByRole('link', { name: 'Text the code to Meena' }).getAttribute('href')).toMatch(/^sms:\+919123456789/)
    unmount()
    set([parcel({ status: 'delivered' })], [{ ...accepted, status: 'completed' }]); show()
    await screen.findByRole('link', { name: 'Book again' })
    expect(screen.queryByTestId('otp')).toBeNull()
  })
  it('asks before cancelling and says what cannot be undone', async () => {
    set([parcel({ status: 'booked', rider_id: null })]); show()
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel parcel' }))
    expect(screen.getByText('Cancel parcel KP0000000001? This cannot be undone.')).toBeTruthy()
    expect(calls).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Yes, cancel it' }))
    await waitFor(() => expect(calls.find((c) => c.fn === 'cancel_shipment')?.args).toEqual({ shipment: parcel().id }))
  })
  it('offers no cancel once the parcel is on its way', async () => {
    set([parcel({ status: 'in_transit' })], [accepted]); show()
    await screen.findByText('1 A St')
    expect(screen.queryByRole('button', { name: 'Cancel parcel' })).toBeNull()
  })
})

describe('the timeline', () => {
  it('says "No connection" when it cannot load, with a Retry', async () => {
    extrasFail = true
    set([parcel()], [accepted]); show()
    expect(await screen.findByText(/No connection\. Check your internet/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy()
  })
})

describe('a parcel that is not in the list', () => {
  beforeEach(() => { app.me = { role: 'customer', full_name: 'Asha Devi' }; app.userId = 'c1'; set([]) })
  it('is asked for by its number, and shown when found', async () => {
    fetched = parcel({ status: 'delivered' }); show()
    expect((await screen.findByRole('heading', { name: 'Delivered' })).tagName).toBe('H2')
  })
  it('says it is not available when nobody can see it', async () => {
    fetched = null; show()
    expect(await screen.findByText('Not available')).toBeTruthy()
  })
  it('offers a retry when the connection fails, and loads it after', async () => {
    fetchFails = true; show()
    const retry = await screen.findByRole('button', { name: 'Retry' })
    fetchFails = false; fetched = parcel({ status: 'booked', rider_id: null })
    await userEvent.click(retry)
    expect(await screen.findByRole('heading', { name: 'Booked' })).toBeTruthy()
  })
})

describe('parcel page: contacts after delivery (B-030)', () => {
  it('tells the rider the addresses are hidden and shows no receiver', async () => {
    noContacts = true // the database returns no contact row to the rider once the parcel is closed
    set([parcel({ status: 'delivered' })]); show()
    expect(await screen.findAllByText('Address hidden once the parcel is closed')).toHaveLength(2)
    expect(screen.queryByText(/Receiver ·/)).toBeNull()
    expect(screen.queryByText('Address shown after you accept')).toBeNull()
  })
  it('still says the address comes on acceptance while the parcel is open', async () => {
    noContacts = true
    set([parcel()]); show()
    expect(await screen.findAllByText('Address shown after you accept')).toHaveLength(2)
  })
})

describe('directions for the rider', () => {
  it('are offered for both addresses on an active job', async () => {
    set([parcel()], [accepted]); show()
    const drop = await screen.findByRole('link', { name: 'Directions to drop' })
    expect(drop.getAttribute('href')).toContain('https://www.google.com/maps/dir/')
    expect(drop.getAttribute('rel')).toBe('noopener noreferrer')
    expect(screen.getByRole('link', { name: 'Directions to pickup' })).toBeTruthy()
  })
  it('are gone once delivered', async () => {
    set([parcel({ status: 'delivered' })]); show()
    await screen.findByRole('button', { name: /Copy drop address/i })
    expect(screen.queryByRole('link', { name: /Directions/ })).toBeNull()
  })
})

describe('delivery record', () => {
  it('can be printed for a delivered parcel and carries no address or phone', async () => {
    app.me = { role: 'customer', full_name: 'Asha Devi' }; app.userId = 'c1'
    set([parcel({ status: 'delivered' })]); show()
    expect(await screen.findByRole('button', { name: /Print delivery record/ })).toBeTruthy()
    const sheet = screen.getByTestId('delivery-record').textContent!
    expect(sheet).toContain('KP0000000001')
    expect(sheet).toContain('incl. GST')
    expect(sheet).not.toMatch(/[6-9]\d{9}/)
    app.me = { role: 'rider', full_name: 'Ravi' }; app.userId = 'r1'
  })
})
