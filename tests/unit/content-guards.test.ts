import { VEHICLES } from '../../src/lib/config'
import { VEHICLE_GUIDE, WHAT_YOU_SEE } from '../../src/content/site'
import { FLOW } from '../../src/lib/domain'
import { describe, expect, it } from 'vitest'

describe('vehicles', () => {
  it('are described one for one, in the same order', () => {
    expect(VEHICLE_GUIDE.map((v) => v.type)).toEqual([...VEHICLES])
  })
})
describe('status explanations', () => {
  it('cover every step of a delivery', () => {
    for (const s of FLOW) expect((WHAT_YOU_SEE as Record<string, string>)[s]).toBeTruthy()
  })
})
