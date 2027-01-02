import { afterEach, describe, expect, it, vi } from 'vitest'
import { patient } from '../../src/lib/api'
import { friendly, SILENT_MESSAGE } from '../../src/lib/errors'

const seen = vi.fn<typeof fetch>(() => Promise.resolve(new Response()))
afterEach(() => { vi.unstubAllGlobals(); seen.mockClear() })
const signal = async (url: string, method?: string) => {
  vi.stubGlobal('fetch', seen)
  await patient(url, method ? { method } : undefined)
  return seen.mock.calls.at(-1)![1]?.signal
}

describe('a server that never answers', () => {
  it('is given up on for sign-in and for reads', async () => {
    expect(await signal('https://x/auth/v1/token', 'POST')).toBeInstanceOf(AbortSignal)
    expect(await signal('https://x/rest/v1/shipments')).toBeInstanceOf(AbortSignal)
  })
  it('is waited for on other writes, so a saved booking is never reported as failed', async () => {
    expect(await signal('https://x/rest/v1/rpc/create_shipment', 'POST')).toBeUndefined()
    expect(await signal('https://x/rest/v1/profiles', 'PATCH')).toBeUndefined()
  })
  it('is said in plain words', () => {
    for (const m of ['signal timed out', 'TimeoutError: signal timed out', 'The operation timed out.']) expect(friendly(new Error(m))).toBe(SILENT_MESSAGE)
  })
})
