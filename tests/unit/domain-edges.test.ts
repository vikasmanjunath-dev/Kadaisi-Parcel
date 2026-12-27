import { cluster } from '../../src/lib/domain'
import { describe, expect, it } from 'vitest'

describe('a cluster', () => {
  it('holds every rider at their average position', () => {
    const riders = [{ lat: 13.04, lng: 80.23 }, { lat: 13.041, lng: 80.231 }, { lat: 13.042, lng: 80.232 }]
    const groups = cluster(riders, 11)
    expect(groups.flatMap((g) => g.items)).toHaveLength(3)
    expect(groups).toHaveLength(1)
    expect(groups[0].lat).toBeCloseTo(13.041, 6)
    expect(groups[0].lng).toBeCloseTo(80.231, 6)
  })
})
