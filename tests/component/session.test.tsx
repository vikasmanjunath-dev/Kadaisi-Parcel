// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const sent: { fn: string; args?: Record<string, unknown> }[] = []
let lists = 0
let parcels: unknown[] = []
const channel = { on() { return channel }, subscribe() { return channel } }
vi.mock('../../src/lib/api', async (orig) => ({
  ...(await orig<object>()),
  db: { channel: () => channel, removeChannel() {}, auth: { signOut: async () => {}, getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } },
  getProfile: async () => ({ id: 'u1', role: 'rider', full_name: 'Ravi', area: 'Adyar', vehicle_type: 'bike', tags: [], bio: '', photo: null, consented_at: '2026-01-01' }),
  getProfiles: async () => [],
  listShipments: async () => { lists++; return parcels },
  listRequests: async () => [],
  rpc: async (fn: string, args?: Record<string, unknown>) => { sent.push({ fn, args }); return true },
}))
import { AppProvider, useApp } from '../../src/lib/session'
import { ToastProvider } from '../../src/components/Toast'

type Watch = { ok: (p: GeolocationPosition) => void; fail: (e: GeolocationPositionError) => void }
let watch: Watch | null = null
beforeAll(() => {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { watchPosition: (ok: Watch['ok'], fail: Watch['fail']) => { watch = { ok, fail }; return 1 }, clearWatch() {} } })
})
beforeEach(() => { sent.length = 0; watch = null; lists = 0; parcels = [] })
afterEach(cleanup)

let go: (on: boolean) => void = () => {}
const Probe = () => { const { duty, setOnDuty } = useApp(); go = setOnDuty; return <p data-testid="duty">{`${duty.on ? 'on' : 'off'}|${duty.error}`}</p> }
const mount = async () => {
  render(<ToastProvider><AppProvider userId="u1" fallback={() => <p>loading</p>}><Probe /></AppProvider></ToastProvider>)
  await screen.findByTestId('duty')
}
const error = (code: number) => ({ code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3, message: '' }) as GeolocationPositionError
const fix = (lat: number, lng: number) => ({ coords: { latitude: lat, longitude: lng } }) as GeolocationPosition
const state = () => screen.getByTestId('duty').textContent

describe('going on duty', () => {
  it('sends the position again when the app is shown again', async () => {
    await mount()
    act(() => go(true))
    await waitFor(() => expect(watch).not.toBeNull())
    act(() => watch!.ok(fix(13.0012, 80.2565)))
    await waitFor(() => expect(sent.filter((s) => s.fn === 'set_presence')).toHaveLength(1))
    act(() => { document.dispatchEvent(new Event('visibilitychange')) })
    await waitFor(() => expect(sent.filter((s) => s.fn === 'set_presence')).toHaveLength(2))
  })
  it('stays on duty when the GPS signal is slow or lost, and says it is waiting', async () => {
    await mount()
    act(() => go(true))
    await waitFor(() => expect(watch).not.toBeNull())
    act(() => watch!.fail(error(3)))
    await waitFor(() => expect(state()).toBe('on|Waiting for a GPS signal. You stay on duty.'))
    act(() => watch!.fail(error(2)))
    expect(state()).toMatch(/^on\|Waiting/)
  })
  it('clears the waiting message and shares the position when a fix arrives', async () => {
    await mount()
    act(() => go(true))
    await waitFor(() => expect(watch).not.toBeNull())
    act(() => watch!.fail(error(3)))
    await waitFor(() => expect(state()).toMatch(/Waiting/))
    act(() => watch!.ok(fix(13.0012, 80.2565)))
    await waitFor(() => expect(state()).toBe('on|'))
    expect(sent.find((s) => s.fn === 'set_presence')?.args).toMatchObject({ lat: 13.0012, lng: 80.2565 })
  })
  it('goes off duty with the permission message when location is refused', async () => {
    await mount()
    act(() => go(true))
    await waitFor(() => expect(watch).not.toBeNull())
    act(() => watch!.fail(error(1)))
    await waitFor(() => expect(state()).toBe('off|Location permission is needed to go on duty.'))
  })
  it('tells the server when the rider goes off duty', async () => {
    await mount()
    act(() => go(true))
    act(() => go(false))
    await waitFor(() => expect(sent.some((s) => s.fn === 'go_off_duty')).toBe(true))
  })
})

describe('refreshing the dashboard', () => {
  it('tells the sender when their own parcel moves, not on first load and not for others', async () => {
    const p = (status: string, customer_id = 'u1') => ({ id: customer_id + 'p', awb: customer_id === 'u1' ? 'KP0000000001' : 'KP0000000002', customer_id, status })
    parcels = [p('accepted'), p('accepted', 'x')]
    await mount()
    await waitFor(() => expect(lists).toBeGreaterThan(0))
    expect(screen.queryByText(/Parcel KP/)).toBeNull()
    parcels = [p('delivered'), p('delivered', 'x')]
    act(() => { dispatchEvent(new Event('online')) })
    expect(await screen.findByText('Parcel KP0000000001 is delivered')).toBeTruthy()
    expect(screen.queryByText(/KP0000000002/)).toBeNull()
  })
  it('refreshes when the connection returns', async () => {
    await mount()
    const before = lists
    act(() => { dispatchEvent(new Event('online')) })
    await waitFor(() => expect(lists).toBe(before + 1))
  })
  const hidden = (v: boolean) => Object.defineProperty(document, 'hidden', { configurable: true, get: () => v })
  afterEach(() => { hidden(false); vi.useRealTimers() })
  it('pauses every 8 seconds while the tab is hidden, and catches up when it is shown again', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    await mount()
    await waitFor(() => expect(lists).toBeGreaterThan(0))
    hidden(true)
    const before = lists
    await act(async () => { await vi.advanceTimersByTimeAsync(25_000) })
    expect(lists).toBe(before)
    hidden(false)
    await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(10) })
    expect(lists).toBe(before + 1)
    await act(async () => { await vi.advanceTimersByTimeAsync(8_100) })
    expect(lists).toBeGreaterThan(before + 1)
  })
})
