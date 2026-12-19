import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ACTIVE_MS, COOLDOWN_MS, HEARTBEAT_MS, RATE_LIMIT } from '../../src/lib/domain'

// The app checks these limits to show the right button; the database enforces them. They must be the same numbers.
const sql = readdirSync('supabase/migrations').sort().map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n')

describe('limits in the app and in the database', () => {
  it('a customer may send the same number of pickup requests an hour', () => {
    const m = /from pickup_requests where customer_id = me and created_at > now\(\) - interval '1 hour'\) >= (\d+)/.exec(sql)
    expect(Number(m?.[1])).toBe(RATE_LIMIT)
  })
  it('a declined rider can be asked again after the same number of hours', () => {
    const m = /declined[^;]*interval '(\d+) hours'/.exec(sql)
    expect(Number(m?.[1]) * 3600_000).toBe(COOLDOWN_MS)
  })
  it('a rider counts as on duty for the same minutes', () => {
    const m = /heartbeat_at > now\(\) - interval '(\d+) minutes'/.exec(sql)
    expect(Number(m?.[1]) * 60_000).toBe(ACTIVE_MS)
  })
  it('the phone reports its position often enough to stay on duty, with room to miss a few', () => {
    expect(HEARTBEAT_MS * 3).toBeLessThanOrEqual(ACTIVE_MS)
  })
})
