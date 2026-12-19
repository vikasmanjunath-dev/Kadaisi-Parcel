// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { BookAgain, ParcelLabel, SendCode, ShareTracking } from '../../src/components/shipment-actions'
import { ToastProvider } from '../../src/components/Toast'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
const nav = navigator as unknown as Record<string, unknown>
beforeEach(() => { delete nav.share })
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const wrap = (ui: React.ReactNode) => render(<MemoryRouter><ToastProvider>{ui}</ToastProvider></MemoryRouter>)

describe('ShareTracking', () => {
  it('opens the phone share sheet with the public tracking link', async () => {
    const share = vi.fn(async () => {}); nav.share = share
    wrap(<ShareTracking awb="KP0000000001" />)
    await userEvent.click(screen.getByRole('button', { name: /Share tracking link/ }))
    expect(share).toHaveBeenCalledWith({ title: 'Kadaisi Parcel parcel KP0000000001', url: `${location.origin}/track/KP0000000001` })
  })
  it('copies the link where there is no share sheet, and says so', async () => {
    const write = vi.fn(async () => {}); Object.assign(nav, { clipboard: { writeText: write } })
    wrap(<ShareTracking awb="KP0000000001" />)
    await userEvent.click(screen.getByRole('button', { name: /Share tracking link/ }))
    expect(write).toHaveBeenCalledWith(`${location.origin}/track/KP0000000001`)
    expect(await screen.findByText('Tracking link copied')).toBeTruthy()
  })
  it('says nothing when the share sheet is closed by the person', async () => {
    nav.share = async () => { throw Object.assign(new Error('cancelled'), { name: 'AbortError' }) }
    wrap(<ShareTracking awb="KP0000000001" />)
    await userEvent.click(screen.getByRole('button', { name: /Share tracking link/ }))
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByText(/Could not share/)).toBeNull()
  })
  it('shows the link in the message when sharing fails for another reason', async () => {
    nav.share = async () => { throw new Error('denied') }
    wrap(<ShareTracking awb="KP0000000001" />)
    await userEvent.click(screen.getByRole('button', { name: /Share tracking link/ }))
    expect(await screen.findByText(`Could not share. Link: ${location.origin}/track/KP0000000001`)).toBeTruthy()
  })
})

describe('BookAgain', () => {
  it('opens the booking form carrying what the parcel had', async () => {
    const Where = () => { const l = useLocation(); return <p data-testid="s">{l.pathname}|{JSON.stringify(l.state)}</p> }
    const again = { from: 'Adyar', to: 'Porur', weight: '2', service: 'express' as const, name: 'Meena' }
    render(<MemoryRouter><Routes><Route path="/" element={<BookAgain again={again} />} /><Route path="/app/book" element={<Where />} /></Routes></MemoryRouter>)
    await userEvent.click(screen.getByRole('link', { name: /Book again/ }))
    expect(screen.getByTestId('s').textContent).toBe(`/app/book|${JSON.stringify(again)}`)
  })
})

describe('SendCode', () => {
  const props = { awb: 'KP0000000001', otp: '4821', phone: '9123456789', receiver: 'Meena' }
  it('writes a text to the receiver’s number with the code and the tracking link, safely encoded', () => {
    wrap(<SendCode {...props} />)
    const a = screen.getByRole('link', { name: 'Text the code to Meena' })
    const href = a.getAttribute('href')!
    expect(href.startsWith('sms:+919123456789?&body=')).toBe(true)
    const body = decodeURIComponent(href.split('body=')[1])
    expect(body).toContain('KP0000000001')
    expect(body).toContain('Code 4821')
    expect(body).toContain(`${location.origin}/track/KP0000000001`)
    expect(href).not.toMatch(/ |:\/\/.*\?.*\?/)
  })
})

describe('ParcelLabel', () => {
  const label = { awb: 'KP0000000001', service: 'express' as const, weight: 2, from: 'Adyar', to: 'Porur', address: '2 B St', receiver: 'Meena' }
  it('puts the label outside the app, as the only thing the printer gets, and prints on request', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {})
    const { container } = wrap(<ParcelLabel label={label} />)
    const printed = screen.getByTestId('parcel-label')
    expect(container.contains(printed)).toBe(false)
    expect(printed.parentElement).toBe(document.body)
    expect(printed.textContent).toContain('KP0000000001')
    expect(printed.textContent).toContain('To: Meena')
    expect(printed.textContent).toContain('2 B St, Porur, Chennai')
    await userEvent.click(screen.getByRole('button', { name: /Print parcel label/ }))
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1))
  })
  it('is removed from the page when the screen is left', () => {
    const { unmount } = wrap(<ParcelLabel label={label} />)
    unmount()
    expect(screen.queryByTestId('parcel-label')).toBeNull()
  })
})
