import { DETENTS, cluster, codeMessage, snapDetent, transition } from '../../src/lib/domain'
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
describe('a flicked sheet', () => {
  it('closes on a fast flick down and opens fully on a flick up', () => {
    expect(snapDetent(DETENTS[1], -2.5)).toBeNull()
    expect(snapDetent(DETENTS[1], 2)).toBe(DETENTS[2])
  })
})
describe('the code message', () => {
  it('is at most 160 plain characters with the live address', () => {
    const m = codeMessage('KP0000000000', '4827', 'https://kadaisi-parcel.vercel.app')
    expect(m.length).toBeLessThanOrEqual(160)
    expect(m).toMatch(/^[\x20-\x7E]+$/)
  })
})
describe('who may act', () => {
  it('refuses a customer accepting, declining or completing', () => {
    expect(transition('pending', 'accept', 'customer')).toBeNull()
    expect(transition('pending', 'decline', 'customer')).toBeNull()
    expect(transition('accepted', 'complete', 'customer')).toBeNull()
  })
})
