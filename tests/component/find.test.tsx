// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// the signed-in context and the rider list are plain values the tests set
const app: { me: { role: 'customer' | 'rider' }; userId: string; data: unknown } = { me: { role: 'customer' }, userId: 'r1', data: null }
let riders: unknown[] = []
let live: string[] = []
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({ ...(await orig<object>()), listRiders: async () => riders, liveRiders: async () => live.map((id) => ({ id })) }))
import Find from '../../src/pages/Find'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { localStorage.clear(); riders = []; live = []; app.me = { role: 'customer' }; app.data = { shipments: [], requests: [], people: new Map() } })
afterEach(cleanup)
const show = () => render(<MemoryRouter><Find /></MemoryRouter>)
const rider = (id: string, full_name: string, extra = {}) => ({ id, full_name, area: 'Adyar', vehicle_type: 'bike', tags: [], bio: '', photo: null, ...extra })
const job = (id: string, awb: string, status = 'booked') => ({ id, awb, rider_id: 'r1', customer_id: 'c1', pickup_area: 'Adyar', drop_area: 'Porur', price_paise: 12000, status, service: 'express' })

describe('find riders (customer)', () => {
  it('can show only starred riders, and shows all again when none is left', async () => {
    riders = [rider('a', 'Arun Raj'), rider('b', 'Bala Kumar')]
    show()
    expect(screen.queryByRole('button', { name: 'Starred' })).toBeNull()
    await userEvent.click(await screen.findByRole('button', { name: 'Favourite Bala Kumar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Starred' }))
    expect(screen.queryByText('Arun Raj')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Favourite Bala Kumar' }))
    expect(screen.getByText('Arun Raj')).toBeTruthy()
  })
  it('lists a starred rider first, ahead of one on duty, and remembers it', async () => {
    riders = [rider('a', 'Arun Raj'), rider('b', 'Bala Kumar')]; live = ['a']
    show()
    await userEvent.click(await screen.findByRole('button', { name: 'Favourite Bala Kumar' }))
    expect(screen.getByRole('button', { name: 'Favourite Bala Kumar' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getAllByRole('listitem')[0].textContent).toContain('Bala Kumar')
    cleanup(); show()
    expect((await screen.findByRole('button', { name: 'Favourite Bala Kumar' })).getAttribute('aria-pressed')).toBe('true')
  })
  it('reads who is on duty again when the connection returns', async () => {
    riders = [rider('a', 'Arun Raj')]; live = ['a']
    show()
    await screen.findByText('On duty now', { exact: false })
    live = []
    dispatchEvent(new Event('online'))
    await waitFor(() => expect(screen.queryByText('On duty now', { exact: false })).toBeNull())
  })
  it('puts the rider who is on duty first and says so', async () => {
    riders = [rider('a', 'Arun Raj'), rider('b', 'Bala Kumar')]; live = ['b']
    show()
    await screen.findByText('On duty now', { exact: false })
    const rows = screen.getAllByRole('listitem').map((r) => r.textContent)
    expect(rows[0]).toContain('Bala Kumar')
    expect(rows[0]).toContain('On duty now')
    expect(rows[1]).not.toContain('On duty now')
  })
  it('says there are no riders yet, with no filter button to press, when the list is empty', async () => {
    show()
    expect(await screen.findByText('No riders yet')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Clear filters' })).toBeNull()
  })
  it('lists riders, narrows them by search, and clears the search from the empty state', async () => {
    riders = [rider('a', 'Arun Raj'), rider('b', 'Bala Kumar')]
    show()
    expect(await screen.findByText('Arun Raj')).toBeTruthy()
    await userEvent.type(screen.getByLabelText('Search'), 'bala')
    expect(screen.queryByText('Arun Raj')).toBeNull()
    await userEvent.clear(screen.getByLabelText('Search'))
    await userEvent.type(screen.getByLabelText('Search'), 'zzzz')
    expect(screen.getByText('No riders match')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(screen.getByText('Arun Raj')).toBeTruthy()
  })
})

describe('find riders: filters and states', () => {
  beforeEach(() => {
    riders = [rider('a', 'Arun Raj', { vehicle_type: 'bike', area: 'Adyar', tags: ['Documents'] }), rider('b', 'Bala Kumar', { vehicle_type: 'van', area: 'Porur', tags: [] }), rider('c', 'Chitra', { vehicle_type: 'bike', area: 'Porur', tags: ['Documents'] })]
  })
  const names = () => screen.getAllByRole('listitem').map((li) => li.textContent ?? '')
  it('narrows by vehicle, then area, and by tag which can be pressed again to clear', async () => {
    show()
    await screen.findByText('Arun Raj')
    await userEvent.selectOptions(screen.getByLabelText('Vehicle'), 'bike')
    expect(screen.queryByText('Bala Kumar')).toBeNull()
    await userEvent.selectOptions(screen.getByLabelText('Area'), 'Porur')
    expect(names().join()).toMatch(/Chitra/); expect(names().join()).not.toMatch(/Arun/)
    await userEvent.selectOptions(screen.getByLabelText('Vehicle'), '')
    await userEvent.selectOptions(screen.getByLabelText('Area'), '')
    await userEvent.click(screen.getByRole('button', { name: 'Documents' }))
    expect(screen.queryByText('Bala Kumar')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Documents' }))
    expect(screen.getByText('Bala Kumar')).toBeTruthy()
  })
  it('says the count aloud as it changes', async () => {
    show()
    await screen.findByText('Arun Raj')
    expect(screen.getByRole('status').textContent).toBe('3 riders')
    await userEvent.click(screen.getByRole('button', { name: 'Documents' }))
    expect(screen.getByRole('status').textContent).toBe('2 riders')
    await userEvent.type(screen.getByLabelText('Search'), 'arun')
    expect(screen.getByRole('status').textContent).toBe('1 rider')
    await userEvent.type(screen.getByLabelText('Search'), 'zzz')
    expect(screen.getByRole('status').textContent).toBe('No riders')
  })
  it('names the state of each rider in its button', async () => {
    const hoursAgo = new Date(Date.now() - 3600_000).toISOString()
    app.data = { shipments: [], people: new Map(), requests: [
      { id: 'q1', rider_id: 'a', status: 'pending', responded_at: null }, { id: 'q2', rider_id: 'b', status: 'accepted', responded_at: null }, { id: 'q3', rider_id: 'c', status: 'declined', responded_at: hoursAgo }] }
    show()
    expect(await screen.findByRole('button', { name: 'Requested: Arun Raj' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Connected: Bala Kumar' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Declined: Chitra' })).toBeTruthy()
  })
})

describe('find jobs (rider)', () => {
  beforeEach(() => { app.me = { role: 'rider' } })
  it('shows no "Clear search" when nothing was searched for', () => {
    show()
    expect(screen.getByText('Jobs you accept appear here.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull()
  })
  it('finds a job by tracking number typed with spaces, and by area or status', async () => {
    app.data = { shipments: [job('1', 'KP0000000001'), job('2', 'KP0000000002', 'delivered')], requests: [], people: new Map() }
    show()
    expect(screen.getAllByRole('link')).toHaveLength(2)
    await userEvent.type(screen.getByLabelText('Search'), 'kp 0000 000002')
    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.getByText(/KP0000000002/)).toBeTruthy()
    await userEvent.clear(screen.getByLabelText('Search'))
    await userEvent.type(screen.getByLabelText('Search'), 'delivered')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
  it('does not treat a search of only dashes as "everything"', async () => {
    app.data = { shipments: [job('1', 'KP0000000001')], requests: [], people: new Map() }
    show()
    await userEvent.type(screen.getByLabelText('Search'), '- -')
    await waitFor(() => expect(screen.getByText('No job matches that search.')).toBeTruthy())
    await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })
})
