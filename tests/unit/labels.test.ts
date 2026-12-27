import { labelBox } from '../../src/components/phoneLabels'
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
