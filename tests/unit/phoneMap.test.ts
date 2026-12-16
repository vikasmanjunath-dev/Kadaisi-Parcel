import { describe, expect, it } from 'vitest'
import { CITIES, EAST_SEA, H, LAT0, LON0, PINS, ROUTE_POINTS, TOWNS, W, WEST_SEA } from '../../src/components/phoneMapData'

const poly = (d: string) => (d.match(/-?\d+\.?\d*/g) ?? []).map(Number).reduce<[number, number][]>((a, n, i, all) => (i % 2 ? a : [...a, [n, all[i + 1]]]), [])
const inside = (p: [number, number], v: [number, number][]) => {
  let c = false
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) if (v[i][1] > p[1] !== v[j][1] > p[1] && p[0] < ((v[j][0] - v[i][0]) * (p[1] - v[i][1])) / (v[j][1] - v[i][1]) + v[i][0]) c = !c
  return c
}
const seas = [poly(WEST_SEA), poly(EAST_SEA)]
const wet = (x: number, y: number) => seas.some((s) => inside([x, y], s))
const all = [...CITIES.map(([n, x, y]) => [n, x, y] as const), ...ROUTE_POINTS.filter((p) => p[3] !== 'bend').map(([n, lon, lat]) => [n, (lon - LON0) * 68.8, (LAT0 - lat) * 72] as const)]

describe('phone map data', () => {
  it('draws no city or route town in the sea or off the map', () => {
    const bad = all.filter(([, x, y]) => wet(x, y) || x < 8 || y < 8 || x > W - 8 || y > H - 8).map(([n]) => n)
    expect(bad).toEqual([])
  })
  it('has no duplicate place names', () => {
    const names = all.map(([n]) => n)
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([])
  })
  it('names the route stops in order, from Bengaluru to Ahmedabad', () => {
    expect(PINS.map((p) => p.name)).toEqual(['Bengaluru', 'Chennai', 'Vijayawada', 'Hyderabad', 'Mumbai', 'Surat', 'Ahmedabad'])
    expect(TOWNS.length).toBeGreaterThan(10)
  })
  it('lists all 38 Tamil Nadu district headquarters', () => {
    const tn = ['Ariyalur', 'Chengalpattu', 'Chennai', 'Coimbatore', 'Cuddalore', 'Dharmapuri', 'Dindigul', 'Erode', 'Kallakurichi', 'Kanchipuram', 'Nagercoil', 'Karur', 'Krishnagiri', 'Madurai', 'Mayiladuthurai', 'Nagapattinam', 'Namakkal', 'Udhagamandalam', 'Perambalur', 'Pudukkottai', 'Ramanathapuram', 'Ranipet', 'Salem', 'Sivaganga', 'Tenkasi', 'Thanjavur', 'Theni', 'Thoothukudi', 'Tiruchirappalli', 'Tirunelveli', 'Tirupathur', 'Tiruppur', 'Tiruvallur', 'Tiruvannamalai', 'Tiruvarur', 'Vellore', 'Villupuram', 'Virudhunagar']
    const have = new Set(all.map(([n]) => n))
    expect(tn.filter((n) => !have.has(n))).toEqual([])
  })
})

const cross = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => {
  const o = (p: [number, number], q: [number, number], r: [number, number]) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]))
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b)
}
it('draws each coast without crossing itself', () => {
  for (const sea of seas) {
    const coast = sea.slice(0, -2)
    const hits: number[] = []
    for (let i = 1; i < coast.length; i++) for (let j = i + 2; j < coast.length; j++) if (cross(coast[i - 1], coast[i], coast[j - 1], coast[j])) hits.push(i)
    expect(hits).toEqual([])
  }
})

import { PINS as STOPS, ROAD_KM, ROAD_TOTAL, kmAt } from '../../src/components/phoneMapData'
it('reads kilometres from the real road legs, rising along the route', () => {
  expect(kmAt(0)).toBe(0)
  expect(kmAt(1)).toBe(ROAD_TOTAL)
  STOPS.forEach((p, i) => expect(kmAt(p.s)).toBeCloseTo(ROAD_KM[i], 5))
  let last = -1
  for (let s = 0; s <= 1; s += 0.01) { expect(kmAt(s)).toBeGreaterThanOrEqual(last); last = kmAt(s) }
  expect(ROAD_TOTAL).toBeGreaterThan(2000)
})

import { AREAS, CITY_SHOWN } from '../../src/components/phoneCityData'
import { SHOWN } from '../../src/components/phoneMapData'
it('always names the ten service areas on the city map and every stop on the route', () => {
  expect(AREAS.map(([n]) => n).sort()).toEqual(['Adyar', 'Anna Nagar', 'Egmore', 'Guindy', 'Mylapore', 'Perambur', 'Porur', 'Tambaram', 'T. Nagar', 'Velachery'].sort())
  expect(AREAS.filter(([n]) => !CITY_SHOWN.has(n))).toEqual([])
  expect(PINS.filter((p) => !SHOWN.has(p.name))).toEqual([])
})
it('prints most city names, none over another', () => {
  expect(CITIES.filter((c) => SHOWN.has(c[0])).length).toBeGreaterThan(CITIES.length * 0.7)
})

import { TABLE } from '../../src/components/phoneMapData'
it('keeps the whole drawn route on land', () => {
  const wetAt = TABLE.xs.map((x, i) => [i, wet(x, TABLE.ys[i])] as const).filter(([, w]) => w).map(([i]) => i)
  expect(wetAt).toEqual([])
})
