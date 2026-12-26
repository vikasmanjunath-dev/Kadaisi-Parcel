// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const parcel = { awb: 'KP0000000001', status: 'in_transit', pickup_area: 'Adyar', drop_area: 'Porur', service: 'standard', events: [] }
let fails = false
let asked = 0
vi.mock('../../src/lib/publicApi', () => ({ trackParcel: async () => { asked++; if (fails) throw new TypeError('Failed to fetch'); return parcel } }))
import Track from '../../src/pages/Track'
import { ToastProvider } from '../../src/components/Toast'
import { clock } from '../../src/lib/domain'

beforeEach(() => { fails = false; vi.useFakeTimers({ now: new Date('2026-12-23T09:00:00Z') }) })
afterEach(() => { cleanup(); vi.useRealTimers() })

describe('clock', () => {
  it('gives Chennai time whatever the machine zone is', () => expect(clock(Date.parse('2026-12-23T09:00:00Z'))).toMatch(/^2:30\s?pm$/i))
})

describe('tracking page freshness', () => {
  it('stops asking once the parcel is delivered', async () => {
    parcel.status = 'delivered'; asked = 0
    render(<MemoryRouter initialEntries={['/track/KP0000000001']}><ToastProvider><Routes><Route path="/track/:awb" element={<Track />} /></Routes></ToastProvider></MemoryRouter>)
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    expect(asked).toBe(1)
    parcel.status = 'in_transit'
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
