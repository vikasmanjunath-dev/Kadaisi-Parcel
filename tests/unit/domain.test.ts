import { describe, expect, it } from 'vitest'
import * as d from '../../src/lib/domain'
import { AREAS } from '../../src/lib/config'
import { CUTS, MOVES, filmCamera } from '../../src/content/camera'
import { PIVOT, overscan } from '../../src/lib/film3d'
import { cueAt, scrubLength, timeAt } from '../../src/content/film'

describe('request state machine', () => {
  const states: d.RequestStatus[] = ['none', 'pending', 'accepted', 'declined', 'cancelled', 'completed']
  const actions: d.RequestAction[] = ['send', 'accept', 'decline', 'cancel', 'release', 'complete']
  const actors: d.Actor[] = ['customer', 'rider']
  const legal: Record<string, d.RequestStatus> = {
    'none send customer': 'pending', 'declined send customer': 'pending', 'cancelled send customer': 'pending',
    'pending accept rider': 'accepted', 'pending decline rider': 'declined', 'pending cancel customer': 'cancelled',
    'accepted release customer': 'cancelled', 'accepted release rider': 'cancelled', 'accepted complete rider': 'completed', 'completed send customer': 'pending',
  }
  for (const s of states) for (const a of actions) for (const who of actors) {
    const key = `${s} ${a} ${who}`
    it(`${key} -> ${legal[key] ?? 'illegal'}`, () => expect(d.transition(s, a, who)).toBe(legal[key] ?? null))
  }
})

describe('cooldown and rate limit', () => {
  const now = 1_000_000_000
  it('counts down 24 h after a decline', () => {
    expect(d.cooldownLeft(null, now)).toBe(0)
    expect(d.cooldownLeft(now, now)).toBe(d.COOLDOWN_MS)
    expect(d.cooldownLeft(now - d.COOLDOWN_MS + 1, now)).toBe(1)
    expect(d.cooldownLeft(now - d.COOLDOWN_MS, now)).toBe(0)
  })
  it('limits to 20 per rolling hour', () => {
    expect(d.rateLimited(Array(19).fill(now), now)).toBe(false)
    expect(d.rateLimited(Array(20).fill(now), now)).toBe(true)
    expect(d.rateLimited(Array(20).fill(now - 3600_000), now)).toBe(false)
  })
})

describe('validators', () => {
  it.each([['9876543210', true], ['5876543210', false], ['98765', false], ['98765432100', false]])('phone %s', (v, ok) => expect(d.validPhone(v)).toBe(ok))
  it.each([['TN07AB1234', true], ['tn 07 ab 1234', true], ['TN-07-A-1234', true], ['TN7AB1234', false], ['1234', false]])('vehicle %s', (v, ok) => expect(d.validVehicleReg(v)).toBe(ok))
  it.each([['a@b.in', true], ['a@b', false], ['a b@c.in', false]])('email %s', (v, ok) => expect(d.validEmail(v)).toBe(ok))
  it.each([['+91 98765 43210', '9876543210'], ['098765-43210', '9876543210'], ['919876543210', '9876543210'], ['9198765432', '9198765432']])('reads the mobile number typed as %s', (v, out) => expect(d.normalizePhone(v)).toBe(out))
  it.each([['kp 12345 67890', true], ['KP-1234567890', true], ['KP123', false], ['1234567890', false]])('tracking number %s', (v, ok) => expect(d.validAwb(v)).toBe(ok))
  it('password length', () => { expect(d.validPassword('1234567')).toBe(false); expect(d.validPassword('12345678')).toBe(true) })
})

describe('presence', () => {
  it('expires at 3 minutes', () => {
    const now = Date.now()
    expect(d.isActive(now - 179_000, now)).toBe(true)
    expect(d.isActive(now - 180_000, now)).toBe(false)
  })
  it('rounds to 4 decimals', () => { expect(d.roundCoord(13.041849)).toBe(13.0418); expect(d.roundCoord(80.23415)).toBeCloseTo(80.2342, 4) })
  it('checks the service area, edges included', () => {
    const b = { minLat: 1, maxLat: 2, minLng: 3, maxLng: 4 }
    expect(d.inArea(1, 3, b)).toBe(true); expect(d.inArea(2, 4, b)).toBe(true)
    expect(d.inArea(0.999, 3, b)).toBe(false); expect(d.inArea(1.5, 4.001, b)).toBe(false)
    for (const a of Object.values(AREAS)) expect(d.inArea(a.lat, a.lng)).toBe(true)
  })
})

describe('filters, pricing, clustering, detents', () => {
  const r = (id: string, over: Partial<d.Rider>): d.Rider => ({ id, full_name: 'Arun Raj', area: 'Adyar', vehicle_type: 'bike', tags: ['Documents'], bio: '', photo: null, ...over })
  const list = [r('1', {}), r('2', { full_name: 'Priya', vehicle_type: 'van', area: 'Porur', tags: ['Heavy loads'] })]
  it('filters by text, vehicle, area and tag', () => {
    const ids = (f: d.RiderFilter) => d.filterRiders(list, f).map((x) => x.id)
    expect(ids({})).toEqual(['1', '2']); expect(ids({ q: 'priy' })).toEqual(['2']); expect(ids({ q: 'documents' })).toEqual(['1'])
    expect(ids({ vehicle: 'van' })).toEqual(['2']); expect(ids({ area: 'Adyar' })).toEqual(['1']); expect(ids({ tag: 'Heavy loads' })).toEqual(['2'])
    expect(ids({ vehicle: 'van', area: 'Adyar' })).toEqual([])
  })
  it('prices by distance, weight and speed', () => {
    const a = AREAS.Adyar
    expect(d.quotePaise(a, a, 1, 'standard')).toBe(4900)
    expect(d.quotePaise(a, a, 2.1, 'standard')).toBe(4900 + 3000)
    expect(d.quotePaise(a, AREAS.Porur, 1, 'same_day')).toBeGreaterThan(d.quotePaise(a, AREAS.Porur, 1, 'express'))
  })
  it('clusters only when zoomed out', () => {
    const pts = [{ lat: 13, lng: 80.2 }, { lat: 13.0001, lng: 80.2001 }]
    expect(d.cluster(pts, 15)).toHaveLength(2)
    expect(d.cluster(pts, 11).reduce((n, c) => n + c.items.length, 0)).toBe(2)
    expect(d.cluster(pts, 11).length).toBe(1)
  })
  it('snaps or closes the sheet', () => {
    expect(d.snapDetent(0.35, 0)).toBe(0.3); expect(d.snapDetent(0.55, 0)).toBe(0.6); expect(d.snapDetent(0.9, 0)).toBe(0.92)
    expect(d.snapDetent(0.6, 2)).toBe(0.92); expect(d.snapDetent(0.6, -1.5)).toBe(0.3)
    expect(d.snapDetent(0.15, 0)).toBeNull(); expect(d.snapDetent(0.3, -1)).toBeNull()
  })
})

describe('film scroll mapping', () => {
  const marks = [{ at: 0, time: 1 }, { at: 1000, time: 4 }, { at: 3000, time: 20 }, { at: 4000, time: 58 }]
  it('shows each section its own moment of the film', () => {
    expect(timeAt(0, marks)).toBe(1)
    expect(timeAt(500, marks)).toBe(2.5)
    expect(timeAt(1000, marks)).toBe(4)
    expect(timeAt(2000, marks)).toBe(12)
    expect(timeAt(-10, marks)).toBe(1)
    expect(timeAt(9999, marks)).toBe(58)
  })
  it('only ever travels forward within a shot, starting again at the cut', () => {
    for (let i = 0; i < CUTS.length - 1; i++) {
      let last = -1
      for (let t = CUTS[i]; t < Math.min(CUTS[i + 1], 56); t += 0.05) {
        const { travel = 0, still } = filmCamera(t)
        if (!still && last >= 0) expect(travel).toBeGreaterThanOrEqual(last - 1e-9)
        expect(travel).toBeLessThanOrEqual(0.081)
        last = still ? -1 : travel
      }
    }
    expect(filmCamera(57).travel ?? 0).toBe(0) // the end card stays whole
  })
  it('ends at the footer on long pages, at the bottom on short ones', () => {
    expect(scrubLength(9000, 9600, 800)).toBe(8200)
    expect(scrubLength(900, 1500, 800)).toBe(700)
  })
  it('shows a subtitle only inside its window', () => {
    expect(cueAt(16)?.en).toMatch(/Three trucks/)
    expect(cueAt(17.5)).toBeUndefined()
    expect(cueAt(0)).toBeUndefined()
  })
})

describe('3D camera', () => {
  it('has a shot for every cut of the film, in order', () => {
    expect(CUTS[0]).toBe(0); expect(CUTS.at(-1)).toBe(60); expect(CUTS).toHaveLength(30)
    for (let i = 1; i < CUTS.length; i++) expect(CUTS[i]).toBeGreaterThan(CUTS[i - 1])
  })
  it('has a hand-written move for each shot before the end card', () => {
    expect(MOVES).toHaveLength(CUTS.length - 2)
  })
  it('moves boldly but within limits, and the overscan covers it', () => {
    let widest = 0, deepest = 0
    for (let t = 0; t < 60; t += 1 / 24) {
      const c = filmCamera(t)
      expect(Math.abs(c.x)).toBeLessThanOrEqual(0.071)
      expect(Math.abs(c.y)).toBeLessThanOrEqual(0.025)
      expect(c.dolly).toBeGreaterThanOrEqual(0)
      expect(c.dolly).toBeLessThanOrEqual(0.181)
      expect(overscan(c)).toBeLessThan(1.13) // never crops more than about 6% a side
      widest = Math.max(widest, Math.abs(c.x)); deepest = Math.max(deepest, c.dolly)
    }
    expect(widest).toBeGreaterThan(0.05)
    expect(deepest).toBeGreaterThan(0.15)
  })
  it('keeps every sample inside the frame', () => {
    for (const view of [{ x: 0.095, y: 0, dolly: 0 }, { x: 0.06, y: 0.055, dolly: 0.5 }, { x: 0, y: 0, dolly: 0.3 }]) {
      const z = overscan(view)
      for (const depth of [0, PIVOT, 0.6, 1]) for (const edge of [-0.5, 0.5]) for (const cam of [view.x, -view.x]) {
        expect(Math.abs(edge / (z + view.dolly * (depth - PIVOT)) - cam * (depth - PIVOT))).toBeLessThanOrEqual(0.5)
      }
    }
    expect(overscan({ x: 0, y: 0, dolly: 0 })).toBe(1)
  })
  it('holds the caption corner while captions show, and never softens the end card', () => {
    expect(filmCamera(1).still).toBe(true)
    expect(filmCamera(43).still).toBe(true)
    expect(filmCamera(5).still).toBe(false)
    expect(filmCamera(57).dof).toBe(0)
  })
})

describe('farePaise (the fare explorer and the booking share it)', () => {
  it('adds base, distance and each kg after the first, to the nearest rupee', async () => {
    const { farePaise } = await import('../../src/lib/domain')
    expect(farePaise(18, 2, 'express')).toBe(31200) // 99 + 18 × 11 + 15
    expect(farePaise(1, 1, 'standard')).toBe(5800) // 49 + 9
  })
  it('gives the booking quote for the estimated road distance between two areas', async () => {
    const { farePaise, quotePaise, distanceKm } = await import('../../src/lib/domain')
    const a = { lat: 13.0418, lng: 80.2341 }, b = { lat: 12.9815, lng: 80.218 }
    expect(quotePaise(a, b, 5, 'same_day')).toBe(farePaise(distanceKm(a, b) * 1.3, 5, 'same_day'))
  })
})

describe('money, names and distance', () => {
  it('writes paise as rupees with Indian grouping', () => { expect(d.rupees(4900)).toBe('₹49'); expect(d.rupees(12345600)).toBe('₹1,23,456') })
  it('takes at most two initials', () => { expect(d.initials('  asha  devi kumar ')).toBe('AD'); expect(d.initials('')).toBe('') })
  it('measures zero for the same point and the same both ways', () => {
    const a = { lat: 13.04, lng: 80.23 }, b = { lat: 12.98, lng: 80.22 }
    expect(d.distanceKm(a, a)).toBe(0)
    expect(d.distanceKm(a, b)).toBeCloseTo(d.distanceKm(b, a), 9)
  })
})

describe('shipment flow', () => {
  it('moves a rider forward one step at a time, ending at delivered', () => {
    for (const [from, to] of Object.entries(d.NEXT_STATUS)) expect(d.FLOW.indexOf(to!)).toBe(d.FLOW.indexOf(from as d.ShipmentStatus) + 1)
    expect(d.NEXT_STATUS.delivered).toBeUndefined()
  })
  it('has a label for every step', () => { for (const s of [...d.FLOW, 'cancelled' as const]) expect(d.STATUS_LABEL[s]).toBeTruthy() })
})

describe('search words', () => {
  it('needs every word, in any order and any case', () => {
    expect(d.matchesWords('Ravi Kumar Adyar van', 'VAN ravi')).toBe(true)
    expect(d.matchesWords('Ravi Kumar Adyar van', 'ravi bike')).toBe(false)
    expect(d.matchesWords('anything', '')).toBe(true)
  })
})

describe('initials with wide characters', () => {
  it('keeps the whole character', () => expect(d.initials('\u{1F69A} Ravi')).toBe('\u{1F69A}R'))
})

describe('booking day', () => {
  it('is the Chennai date, also just after midnight there', () => expect(d.shortDate('2026-12-24T19:00:00Z')).toBe('25 Dec'))
})

describe('delivery time', () => {
  const run = (end: string) => d.tookText([{ status: 'booked', at: '2026-12-01T10:00:00Z' }, { status: 'delivered', at: end }])
  it.each([['2026-12-01T10:00:20Z', '1 min'], ['2026-12-01T10:45:00Z', '45 min'], ['2026-12-01T12:15:00Z', '2 h 15 min'], ['2026-12-01T13:00:00Z', '3 h'], ['2026-12-04T10:00:00Z', '3 days']])('to %s is %s', (end, text) => expect(run(end)).toBe(text))
  it('says nothing before delivery or for impossible times', () => {
    expect(d.tookText([{ status: 'booked', at: '2026-12-01T10:00:00Z' }])).toBeNull()
    expect(run('2026-11-30T10:00:00Z')).toBeNull()
  })
})

describe('pasted tracking numbers', () => {
  it.each([
    ['https://kadaisi-parcel.vercel.app/track/KP0123456789', 'KP0123456789'],
    ['Your parcel kp 01234-56789 is on the way', 'KP0123456789'],
    ['KP0123456789 and again KP0123456789', 'KP0123456789'],
  ])('reads %s', (text, awb) => expect(d.awbFromText(text)).toBe(awb))
  it.each(['KP01234567890', 'KP0123456789 or KP9876543210', 'SKP0123456789', 'hello'])('leaves %s as typed', (text) => expect(d.awbFromText(text)).toBe(text))
})

describe('the code message pasted into the tracking box', () => {
  it('yields its own tracking number, though it names it twice', () => {
    expect(d.awbFromText(d.codeMessage('KP0123456789', '4827', 'https://kadaisi-parcel.vercel.app'))).toBe('KP0123456789')
  })
})
