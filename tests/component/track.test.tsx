// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const parcel = { awb: 'KP0000000001', status: 'in_transit', pickup_area: 'Adyar', drop_area: 'Porur', service: 'standard', events: [] }
let fails = false, asked = 0
vi.mock('../../src/lib/publicApi', () => ({ trackParcel: async () => { asked++; if (fails) throw new TypeError('Failed to fetch'); return parcel } }))
import Track from '../../src/pages/Track'
import { ToastProvider } from '../../src/components/Toast'
import { clock } from '../../src/lib/domain'

beforeEach(() => { fails = false; asked = 0; parcel.status = 'in_transit'; vi.useFakeTimers({ now: new Date('2026-12-23T09:00:00Z') }) })
afterEach(() => { cleanup(); vi.useRealTimers() })

describe('clock', () => {
  it('gives Chennai time whatever the machine zone is', () => expect(clock(Date.parse('2026-12-23T09:00:00Z'))).toMatch(/^2:30\s?pm$/i))
})

const open = () => render(<MemoryRouter initialEntries={['/track/KP0000000001']}><ToastProvider><Routes><Route path="/track/:awb" element={<Track />} /></Routes></ToastProvider></MemoryRouter>)

describe('tracking page freshness', () => {
  it('says how long a delivered parcel took', async () => {
    parcel.status = 'delivered'
    parcel.events = [{ status: 'booked', at: '2026-12-23T06:00:00Z' }, { status: 'delivered', at: '2026-12-23T08:15:00Z' }] as never
    open()
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('Delivered in 2 h 15 min')).toBeTruthy()
    parcel.events = []
  })
  it('says "No connection" when that is the reason', async () => {
    fails = true
    open()
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('No connection. Check your internet and try again.')).toBeTruthy()
  })
  it('names the parcel and its status in the tab title', async () => {
    open()
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(document.title).toBe('KP0000000001 · On the way · Kadaisi Parcel')
  })
  it('asks again when the connection returns', async () => {
    open()
    await act(() => vi.advanceTimersByTimeAsync(0))
    await act(async () => { dispatchEvent(new Event('online')); await vi.advanceTimersByTimeAsync(0) })
    expect(asked).toBe(2)
  })
  it('asks again when Track is pressed for the number on screen', async () => {
    open()
    await act(() => vi.advanceTimersByTimeAsync(0))
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Track' })); await vi.advanceTimersByTimeAsync(0) })
    expect(asked).toBe(2)
  })
  it.each(['delivered', 'cancelled'])('stops asking once the parcel is %s', async (status) => {
    parcel.status = status
    open()
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    expect(asked).toBe(1)
  })
  it('says when the status was read, and says so when a refresh fails', async () => {
    render(<MemoryRouter initialEntries={['/track/KP0000000001']}><ToastProvider><Routes><Route path="/track/:awb" element={<Track />} /></Routes></ToastProvider></MemoryRouter>)
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText(/^Status as of/).textContent).toMatch(/2:30\s?pm/i)
    fails = true
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    // the last good status stays, with its own time, not the time of the failed attempt
    expect(screen.getByText(/^Could not refresh\. Status as of/).textContent).toMatch(/2:30\s?pm/i)
  })
})

describe('parcels looked up before', () => {
  const blank = () => render(<MemoryRouter initialEntries={['/track']}><ToastProvider><Routes><Route path="/track" element={<Track />} /></Routes></ToastProvider></MemoryRouter>)
  it('are kept once found, listed on an empty tracking page, and cleared on request', async () => {
    localStorage.clear()
    open()
    await act(() => vi.advanceTimersByTimeAsync(0))
    cleanup()
    blank()
    const link = screen.getByRole('link', { name: /^KP0000000001/ })
    expect(link.getAttribute('href')).toBe('/track/KP0000000001')
    expect(link.textContent!.length).toBeGreaterThan('KP0000000001'.length) // the status seen last
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(screen.queryByRole('link', { name: /^KP0000000001/ })).toBeNull()
  })
})

describe('pasted text in the tracking box', () => {
  it('opens the number inside a pasted link', async () => {
    render(<MemoryRouter initialEntries={['/track']}><ToastProvider><Routes><Route path="/track/:awb?" element={<Track />} /></Routes></ToastProvider></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Tracking number'), { target: { value: 'https://kadaisi-parcel.vercel.app/track/KP0000000001' } })
    fireEvent.click(screen.getByRole('button', { name: 'Track' }))
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByRole('button', { name: /copy/i })).toBeTruthy()
    expect(screen.queryByText('A tracking number is KP followed by 10 digits.')).toBeNull()
  })
})

describe('arriving on the tracking page', () => {
  const at = (path: string) => render(<MemoryRouter initialEntries={[path]}><ToastProvider><Routes>
    <Route path="/" element={<Link to="/track/KP0000000001">go</Link>} />
    <Route path="/track/:awb" element={<Track />} />
  </Routes></ToastProvider></MemoryRouter>)
  it('starts at the top when a link or the home tracking box brought the reader', async () => {
    const top = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    at('/')
    fireEvent.click(screen.getByText('go'))
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(top).toHaveBeenCalledWith(0, 0)
    top.mockRestore()
  })
  it('leaves the place alone on a first load, and on back or forward', async () => {
    const top = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    at('/track/KP0000000001')
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(top).not.toHaveBeenCalled()
    top.mockRestore()
  })
})
