import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('trackParcel', () => {
  beforeEach(() => { vi.resetModules(); vi.stubEnv('VITE_SUPABASE_URL', 'https://db.example'); vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key') })
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals() })

  it('posts the number to the public track function with the public key only', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ awb: 'KP1234567890' }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const { trackParcel } = await import('../../src/lib/publicApi')
    expect(await trackParcel('KP1234567890')).toEqual({ awb: 'KP1234567890' })
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://db.example/rest/v1/rpc/track')
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ apikey: 'anon-key', Authorization: 'Bearer anon-key', 'Content-Type': 'application/json' })
    expect(JSON.parse(init.body as string)).toEqual({ code: 'KP1234567890' })
  })

  it('returns null for an unknown number, and throws when the server or the network fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('null', { status: 200 })))
    const { trackParcel } = await import('../../src/lib/publicApi')
    expect(await trackParcel('KP0000000000')).toBeNull()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })))
    await expect(trackParcel('KP0000000000')).rejects.toThrow('503')
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    await expect(trackParcel('KP0000000000')).rejects.toThrow()
  })

  it('uses a lookup started early once, and only for the same number while it is fresh', async () => {
    vi.useFakeTimers()
    const fetchMock = vi.fn(async () => new Response('null', { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    const { startTracking, trackParcel } = await import('../../src/lib/publicApi')
    startTracking('KP1111111111')
    await trackParcel('KP1111111111'); await trackParcel('KP1111111111')
    expect(fetchMock).toHaveBeenCalledTimes(2) // the early one, then a fresh one
    startTracking('KP1111111111'); await trackParcel('KP2222222222')
    expect(fetchMock).toHaveBeenCalledTimes(4) // another number: the early answer is not used
    startTracking('KP3333333333'); vi.advanceTimersByTime(9000); await trackParcel('KP3333333333')
    expect(fetchMock).toHaveBeenCalledTimes(6) // too old
    vi.useRealTimers()
  })

  it('a failed early lookup is reported to the page that takes it, not as an unhandled error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
    const { startTracking, trackParcel } = await import('../../src/lib/publicApi')
    startTracking('KP4444444444')
    await expect(trackParcel('KP4444444444')).rejects.toThrow()
  })

  it('fails plainly when the server address is missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '')
    const { trackParcel } = await import('../../src/lib/publicApi')
    await expect(trackParcel('KP0000000000')).rejects.toThrow('not set up')
  })
})

describe('a stalled connection', () => {
  it('sends the lookup with a time limit', async () => {
    vi.resetModules()
    vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321'); vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test')
    const send = vi.fn<typeof fetch>(async () => new Response('null'))
    vi.stubGlobal('fetch', send)
    const { trackParcel } = await import('../../src/lib/publicApi')
    await trackParcel('KP0000000001')
    expect(send.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal)
  })
})
