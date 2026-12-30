import { describe, expect, it } from 'vitest'
import { awbFromText, validAwb } from '../../src/lib/domain'

describe('a pasted tracking number', () => {
  it('is picked out of a link or a message', () => {
    for (const text of ['https://kadaisi-parcel.vercel.app/track/KP0000000001', 'Your parcel kp 0000-000001 is on the way. Code 1234', ' KP0000000001 '])
      expect(awbFromText(text)).toBe('KP0000000001')
  })
  it('is not made up from a longer or shorter run of digits', () => {
    for (const text of ['KP00000000011', 'KP000000001', 'call 9876543210']) expect(validAwb(awbFromText(text))).toBe(false)
  })
})
