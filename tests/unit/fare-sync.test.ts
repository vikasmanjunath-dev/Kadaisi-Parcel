import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EXTRA_KG_PAISE, SERVICES, farePaise, type Service } from '../../src/lib/domain'

const sql = readFileSync('supabase/migrations/20261129000000_init.sql', 'utf8')
const pick = (re: RegExp) => { const m = re.exec(sql); if (!m) throw new Error(`not found in the migration: ${re}`); return m }
const base = pick(/case service when 'standard' then (\d+) when 'express' then (\d+) else (\d+) end\s+\+ km/).slice(1).map(Number)
const perKm = pick(/km \* \(case service when 'standard' then (\d+) when 'express' then (\d+) else (\d+) end\)/).slice(1).map(Number)
const extra = Number(pick(/greatest\(ceil\(weight\) - 1, 0\) \* (\d+)\)/)[1])
const ORDER: Service[] = ['standard', 'express', 'same_day']

// the same arithmetic as the SQL: round((base + km * per_km + extra_kg * charge) / 100) * 100
const inSql = (km: number, kg: number, s: Service) => Math.round((base[ORDER.indexOf(s)] + km * perKm[ORDER.indexOf(s)] + Math.max(Math.ceil(kg) - 1, 0) * extra) / 100) * 100

describe('fare formula: database and app', () => {
  it.each(ORDER)('%s has the same base fare and per-km charge', (s) => {
    expect(SERVICES[s].base).toBe(base[ORDER.indexOf(s)])
    expect(SERVICES[s].perKm).toBe(perKm[ORDER.indexOf(s)])
  })
  it('the charge for each kilogram after the first is the same', () => expect(EXTRA_KG_PAISE).toBe(extra))
  it.each(ORDER.flatMap((s) => [[0.5, 1], [1.5, 1.01], [7.3, 2], [12.5, 7], [30, 30]].map(([km, kg]) => [s, km, kg] as const)))('%s, %s km, %s kg gives the same fare', (s, km, kg) => {
    expect(farePaise(km, kg, s)).toBe(inSql(km, kg, s))
  })
})
