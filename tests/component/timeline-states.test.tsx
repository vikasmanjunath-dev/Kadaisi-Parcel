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
