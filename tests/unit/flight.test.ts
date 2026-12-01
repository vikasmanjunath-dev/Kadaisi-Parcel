import { describe, expect, it } from 'vitest'
import { FOV, GATES, SCREEN, flightAt, fullDistance, gateZ, progressAt, screenOpacity } from '../../src/world/flight'

const half = Math.tan((FOV * Math.PI) / 360)

describe('the road on the home page', () => {
  it('stands exactly where the whole film picture fills the window, on any desktop shape', () => {
    for (const aspect of [1.3, 1.6, 1.82, 2.1, 2.39, 2.8]) {
      const away = fullDistance(aspect)
      const wide = half * aspect * away, tall = half * away // half of what the camera sees there
      expect(wide).toBeGreaterThanOrEqual(SCREEN.w / 2 - 1e-9) // nothing cut off
      expect(tall).toBeGreaterThanOrEqual(SCREEN.h / 2 - 1e-9)
      expect(Math.min(wide - SCREEN.w / 2, tall - SCREEN.h / 2)).toBeCloseTo(0, 6) // and no smaller than it can be
    }
  })

  it('only ever flies forward as the page is scrolled, without jumps', () => {
    let before = flightAt(0, 1.8).z
    for (let p = 0.005; p < GATES.length; p += 0.005) {
      const { z } = flightAt(p, 1.8)
      expect(z).toBeLessThanOrEqual(before + 1e-9)
      expect(before - z).toBeLessThan(1.2)
      before = z
    }
  })

  it('flies into each screen, passes through it, and starts the next part on the way', () => {
    for (let i = 0; i < GATES.length - 1; i++) {
      expect(flightAt(i, 1.8)).toMatchObject({ gate: i, into: 0 })
      const full = flightAt(i + 0.65, 1.8)
      expect(full.into).toBe(1)
      expect(full.y).toBeCloseTo(SCREEN.y, 9)
      expect(full.z - gateZ(i)).toBeLessThanOrEqual(fullDistance(1.8))
      expect(screenOpacity(full.z, i)).toBe(1)
      expect(flightAt(i + 0.8, 1.8).gate).toBe(i + 1)
      expect(screenOpacity(flightAt(i + 0.99, 1.8).z, i)).toBe(0) // behind us
    }
    const last = GATES.length - 1
    expect(flightAt(last + 0.9, 1.8).z - gateZ(last)).toBeCloseTo(fullDistance(1.8), 6) // the end card is arrived at
  })

  it('reads progress from where the sections are', () => {
    const tops = [0, 1000, 3000]
    expect(progressAt(-5, tops, 4000)).toBe(0)
    expect(progressAt(500, tops, 4000)).toBeCloseTo(0.5, 9)
    expect(progressAt(2000, tops, 4000)).toBeCloseTo(1.5, 9)
    expect(progressAt(9999, tops, 4000)).toBeCloseTo(2.999, 9)
    expect(progressAt(100, [], 100)).toBe(0)
  })

  it('gives every gate its own stretch of the film, in order, inside the running time', () => {
    for (const [i, g] of GATES.entries()) {
      expect(g.from).toBeLessThan(g.to)
      expect(g.to).toBeLessThanOrEqual(60)
      if (i) expect(g.from).toBeGreaterThanOrEqual(GATES[i - 1].to)
    }
  })
})
