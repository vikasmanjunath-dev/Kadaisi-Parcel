import { describe, expect, it, vi } from 'vitest'

const said = 'Could not find the function public.create_shipment(request_key) in the schema cache'
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ rpc: async () => ({ data: null, error: { message: said } }) }) }))

describe('a failed request', () => {
  it('shows plain words and keeps the server’s own for code to read', async () => {
    const { rpc } = await import('../../src/lib/api')
    const e = await rpc('create_shipment').then(() => null, (x: Error & { raw?: string }) => x)
    expect(e?.message).not.toContain('schema')
    expect(e?.raw).toBe(said)
  })
})
