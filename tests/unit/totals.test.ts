import { describe, expect, it } from 'vitest'
import { codeMessage, parcelsCsv, riderTotals } from '../../src/lib/domain'

it('the delivery text is one SMS: at most 160 characters, none that would halve the limit', () => {
  const text = codeMessage('KP0123456789', '0420', 'https://kadaisi-parcel.vercel.app')
  expect(text.length).toBeLessThanOrEqual(160)
  expect(text).toMatch(/^[A-Za-z0-9 .,:/_-]+$/) // all in the plain SMS alphabet
  expect(text).toContain('Code 0420')
  expect(text).toContain('https://kadaisi-parcel.vercel.app/track/KP0123456789')
})

const now = new Date('2026-12-10T10:00:00+05:30')
describe('T-057 rider totals', () => {
  it('counts only the rider’s own parcels, by Chennai date and the last seven days', () => {
    const at = (iso: string, id: string) => ({ shipment_id: id, at: iso })
    const fares = new Map([['a', 10000], ['b', 20000], ['c', 40000], ['d', 80000]])
    const t = riderTotals([
      at('2026-12-10T00:30:00+05:30', 'a'), // today in Chennai, still yesterday in UTC
      at('2026-12-09T23:30:00+05:30', 'b'), // yesterday
      at('2026-12-02T10:00:00+05:30', 'c'), // eight days ago
      at('2026-12-10T09:00:00+05:30', 'zz'), // someone else's parcel
    ], fares, now)
    expect(t).toEqual({ today: { count: 1, paise: 10000 }, week: { count: 2, paise: 30000 } })
  })
})
describe('T-060 parcel list file', () => {
  it('has a header, one quoted line per parcel and rupees, not paise', () => {
    const csv = parcelsCsv([{ awb: 'KP0000000001', created_at: '2026-12-10T10:00:00+05:30', pickup_area: 'Adyar', drop_area: 'Anna Nagar', service: 'express', weight_kg: 2, price_paise: 19800, status: 'delivered' }])
    const [head, line] = csv.split('\r\n')
    expect(head).toContain('"Tracking number"')
    expect(line).toContain('"KP0000000001"')
    expect(line).toContain('"198"')
    expect(line).toContain('"Anna Nagar"')
    // the words the screens use, and a date no spreadsheet can read two ways
    expect(line).toContain('"2026-12-10 10:00:00"')
    expect(line).toContain('"Express"')
    expect(line).toContain('"Delivered"')
    expect(line).not.toContain('delivered')
  })
  it('calls the fastest speed by its shown name', () => {
    const csv = parcelsCsv([{ awb: 'KP0000000003', created_at: '2026-12-10T23:30:00Z', pickup_area: 'Adyar', drop_area: 'Porur', service: 'same_day', weight_kg: 1, price_paise: 100, status: 'in_transit' }])
    expect(csv).toContain('"2026-12-11 05:00:00"') // already the next day in Chennai
    expect(csv).toContain('"Rush"')
    expect(csv).not.toContain('same_day')
    expect(csv).not.toContain('in_transit')
  })
  it('writes a would-be formula as text', () => {
    const csv = parcelsCsv([{ awb: 'KP0000000002', created_at: '2026-12-10T10:00:00+05:30', pickup_area: '=HYPERLINK("x")', drop_area: '@SUM(1)', service: 'express', weight_kg: 1, price_paise: 100, status: 'booked' }])
    expect(csv).toContain('"\'=HYPERLINK(""x"")"')
    expect(csv).toContain('"\'@SUM(1)"')
  })
})
