import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// The site tells visitors fixed numbers (kilograms, wrong tries, bookings an hour, minutes on the map). The database is what
// enforces them. These tests read both, so a number cannot be changed in one place and left stale in the other.
const sql = readdirSync('supabase/migrations').sort().map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n')
const dir = (d: string) => readdirSync(d).filter((f) => f.endsWith('.ts') || f.endsWith('.tsx')).map((f) => readFileSync(`${d}/${f}`, 'utf8'))
const text = [...dir('src/content'), ...dir('src/components'), ...dir('src/pages'), ...dir('src/pages/site')].join('\n')
const numbers = (re: RegExp) => [...text.matchAll(re)].map((m) => Number(m[1]))

describe('numbers shown to visitors match the database', () => {
  it('a parcel weighs at most the kilograms the text says', () => {
    const limit = Number(/weight_kg numeric\(\d+,\d+\) not null check \(weight_kg > 0 and weight_kg <= (\d+)\)/.exec(sql)?.[1])
    expect(limit).toBe(30)
    const said = numbers(/[Uu]p to (\d+) ?kg/g)
    expect(said.length).toBeGreaterThan(3)
    expect(new Set(said)).toEqual(new Set([limit]))
  })
  it('five wrong delivery codes lock a parcel, as the text says', () => {
    expect(sql).toMatch(/sec\.attempts >= 5 then return 'locked'/)
    expect(text.match(/[Ff]ive wrong/g)?.length).toBeGreaterThan(2)
    expect(text).not.toMatch(/(?:[Tt]hree|[Ff]our|[Ss]ix|[Tt]en|\b[0-46-9]) wrong (?:tries|codes|attempts)/)
  })
  it('bookings are limited to the number an hour the text says', () => {
    const limits = [...sql.matchAll(/from shipments s where s\.customer_id = me and s\.created_at > now\(\) - interval '1 hour'\) >= (\d+)/g)].map((m) => Number(m[1]))
    expect(limits.length).toBeGreaterThan(0)
    expect(new Set(limits).size).toBe(1)
    expect(new Set(numbers(/up to (\d+) bookings/gi))).toEqual(new Set(limits))
  })
  it('a rider disappears from the map after the minutes the text says', () => {
    const windows = [...sql.matchAll(/heartbeat_at > now\(\) - interval '(\d+) minutes'/g)].map((m) => Number(m[1]))
    expect(new Set(windows)).toEqual(new Set([3]))
    expect(text).toMatch(/within 3 minutes/i)
  })
})
