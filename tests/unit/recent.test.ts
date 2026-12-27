// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { RECENT_MAX, forgetAwbs, recentAwbs, recentStatus, rememberAwb } from '../../src/lib/recent'

beforeEach(() => localStorage.clear())
const awb = (n: number) => `KP${String(n).padStart(10, '0')}`

describe('recent tracking numbers', () => {
  it('keeps the newest first, once each, five at most', () => {
    for (let i = 1; i <= 7; i++) rememberAwb(awb(i))
    rememberAwb('kp 00000 00005')
    expect(recentAwbs()).toEqual([5, 7, 6, 4, 3].map(awb))
    expect(recentAwbs()).toHaveLength(RECENT_MAX)
  })
  it('ignores what is not a tracking number, and survives bad storage', () => {
    rememberAwb('hello')
    expect(recentAwbs()).toEqual([])
    localStorage.setItem('kp-recent', '{"a":1}')
    expect(recentAwbs()).toEqual([])
    localStorage.setItem('kp-recent', '["x",5,"KP0000000009"]')
    expect(recentAwbs()).toEqual([awb(9)])
  })
  it('keeps the last seen status only while the number is listed', () => {
    rememberAwb(awb(1), 'booked')
    rememberAwb(awb(1), 'delivered')
    expect(recentStatus(awb(1))).toBe('delivered')
    for (let i = 2; i <= 6; i++) rememberAwb(awb(i), 'booked')
    expect(recentStatus(awb(1))).toBeUndefined()
    forgetAwbs()
    expect(recentStatus(awb(6))).toBeUndefined()
  })
  it('can be cleared', () => {
    rememberAwb(awb(1))
    forgetAwbs()
    expect(recentAwbs()).toEqual([])
  })
})
