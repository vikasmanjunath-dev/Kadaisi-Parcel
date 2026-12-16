import { describe, expect, it } from 'vitest'
import { normalizeAwb, normalizePhone, normalizeReg, validAwb, validPhone, validVehicleReg } from '../../src/lib/domain'

describe('what people type, cleaned up', () => {
  it.each(['9876543210', '98765 43210', '098765 43210', '+91 98765-43210', '91 (98765) 43210'])('reads "%s" as one mobile number', (s) => {
    expect(normalizePhone(s)).toBe('9876543210')
    expect(validPhone(normalizePhone(s))).toBe(true)
  })
  it.each(['12345', '5876543210', '98765432100'])('does not accept "%s" as a mobile number', (s) => expect(validPhone(normalizePhone(s))).toBe(false))
  it.each(['kp0000000000', 'KP 0000 000000', 'kp-0000-000000'])('reads "%s" as a tracking number', (s) => {
    expect(validAwb(s)).toBe(true)
    expect(normalizeAwb(s)).toBe('KP0000000000')
  })
  it.each(['KP123', 'XX0000000000', 'KP00000000000'])('does not accept "%s" as a tracking number', (s) => expect(validAwb(s)).toBe(false))
  it('reads a vehicle plate with spaces or dashes', () => {
    expect(normalizeReg('tn 07 ab-1234')).toBe('TN07AB1234')
    expect(validVehicleReg('tn 07 ab 1234')).toBe(true)
    expect(validVehicleReg('TN07')).toBe(false)
  })
})
