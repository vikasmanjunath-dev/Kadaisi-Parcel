import { describe, expect, it } from 'vitest'
import { directionsUrl } from '../../src/lib/maps'

describe('directions link', () => {
  it('carries the whole address, the area and the city', () => {
    const url = new URL(directionsUrl('Flat 3 & 4, #12 Lake Road', 'Adyar'))
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/')
    expect(url.searchParams.get('destination')).toBe('Flat 3 & 4, #12 Lake Road, Adyar, Chennai')
    expect(url.hash).toBe('')
  })
})
