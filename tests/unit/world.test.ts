import { describe, expect, it } from 'vitest'
import { SPACING, STATIONS, between, cameraAt, progressForScroll, reach, stationAt } from '../../src/world/path'
import { atmosphereAt } from '../../src/content/atmosphere'

describe('3D world journey', () => {
  const last = STATIONS.length - 1
  it('maps scroll to the nine stations and clamps', () => {
    expect(STATIONS).toHaveLength(9)
    expect(progressForScroll(0, 800)).toBe(0)
    expect(progressForScroll(800, 800)).toBe(last)
    expect(progressForScroll(-5, 800)).toBe(0)
    expect(progressForScroll(5, 0)).toBe(0)
    expect(stationAt(2.4)).toBe(2)
    expect(stationAt(99)).toBe(last)
  })
  it('rests at each station and only travels forward', () => {
    expect(between(2.1).t).toBe(0)
    expect(between(2.9).t).toBe(1)
    let x = -Infinity
    for (let p = 0; p <= last; p += 0.05) {
      const next = cameraAt(p, 1.6).look[0]
      expect(next).toBeGreaterThanOrEqual(x - 1e-9)
      x = next
    }
    expect(cameraAt(last, 1.6).look[0]).toBeCloseTo(last * SPACING)
  })
  it('stands far enough back to fit each scene on any screen', () => {
    for (const s of STATIONS) for (const aspect of [0.46, 0.75, 1.6, 2.2]) {
      expect(reach(s, aspect) * 0.364 * aspect).toBeGreaterThanOrEqual(s.half - 1e-9)
    }
  })
})

describe('film atmosphere', () => {
  it('rains only on the road and storm shots, never on the end card', () => {
    expect(atmosphereAt(13).rain).toBe(1)
    expect(atmosphereAt(5).rain).toBe(0)
    expect(atmosphereAt(48).rain).toBe(0)
    expect(atmosphereAt(58)).toEqual({ rain: 0, dust: 0, glows: [] })
  })
  it('keeps glows on screen as their lamps move', () => {
    for (let t = 0; t < 56; t += 0.25) for (const g of atmosphereAt(t).glows) {
      for (const v of [g.x, g.y, g.level]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
    }
    expect(atmosphereAt(9.4).glows[0].x).toBeGreaterThan(atmosphereAt(10.6).glows[0].x)
  })
})
