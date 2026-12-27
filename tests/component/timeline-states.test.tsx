// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import Timeline from '../../src/components/Timeline'

beforeAll(() => {
  window.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }) as unknown as MediaQueryList
})
afterEach(cleanup)

describe('progress bar', () => {
  it.each([['booked', '1'], ['picked_up', '3'], ['delivered', '5']] as const)('%s shows %s of 5', (status, done) => {
    render(<Timeline status={status} events={[]} />)
    expect(screen.getByTestId('track-progress').getAttribute('data-done')).toBe(done)
    expect(screen.getByTestId('track-progress').getAttribute('data-total')).toBe('5')
  })
})
describe('a repeated step', () => {
  it('uses the newest time', () => {
    const { container } = render(<Timeline status="accepted" events={[{ status: 'accepted', at: '2026-12-01T05:00:00Z' }, { status: 'accepted', at: '2026-12-02T05:00:00Z' }]} />)
    expect(container.querySelector('time')?.getAttribute('dateTime')).toBe('2026-12-02T05:00:00Z')
  })
})
describe('steps read aloud', () => {
  it('marks reached steps done and the rest not yet', () => {
    render(<Timeline status="accepted" events={[]} />)
    const spoken = screen.getAllByRole('listitem').map((li) => li.textContent)
    expect(spoken).toEqual(['Booked, done', 'Rider assigned, done', 'Picked up, not yet', 'On the way, not yet', 'Delivered, not yet'])
  })
})
