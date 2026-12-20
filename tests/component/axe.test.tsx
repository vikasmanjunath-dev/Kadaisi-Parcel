// @vitest-environment jsdom
import axe from 'axe-core'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

const person = { id: 'u1', full_name: 'Asha Devi', area: 'Adyar', role: 'customer', vehicle_type: null, tags: ['Documents'], bio: 'Hello', photo: null, consented_at: null }
const parcel = { id: '11111111-1111-4111-8111-111111111111', awb: 'KP0000000001', customer_id: 'u1', rider_id: null, pickup_area: 'Adyar', drop_area: 'Porur', weight_kg: 2, service: 'express', price_paise: 12000, status: 'booked', pickup_lat: 13, pickup_lng: 80.2, created_at: '2026-12-01T10:00:00Z' }
const rider = { id: 'r1', full_name: 'Ravi Kumar', area: 'Adyar', role: 'rider', vehicle_type: 'bike', tags: ['Food safe'], bio: 'Ten years', photo: null }
const app = { me: person, userId: 'u1', error: '', refresh: async () => {}, reloadMe: async () => {}, setOnDuty() {}, setGhost() {}, duty: { on: false, ghost: false, position: null, error: '' },
  data: { shipments: [parcel], requests: [], people: new Map([['r1', rider]]) } }
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({
  ...(await orig<object>()),
  rpc: async () => null, listRiders: async () => [rider], getContacts: async () => ({ email: 'a@b.in', phone: '9876543210', vehicle_reg: null, share_phone: false, share_email: false }),
  shipmentExtras: async () => ({ events: [], otp: '4821', contacts: { pickup_address: '1 A St', drop_address: '2 B St', receiver_name: 'Meena', receiver_phone: '9123456789' } }),
  getShipment: async () => parcel, liveRiders: async () => [], deliveredSince: async () => [], listShipments: async () => [], allShipments: async () => [],
}))
import Book from '../../src/pages/Book'
import Profile from '../../src/pages/Profile'
import Find from '../../src/pages/Find'
import Dashboard from '../../src/pages/Dashboard'
import ShipmentDetail from '../../src/pages/ShipmentDetail'
import Auth from '../../src/pages/Auth'
import NotFound from '../../src/pages/NotFound'
import EnquiryForm from '../../src/components/EnquiryForm'
import { ToastProvider } from '../../src/components/Toast'
import { FaqList, FareTable, Hero } from '../../src/components/site-blocks'
import { FareExplorer, TrackBox, VehiclePicker } from '../../src/components/interactive'

beforeAll(() => { HTMLCanvasElement.prototype.getContext = (() => null) as never; window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
afterEach(cleanup)

// jsdom has no layout or painted colours, so contrast and layout-dependent rules are left to the browser tests
const OFF = ['color-contrast', 'color-contrast-enhanced', 'scrollable-region-focusable', 'region', 'landmark-one-main', 'page-has-heading-one']
async function problems(container: HTMLElement) {
  const result = await axe.run(container, { rules: Object.fromEntries(OFF.map((r) => [r, { enabled: false }])) })
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)
}
const view = (ui: React.ReactNode, path = '/') => render(<MemoryRouter initialEntries={[path]}><ToastProvider><Routes><Route path="*" element={<>{ui}</>} /></Routes></ToastProvider></MemoryRouter>)

describe('the checker itself', () => {
  it('does find a real problem (an unlabelled field and an image with no alternative text)', async () => {
    const { container } = render(<><input /><img src="/x.png" /></>)
    const found = await problems(container)
    expect(found.join()).toMatch(/label/)
    expect(found.join()).toMatch(/image-alt/)
  })
})

describe('no accessibility violations that need no layout (axe, in jsdom)', () => {
  it.each([
    ['book a parcel', <Book />],
    ['profile', <Profile />],
    ['find riders', <Find />],
    ['dashboard', <Dashboard />],
    ['log in', <Auth mode="login" />],
    ['sign up', <Auth mode="signup" />],
    ['forgot password', <Auth mode="forgot" />],
    ['enquiry form', <EnquiryForm />],
    ['page header, FAQ and fare table', <><Hero title="Pricing" lead="Simple fares for every parcel across Chennai." /><FaqList items={[{ q: 'How is the price worked out?', a: 'By distance.' }]} /><FareTable from="Adyar" /></>],
    ['fare explorer and vehicle picker', <><FareExplorer /><VehiclePicker /><TrackBox /></>],
    ['not found', <NotFound />],
  ] as const)('%s', async (_name, ui) => {
    const { container } = view(ui)
    await screen.findAllByRole('heading')
    await new Promise((r) => setTimeout(r, 30))
    expect(await problems(container)).toEqual([])
  })
  it('the parcel page', async () => {
    const { container } = render(<MemoryRouter initialEntries={[`/app/shipment/${parcel.id}`]}><ToastProvider><Routes><Route path="/app/shipment/:id" element={<ShipmentDetail />} /></Routes></ToastProvider></MemoryRouter>)
    await screen.findByTestId('otp')
    expect(await problems(container)).toEqual([])
  })
})
