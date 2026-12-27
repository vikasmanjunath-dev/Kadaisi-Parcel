import { declutter, dot, labelBox, overlaps } from '../../src/components/phoneLabels'
import { describe, expect, it } from 'vitest'

describe('label box', () => {
  const at = (anchor: 'start' | 'end' | 'middle') => labelBox(100, 50, 'ADYAR', 10, 1, anchor)
  it('grows right, left or both ways from the anchor point', () => {
    expect([at('start')[0], at('start')[2]]).toEqual([100, 135])
    expect([at('end')[0], at('end')[2]]).toEqual([65, 100])
    expect([at('middle')[0], at('middle')[2]]).toEqual([82.5, 117.5])
  })
  it('sits mostly above the baseline', () => {
    expect([at('start')[1], at('start')[3]]).toEqual([42, 52.5])
  })
})
describe('overlap', () => {
  it('includes near misses, whichever box comes first', () => {
    const a = dot(0, 0, 1), near = dot(2.5, 0, 1), far = dot(4, 0, 1)
    expect(overlaps(a, near)).toBe(true)
    expect(overlaps(near, a)).toBe(true)
    expect(overlaps(a, far)).toBe(false)
    expect(overlaps(a, near, 0)).toBe(false)
  })
})
describe('declutter', () => {
  const item = (id: string, x: number, rank: number) => ({ id, rank, box: dot(x, 0, 5) })
  it('keeps the lower rank number of two that collide, and everything that is clear', () => {
    expect([...declutter([item('village', 0, 3), item('city', 2, 1), item('town', 40, 2)], [])].sort()).toEqual(['city', 'town'])
  })
})
describe('declutter around obstacles', () => {
  it('drops a name that covers an obstacle', () => {
    expect(declutter([{ id: 'city', rank: 1, box: dot(0, 0, 5) }], [dot(3, 0, 1)]).size).toBe(0)
  })
})
