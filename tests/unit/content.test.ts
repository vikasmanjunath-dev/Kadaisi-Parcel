import { describe, expect, it } from 'vitest'
import { FAQ_MORE, FAQ_RIDE, FAQ_SEND, FOOTER, NAV } from '../../src/content/site'
import { GUIDES } from '../../src/content/library'
import { GROUPS, OFFERINGS, slugify } from '../../src/content/services'
import { AREAS } from '../../src/lib/config'
import { SERVICES } from '../../src/lib/domain'

const unique = (list: string[]) => new Set(list).size === list.length
describe('site content', () => {
  it('has no repeated question, since a question is the list key and the search target', () => expect(unique([...FAQ_SEND, ...FAQ_MORE, ...FAQ_RIDE].map((f) => f.q))).toBe(true))
  it('has one page per service, guide and area', () => {
    expect(unique(OFFERINGS.map((o) => o.slug))).toBe(true)
    expect(unique(GUIDES.map((g) => g.slug))).toBe(true)
    expect(unique(Object.keys(AREAS).map(slugify))).toBe(true)
  })
  it('puts every service in a known group and lists what it includes', () => {
    for (const o of OFFERINGS) { expect(GROUPS).toContain(o.group); expect(o.features.length).toBeGreaterThanOrEqual(1) }
  })
  it('links only to paths inside the site', () => {
    for (const [to] of [...NAV.map((n) => [n.to]), ...FOOTER.flatMap((c) => c.links)]) expect(to).toMatch(/^\//)
  })
  it('keeps the three speeds in order of price and of time', () => {
    const { standard, express, same_day } = SERVICES
    expect(standard.base).toBeLessThan(express.base); expect(express.base).toBeLessThan(same_day.base)
    expect(standard.perKm).toBeLessThan(express.perKm); expect(express.perKm).toBeLessThan(same_day.perKm)
  })
})
