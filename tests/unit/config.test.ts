import { describe, expect, it } from 'vitest'
import { BOUNDS, parseBounds } from '../../src/lib/config'

const CHENNAI = [12.85, 13.23, 80.1, 80.32]
describe('service area setting', () => {
  it('uses Chennai when nothing is set', () => { expect(parseBounds()).toEqual(CHENNAI); expect(parseBounds('')).toEqual(CHENNAI) })
  it('reads four numbers as min latitude, max latitude, min longitude, max longitude', () => {
    expect(parseBounds('12.0,13.0,79.0,80.0')).toEqual([12, 13, 79, 80])
    expect(parseBounds(' 12 , 13 , 79 , 80 ')).toEqual([12, 13, 79, 80])
  })
  it.each(['12,13,79', '12,13,79,80,81', 'a,b,c,d', '13,12,79,80', '12,13,80,79', '12,13,,80', ',,,', '12,13,79,'])('falls back to Chennai for "%s"', (v) => {
    expect(parseBounds(v)).toEqual(CHENNAI)
  })
  it('exposes the limits the map and the area check use', () => {
    expect(BOUNDS.minLat).toBeLessThan(BOUNDS.maxLat)
    expect(BOUNDS.minLng).toBeLessThan(BOUNDS.maxLng)
  })
})
