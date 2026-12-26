// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { dropQuote, keepQuote, keptQuote } from '../../src/lib/quote'

afterEach(() => sessionStorage.clear())
const q = { from: 'Adyar', to: 'Porur', weight: '2', service: 'express' } as const

describe('the price kept for the booking form', () => {
  it('is read back until it is dropped', () => {
    keepQuote(q)
    expect(keptQuote()).toEqual(q)
    expect(keptQuote()).toEqual(q)
    dropQuote()
    expect(keptQuote()).toBeNull()
  })
  it.each(['not json', '{"from":"Atlantis","to":"Porur","service":"express"}', '{"from":"Adyar","to":"Porur","service":"drone"}', 'null'])('ignores %s', (raw) => {
    sessionStorage.setItem('kp-quote', raw)
    expect(keptQuote()).toBeNull()
  })
})
