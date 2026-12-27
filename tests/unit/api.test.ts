import { beforeEach, describe, expect, it, vi } from 'vitest'

type Result = { data?: unknown; error?: { message: string } | null; count?: number }
let results: Result[] = []
const seen: [string, ...unknown[]][] = []
// every method returns the same chain; awaiting it takes the next prepared answer
const chain = (): unknown => new Proxy({}, { get: (_t, name: string) => name === 'then'
  ? (ok: (r: Result) => unknown) => Promise.resolve(ok({ data: null, error: null, ...results.shift() }))
  : (...args: unknown[]) => { seen.push([name, ...args]); return chain() } })
vi.stubEnv('VITE_SUPABASE_URL', 'http://127.0.0.1:54321')
vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test')
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: (t: string) => { seen.push(['from', t]); return chain() }, rpc: (fn: string) => { seen.push(['rpc', fn]); return chain() } }) }))
const api = await import('../../src/lib/api')
beforeEach(() => { results = []; seen.length = 0 })

describe('errors', () => {
  it('says "No connection" for the browser\u2019s offline words, and keeps a real message', async () => {
    results = [{ error: { message: 'TypeError: Failed to fetch' } }, { error: { message: 'That parcel is already on its way' } }]
    await expect(api.rpc('x')).rejects.toThrow('No connection. Check your internet and try again.')
    await expect(api.rpc('x')).rejects.toThrow('That parcel is already on its way')
  })
})

describe('the whole parcel file', () => {
  it('asks page after page until an empty one', async () => {
    results = [{ data: [{ id: 1 }, { id: 2 }] }, { data: [{ id: 3 }] }, { data: [] }]
    expect(await api.allShipments('u1')).toHaveLength(3)
    expect(seen.filter(([m]) => m === 'range').map(([, from]) => from)).toEqual([0, 2, 3])
  })
})

describe('riders', () => {
  it('counts live riders without fetching them', async () => {
    results = [{ count: 7 }]
    expect(await api.countLiveRiders()).toBe(7)
    expect(seen).toContainEqual(['select', 'user_id', { count: 'exact', head: true }])
    expect(seen).toContainEqual(['eq', 'ghost', false])
    const [, , since] = seen.find(([m]) => m === 'gt') as [string, string, string]
    expect(Date.now() - Date.parse(since)).toBeGreaterThanOrEqual(180_000)
    expect(Date.now() - Date.parse(since)).toBeLessThan(185_000)
  })
  it('leaves out a position whose profile cannot be read', async () => {
    results = [{ data: [{ user_id: 'a', lat: 1, lng: 2, heartbeat_at: 'now' }, { user_id: 'b', lat: 3, lng: 4, heartbeat_at: 'now' }] }, { data: [{ id: 'b', full_name: 'Bala' }] }]
    expect(await api.liveRiders()).toEqual([{ id: 'b', full_name: 'Bala', lat: 3, lng: 4, heartbeat_at: 'now' }])
  })
})
