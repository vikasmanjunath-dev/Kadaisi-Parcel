// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

let auth: unknown = undefined
let configured = true
let ready = true
let failure = ''
const app = { me: { role: 'rider', full_name: 'Ravi' }, userId: 'u1', data: { shipments: [], requests: [] as unknown[], people: new Map() }, refresh: async () => {}, error: '', duty: { on: false, ghost: false, position: null, error: '' }, setOnDuty() {}, setGhost() {}, reloadMe: async () => {} }
const signOut = vi.fn()
vi.mock('../../src/lib/api', async (orig) => ({ ...(await orig<object>()), get configured() { return configured }, db: { auth: { signOut: () => signOut() } } }))
vi.mock('../../src/lib/session', () => ({
  useAuth: () => auth,
  useApp: () => app,
  AppProvider: ({ children, fallback }: { children: React.ReactNode; fallback: (e: string, retry: () => void) => React.ReactNode }) => (ready ? <>{children}</> : <>{fallback(failure, () => { ready = true })}</>),
}))
vi.mock('../../src/pages/Dashboard', () => ({ default: () => <p>dashboard page</p> }))
vi.mock('../../src/pages/Find', () => ({ default: () => <p>find page</p> }))
vi.mock('../../src/pages/Profile', () => ({ default: () => <p>profile page</p> }))
vi.mock('../../src/pages/Book', () => ({ default: () => <p>book page</p> }))
vi.mock('../../src/pages/ShipmentDetail', () => ({ default: () => <p>detail page</p> }))
vi.mock('../../src/pages/MapPage', () => ({ default: () => <p>map page</p> }))
import AppShell from '../../src/pages/AppShell'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { auth = { user: { id: 'u1' } }; configured = true; ready = true; failure = ''; app.data.requests = []; signOut.mockClear() })
afterEach(cleanup)
const show = (path = '/app') => render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/app/*" element={<AppShell />} /><Route path="/login" element={<p>login page</p>} /></Routes></MemoryRouter>)

describe('app shell', () => {
  it('says the server is not set up when the keys are missing', () => {
    configured = false; show()
    expect(screen.getByText('Server not configured')).toBeTruthy()
  })
  it('waits while the sign-in is being checked, and sends a signed-out visitor to log in', () => {
    auth = undefined
    const { unmount } = show()
    expect(screen.queryByText('login page')).toBeNull()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
    unmount()
    auth = null; show()
    expect(screen.getByText('login page')).toBeTruthy()
  })
  it('shows a way out when the account cannot be loaded: try again, or sign out', async () => {
    ready = false; failure = 'Failed to fetch'; show()
    expect(screen.getByText('Can\'t connect')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(signOut).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })
  it('shows four tabs, marks the current one, and takes the person to the others', async () => {
    show()
    expect(await screen.findByText('dashboard page')).toBeTruthy()
    const bar = screen.getByRole('navigation', { name: 'Main' })
    const tabs = Array.from(bar.querySelectorAll('a')).filter((a) => a.getAttribute('href')?.startsWith('/app')).map((a) => a.textContent)
    expect(tabs).toEqual(['Dashboard', 'Find', 'Map', 'Profile'])
    expect(screen.getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current')).toBe('page')
    await userEvent.click(screen.getByRole('link', { name: 'Profile' }))
    expect(await screen.findByText('profile page')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Profile' }).getAttribute('aria-current')).toBe('page')
    await userEvent.click(screen.getByRole('link', { name: 'Map' }))
    expect(await screen.findByText('map page')).toBeTruthy()
  })
  it.each([['/app/book', 'book page'], ['/app/shipment/abc', 'detail page']])('opens %s', async (path, text) => {
    show(path)
    expect(await screen.findByText(text)).toBeTruthy()
  })
  it('sends an address that does not exist back to the dashboard', async () => {
    show('/app/nothing-here')
    expect(await screen.findByText('dashboard page')).toBeTruthy()
  })
  it('counts only the rider’s own waiting requests on the Dashboard tab', async () => {
    app.data.requests = [{ status: 'pending', rider_id: 'u1' }, { status: 'pending', rider_id: 'u1' }, { status: 'pending', rider_id: 'other' }, { status: 'accepted', rider_id: 'u1' }]
    show()
    const badge = await screen.findByTestId('badge')
    expect(badge.textContent).toContain('2')
    expect(badge.textContent).toContain('pending requests')
  })
  it('takes the number off the app icon when the person leaves the app', async () => {
    const clear = vi.fn(async () => {})
    Object.assign(navigator, { setAppBadge: async () => {}, clearAppBadge: clear })
    app.data.requests = [{ status: 'pending', rider_id: 'u1' }]
    const view = show()
    await screen.findByTestId('badge')
    expect(clear).not.toHaveBeenCalled()
    view.unmount()
    expect(clear).toHaveBeenCalledTimes(1)
  })
  it('shows no badge when nothing is waiting', async () => {
    show()
    await screen.findByText('dashboard page')
    expect(screen.queryByTestId('badge')).toBeNull()
  })
})

describe('without a network', () => {
  it('says so while the app is open, and stops saying it when the connection is back', async () => {
    show()
    expect(screen.queryByText(/You are offline/)).toBeNull()
    act(() => { dispatchEvent(new Event('offline')) })
    expect(await screen.findByText(/You are offline/)).toBeTruthy()
    act(() => { dispatchEvent(new Event('online')) })
    await waitFor(() => expect(screen.queryByText(/You are offline/)).toBeNull())
  })
})
