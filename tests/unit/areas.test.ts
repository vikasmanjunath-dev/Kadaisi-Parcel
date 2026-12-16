import { describe, expect, it } from 'vitest'
import { AREAS, BOUNDS } from '../../src/lib/config'
import { distanceKm, inArea, quotePaise } from '../../src/lib/domain'

describe('areas', () => {
  it('are all inside the service bounds', () => { for (const [name, a] of Object.entries(AREAS)) expect(inArea(a.lat, a.lng, BOUNDS), name).toBe(true) })
  it('are all at least a kilometre from each other, so no two share a fare', () => {
    const names = Object.keys(AREAS)
    for (const a of names) for (const b of names) if (a < b) expect(distanceKm(AREAS[a], AREAS[b]), `${a} to ${b}`).toBeGreaterThan(1)
  })
  it('give the same fare in both directions', () => {
    expect(quotePaise(AREAS.Adyar, AREAS.Porur, 2, 'express')).toBe(quotePaise(AREAS.Porur, AREAS.Adyar, 2, 'express'))
  })
})
