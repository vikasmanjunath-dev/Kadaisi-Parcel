// @vitest-environment jsdom
import { keepDraft } from '../../src/lib/draft'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const app: { me: { role: string; full_name: string }; userId: string; data: unknown; refresh: () => Promise<void> } = { me: { role: 'customer', full_name: 'Asha Devi' }, userId: 'c1', data: { shipments: [], requests: [], people: new Map() }, refresh: async () => {} }
const calls: { fn: string; args: Record<string, unknown> }[] = []
let reply: (fn: string, args: Record<string, unknown>) => Promise<unknown> = async () => 'new-id'
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({
  ...(await orig<object>()),
  rpc: async (fn: string, args: Record<string, unknown>) => { calls.push({ fn, args }); return reply(fn, args) },
  shipmentExtras: async () => ({ contacts: { pickup_address: '12 Lake View Road' }, events: [], otp: null }),
}))
import Book from '../../src/pages/Book'
import { ToastProvider } from '../../src/components/Toast'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { keepDraft(app.userId, null); calls.length = 0; reply = async () => 'new-id'; app.me = { role: 'customer', full_name: 'Asha Devi' }; app.data = { shipments: [], requests: [], people: new Map() } })
afterEach(cleanup)

const Where = () => <p data-testid="where">{useLocation().pathname}</p>
const show = (state?: unknown) => render(
  <MemoryRouter initialEntries={[{ pathname: '/app/book', state }]}>
    <ToastProvider><Routes><Route path="/app/book" element={<Book />} /><Route path="*" element={<Where />} /></Routes></ToastProvider>
  </MemoryRouter>)
const fill = async (over: Record<string, string> = {}) => {
  const v = { 'Pickup address': '12 Lake View Road', 'Drop address': '4 Temple Street', 'Receiver name': 'Meena', 'Receiver mobile': '98765 43210', ...over }
  for (const [label, text] of Object.entries(v)) { const f = screen.getByLabelText(label); await userEvent.clear(f); if (text) await userEvent.type(f, text) }
}
const confirm = () => userEvent.click(screen.getByRole('button', { name: 'Confirm booking' }))

describe('book a parcel', () => {
  it('starts from the price worked out on the public pages, once', () => {
    sessionStorage.setItem('kp-quote', JSON.stringify({ from: 'Porur', to: 'Egmore', weight: '4', service: 'same_day' }))
    show()
    expect((screen.getByLabelText('Pickup area') as HTMLSelectElement).value).toBe('Porur')
    expect((screen.getByLabelText('Drop area') as HTMLSelectElement).value).toBe('Egmore')
    expect((screen.getByLabelText('Weight (kg)') as HTMLInputElement).value).toBe('4')
    expect(sessionStorage.getItem('kp-quote')).toBeNull()
  })
  it('explains the total, and the extra weight only when there is some', async () => {
    show()
    expect(screen.getByText(/^About 10\.\d km: ₹99 base \+ ₹\d+(\.\d+)? distance, to the nearest rupee\.$|^About \d+\.\d km: ₹99 base/)).toBeTruthy()
    expect(screen.queryByText(/extra kg/)).toBeNull()
    const box = screen.getByLabelText('Weight (kg)')
    await userEvent.clear(box); await userEvent.type(box, '3')
    expect(screen.getByText(/\+ ₹30 for 2 extra kg/)).toBeTruthy()
  })
  it('refuses a drop that is the pickup, but not another address in the same area', async () => {
    show()
    await fill({ 'Pickup address': '12 Lake View Road', 'Drop address': '12 lake view  road' })
    await userEvent.selectOptions(screen.getByLabelText('Drop area'), 'Adyar')
    await confirm()
    expect(screen.getByText('This is the pickup address.')).toBeTruthy()
    expect(calls).toHaveLength(0)
    // the form moves the cursor to the refused box a moment later: typing before it lands would be split between two boxes
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Drop address')))
    await fill({ 'Drop address': '14 Lake View Road' })
    await confirm()
    await waitFor(() => expect(calls).toHaveLength(1))
  })
  it('asks for a decimal keypad and gives the range', () => {
    show()
    const box = screen.getByLabelText('Weight (kg)')
    expect(['inputmode', 'min', 'max'].map((a) => box.getAttribute(a))).toEqual(['decimal', '0.1', '30'])
  })
  it('shows no total for a weight that cannot be booked', async () => {
    show()
    const box = screen.getByLabelText('Weight (kg)')
    await userEvent.clear(box); await userEvent.type(box, '100')
    expect(screen.getByText('Total: enter 0.1 to 30 kg')).toBeTruthy()
    await userEvent.clear(box); await userEvent.type(box, '2')
    expect(screen.queryByText('Total: enter 0.1 to 30 kg')).toBeNull()
  })
  it('moves to the first wrong field', async () => {
    show()
    await confirm()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Pickup address')))
  })
  it('does not offer the sender their own details for the receiver', () => {
    show()
    for (const l of ['Receiver name', 'Receiver mobile']) expect(screen.getByLabelText(l).getAttribute('autocomplete')).toBe('off')
  })
  it('stops the boxes at the database limits', () => {
    show()
    expect(['Pickup address', 'Drop address', 'Receiver name'].map((l) => screen.getByLabelText(l).getAttribute('maxlength'))).toEqual(['200', '200', '60'])
  })
  it('sends a rider to the dashboard instead', () => {
    app.me = { role: 'rider', full_name: 'Ravi' }
    show()
    expect(screen.getByTestId('where').textContent).toBe('/app')
  })
  it('shows every problem at once and books nothing', async () => {
    show()
    await confirm()
    expect(screen.getAllByText('Enter the street address.')).toHaveLength(2)
    expect(screen.getByText('Enter the receiver’s name.')).toBeTruthy()
    expect(screen.getByText('Enter a 10-digit mobile number.')).toBeTruthy()
    expect(calls).toHaveLength(0)
  })
  it.each(['0', '0.001', '0.09', '30.1', '', '-2'])('refuses a weight of "%s"', async (w) => {
    show()
    await fill(); await userEvent.clear(screen.getByLabelText('Weight (kg)'))
    if (w) await userEvent.type(screen.getByLabelText('Weight (kg)'), w)
    await confirm()
    expect(screen.getByText('Weight must be between 0.1 and 30 kg.')).toBeTruthy()
    expect(calls).toHaveLength(0)
  })
  it('stops typing at the lengths the database allows', () => {
    show()
    for (const [label, n] of [['Pickup address', 200], ['Drop address', 200], ['Receiver name', 60]] as const) expect(screen.getByLabelText(label).getAttribute('maxlength')).toBe(String(n))
  })
  it('books with trimmed addresses and goes to the new parcel', async () => {
    show()
    await fill({ 'Pickup address': '  12 Lake View Road  ' })
    await confirm()
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/app/shipment/new-id'))
    expect(calls[0].fn).toBe('create_shipment')
    expect(calls[0].args).toMatchObject({ pickup_address: '12 Lake View Road', receiver_phone: '9876543210', weight_kg: 1, service: 'express', pickup_area: 'Adyar', drop_area: 'Anna Nagar' })
  })
  it.each(['+91 98765 43210', '098765-43210', '(98765) 43210'])('accepts the receiver number "%s" and sends ten digits', async (n) => {
    show()
    await fill({ 'Receiver mobile': n }); await confirm()
    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0].args.receiver_phone).toBe('9876543210')
  })
  it('sends the same key when the same details are sent again, and a new one when they change', async () => {
    reply = async () => { throw new Error('Failed to fetch') }
    show()
    await fill()
    await confirm(); await waitFor(() => expect(calls).toHaveLength(1))
    await confirm(); await waitFor(() => expect(calls).toHaveLength(2))
    expect(calls[1].args.request_key).toBe(calls[0].args.request_key)
    await fill({ 'Receiver name': 'Meenakshi' })
    await confirm(); await waitFor(() => expect(calls).toHaveLength(3))
    expect(calls[2].args.request_key).not.toBe(calls[0].args.request_key)
  })
  it('books without a key when the database does not know it yet', async () => {
    reply = async (_f, a) => { if ('request_key' in a) throw new Error('Could not find the function public.create_shipment'); return 'old-id' }
    show()
    await fill(); await confirm()
    await waitFor(() => expect(screen.getByTestId('where').textContent).toBe('/app/shipment/old-id'))
    expect(calls).toHaveLength(2)
    expect(calls[1].args).not.toHaveProperty('request_key')
  })
  it('stays on the form and shows the reason when the booking is refused', async () => {
    reply = async () => { throw new Error('Pickup is outside the service area') }
    show()
    await fill(); await confirm()
    expect(await screen.findByText('Pickup is outside the service area')).toBeTruthy()
    expect(screen.queryByTestId('where')).toBeNull()
    expect((screen.getByRole('button', { name: 'Confirm booking' }) as HTMLButtonElement).disabled).toBe(false)
  })
  it('says "No connection" instead of the browser\u2019s own words when offline', async () => {
    reply = async () => { throw new TypeError('Failed to fetch') }
    show()
    await fill(); await confirm()
    expect(await screen.findByText('No connection. Check your internet and try again.')).toBeTruthy()
    expect(screen.queryByText('Failed to fetch')).toBeNull()
  })
  it('opens "Book again" filled in, and ignores an area that no longer exists', () => {
    show({ from: 'Atlantis', to: 'T. Nagar', weight: '2.5', service: 'same_day', pickup: '1 A St', drop: '2 B St', name: 'Kumar', phone: '9123456789' })
    expect((screen.getByLabelText('Pickup area') as HTMLSelectElement).value).toBe('Adyar')
    expect((screen.getByLabelText('Drop area') as HTMLSelectElement).value).toBe('T. Nagar')
    expect((screen.getByLabelText('Receiver name') as HTMLInputElement).value).toBe('Kumar')
    expect((screen.getByLabelText('Weight (kg)') as HTMLInputElement).value).toBe('2.5')
  })
  it('offers the last pickup and fills it in', async () => {
    app.data = { shipments: [{ id: 's1', pickup_area: 'Velachery' }], requests: [], people: new Map() }
    show()
    await userEvent.click(screen.getByRole('button', { name: 'Use my last pickup' }))
    await waitFor(() => expect((screen.getByLabelText('Pickup address') as HTMLInputElement).value).toBe('12 Lake View Road'))
    expect((screen.getByLabelText('Pickup area') as HTMLSelectElement).value).toBe('Velachery')
  })
  it('does not offer the last pickup when booking again', () => {
    app.data = { shipments: [{ id: 's1', pickup_area: 'Velachery' }], requests: [], people: new Map() }
    show({ from: 'Adyar', to: 'Porur', weight: '1', service: 'express' })
    expect(screen.queryByRole('button', { name: 'Use my last pickup' })).toBeNull()
  })
})

describe('a half-filled booking', () => {
  const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value
  const leaveAndReturn = async () => {
    show()
    await fill({ 'Pickup address': '12 Lake View Road', 'Receiver name': 'Meena' })
    cleanup() // a look at another tab of the app
    show()
  }
  it('is still there after a look at another tab', async () => {
    await leaveAndReturn()
    expect([value('Pickup address'), value('Receiver name')]).toEqual(['12 Lake View Road', 'Meena'])
  })
  it('is not shown to another account', async () => {
    const mine = app.userId
    show(); await fill({ 'Pickup address': '12 Lake View Road' }); cleanup()
    app.userId = 'someone-else'
    show()
    expect(value('Pickup address')).toBe('')
    app.userId = mine
  })
  it('asks before a reload only once something is typed', async () => {
    const leaving = () => !window.dispatchEvent(new Event('beforeunload', { cancelable: true }))
    show()
    expect(leaving()).toBe(false)
    await fill({ 'Drop address': '14 Lake View Road' })
    expect(leaving()).toBe(true)
  })
  it('is forgotten once booked', async () => {
    show()
    await fill({ 'Pickup address': '12 Lake View Road', 'Drop address': '14 Lake View Road', 'Receiver name': 'Meena', 'Receiver mobile': '9876543210' })
    await confirm()
    await waitFor(() => expect(screen.getByTestId('where')).toBeTruthy())
    cleanup(); show()
    expect(value('Pickup address')).toBe('')
  })
})
