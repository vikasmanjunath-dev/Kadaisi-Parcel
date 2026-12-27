import { VEHICLES } from '../../src/lib/config'
import { VEHICLE_GUIDE } from '../../src/content/site'
import { describe, expect, it } from 'vitest'

describe('vehicles', () => {
  it('are described one for one, in the same order', () => {
    expect(VEHICLE_GUIDE.map((v) => v.type)).toEqual([...VEHICLES])
  })
})
