// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RegionPicker from '../../src/components/RegionPicker'
import { REGIONS, boardSequence, chosen } from '../../src/content/highway'

beforeEach(() => { chosen.region = 'all' })
afterEach(cleanup)

describe('RegionPicker', () => {
  it('lists every region as a pressed-state button, with All pressed first', () => {
    render(<RegionPicker />)
    expect(screen.getAllByRole('button')).toHaveLength(REGIONS.length)
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('group', { name: 'Districts on the highway boards' })).toBeTruthy()
  })
  it('remembers the choice for a road built later, and tells the road that is already built', async () => {
    const heard = vi.fn(); addEventListener('road:region', heard as EventListener)
    render(<RegionPicker />)
    await userEvent.click(screen.getByRole('button', { name: 'Tamil Nadu' }))
    expect(chosen.region).toBe('tn')
    expect((heard.mock.calls.at(-1)![0] as CustomEvent).detail).toBe('tn')
    expect(screen.getByRole('button', { name: 'Tamil Nadu' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'All' }).getAttribute('aria-pressed')).toBe('false')
    removeEventListener('road:region', heard as EventListener)
  })
  it('starts from what was chosen before', () => {
    chosen.region = 'mh'
    render(<RegionPicker />)
    expect(screen.getByRole('button', { name: 'Maharashtra' }).getAttribute('aria-pressed')).toBe('true')
  })
})

describe('boardSequence', () => {
  it.each([['ap', 'ANDHRA PRADESH'], ['tn', 'TAMIL NADU'], ['mh', 'MAHARASHTRA']] as const)('%s shows only that state’s boards', (r, state) => {
    const boards = boardSequence(r)
    expect(boards.length).toBeGreaterThan(0)
    expect(boards.every((b) => b.state === state)).toBe(true)
  })
  it('"all" mixes the three states and their neighbours, with no board twice in a row', () => {
    const boards = boardSequence('all')
    expect(new Set(boards.map((b) => b.state)).size).toBeGreaterThan(3)
    boards.forEach((b, i) => { if (i) expect(b).not.toBe(boards[i - 1]) })
  })
  it('names three towns in capitals on every board, and only territories are marked as such', () => {
    for (const r of ['all', 'ap', 'tn', 'mh'] as const) for (const b of boardSequence(r)) {
      expect(b.towns).toHaveLength(3)
      for (const t of [b.state, ...b.towns]) expect(t).toBe(t.toUpperCase())
      expect(b.kind === 'territory').toBe(b.state === 'UNION TERRITORIES')
    }
  })
})
