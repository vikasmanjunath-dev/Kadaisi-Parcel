import { describe, expect, it } from 'vitest'
import { CAPTIONS, SECTIONS, SHOTS, flightAt, gateZ, progressAt, sectionOf, shotPosition } from '../../src/world/flight'

describe('the camera on the home page', () => {
  it('moves without jumps through every shot and journey', () => {
    let before = flightAt(0)
    for (let p = 0.002; p < SHOTS.length; p += 0.002) {
      const now = flightAt(p)
      expect(Math.hypot(...now.eye.map((v, k) => v - before.eye[k]))).toBeLessThan(0.6)
      expect(Math.abs(now.fov - before.fov)).toBeLessThan(0.5)
      before = now
    }
  })

  it('starts and ends each shot where it was composed, then travels to the next', () => {
    for (const [i, shot] of SHOTS.entries()) {
      expect(flightAt(i).eye).toEqual([shot.from.eye[0], shot.from.eye[1], shot.from.eye[2] + gateZ(i)])
      expect(flightAt(i + 0.64).eye[2]).toBeCloseTo(shot.to.eye[2] + gateZ(i), 9)
      expect(flightAt(i + 0.5)).toMatchObject({ gate: i, travel: 0 })
      if (i < SHOTS.length - 1) expect(flightAt(i + 0.85).gate).toBe(i + 1)
    }
  })

  it('keeps the camera above the ground and in front of every shot', () => {
    for (const s of SHOTS) for (const pose of [s.from, s.to]) {
      expect(pose.eye[1]).toBeGreaterThanOrEqual(0.2) // the lowest is the flick's hero angle, still above the road
      expect(pose.eye[2]).toBeGreaterThan(pose.look[2])
    }
  })

  it('gives every shot of the film to exactly one section, in order', () => {
    expect(SECTIONS.flat()).toEqual(SHOTS.map((_, i) => i))
    for (const [i, shots] of SECTIONS.entries()) for (const shot of shots) expect(sectionOf(shot)).toBe(i)
    expect(shotPosition(0)).toBe(0)
    expect(Math.floor(shotPosition(2.5))).toBe(SECTIONS[2][0] + 1)
    expect(SHOTS.map((s) => s.name)).toEqual(['depot', 'boss', 'lorry', 'tea', 'specs', 'men', 'flip', 'eyes', 'touch', 'coin', 'sunset', 'sunrise', 'handover', 'thanks', 'end'])
  })

  it('has a caption entry for every scene, and none for a scene that does not exist', () => {
    expect(Object.keys(CAPTIONS).sort()).toEqual(SHOTS.map((s) => s.name).sort())
  })

  it('reads progress from where the sections are', () => {
    const tops = [0, 1000, 3000]
    expect(progressAt(-5, tops, 4000)).toBe(0)
    expect(progressAt(500, tops, 4000)).toBeCloseTo(0.5, 9)
    expect(progressAt(2000, tops, 4000)).toBeCloseTo(1.5, 9)
    expect(progressAt(9999, tops, 4000)).toBeCloseTo(2.999, 9)
    expect(progressAt(100, [], 100)).toBe(0)
  })
})
