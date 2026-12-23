import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'

// B-029: the newest definition of the booking function must draw tracking numbers from the secure generator
describe('tracking numbers', () => {
  it('come from gen_random_bytes, not random()', () => {
    const dir = 'supabase/migrations'
    const last = readdirSync(dir).sort().map((f) => readFileSync(`${dir}/${f}`, 'utf8'))
      .filter((sql) => /function create_shipment\(/.test(sql)).pop()!
    const line = last.split('\n').find((l) => l.includes("code := 'KP'"))!
    expect(line).toContain('gen_random_bytes')
    expect(line).not.toMatch(/\brandom\(\)/)
  })
})
