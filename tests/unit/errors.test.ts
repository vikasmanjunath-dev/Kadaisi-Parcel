import { describe, expect, it } from 'vitest'
import { friendly } from '../../src/lib/errors'

describe('error messages', () => {
  it.each(['TypeError: Failed to fetch', 'NetworkError when attempting to fetch resource.', 'Load failed'])('explains "%s"', (m) => {
    expect(friendly(new Error(m))).toMatch(/check your connection/i)
  })
  it('keeps a message written for people', () => expect(friendly(new Error('Invalid login credentials'))).toBe('Invalid login credentials'))
  it('never shows an empty message', () => expect(friendly(null)).toBeTruthy())
})
