// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// the signed-in context and the rider list are plain values the tests set
const app: { me: { role: 'customer' | 'rider' }; userId: string; data: unknown } = { me: { role: 'customer' }, userId: 'r1', data: null }
let riders: unknown[] = []
vi.mock('../../src/lib/session', async (orig) => ({ ...(await orig<object>()), useApp: () => app }))
vi.mock('../../src/lib/api', async (orig) => ({ ...(await orig<object>()), listRiders: async () => riders }))
import Find from '../../src/pages/Find'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList })
beforeEach(() => { riders = []; app.me = { role: 'customer' }; app.data = { shipments: [], requests: [], people: new Map() } })
afterEach(cleanup)
const show = () => render(<MemoryRouter><Find /></MemoryRouter>)
const rider = (id: string, full_name: string, extra = {}) => ({ id, full_name, area: 'Adyar', vehicle_type: 'bike', tags: [], bio: '', photo: null, ...extra })
const job = (id: string, awb: string, status = 'booked') => ({ id, awb, rider_id: 'r1', customer_id: 'c1', pickup_area: 'Adyar', drop_area: 'Porur', price_paise: 12000, status, service: 'express' })

describe('find riders (customer)', () => {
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
