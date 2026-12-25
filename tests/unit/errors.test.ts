import { describe, expect, it } from 'vitest'
import { OFFLINE_MESSAGE, friendly } from '../../src/lib/errors'

describe('error messages', () => {
  it.each(['TypeError: Failed to fetch', 'NetworkError when attempting to fetch resource.', 'Load failed'])('explains "%s"', (m) => {
    expect(friendly(new Error(m))).toBe(OFFLINE_MESSAGE)
  })
  it('keeps a message written for people', () => expect(friendly(new Error('Invalid login credentials'))).toBe('Invalid login credentials'))
  it('never echoes database internals', () => {
    for (const m of ['duplicate key value violates unique constraint "one_open_request"', 'new row violates row-level security policy for table "shipments"',
      'invalid input syntax for type uuid: "x"', 'Could not find the function public.foo in the schema cache', 'Database error saving new user', 'JWT expired'])
      expect(friendly(new Error(m))).not.toMatch(/constraint|row-level|syntax|schema|database|jwt|"/i)
  })
  it('never shows an empty message', () => expect(friendly(null)).toBeTruthy())
})
