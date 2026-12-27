import { AREAS, VEHICLES } from '../../src/lib/config'
import { CANNOT_SEND, CAN_SEND, FOOTER, PRIVACY, TERMS, VEHICLE_GUIDE, WHAT_YOU_SEE } from '../../src/content/site'
import { CANCELLATION, COOKIES, GUIDES, STANDARDS } from '../../src/content/library'
import { offering, slugify } from '../../src/content/services'
import { FLOW } from '../../src/lib/domain'
import { describe, expect, it } from 'vitest'

describe('vehicles', () => {
  it('are described one for one, in the same order', () => {
    expect(VEHICLE_GUIDE.map((v) => v.type)).toEqual([...VEHICLES])
  })
})
describe('status explanations', () => {
  it('cover every step of a delivery', () => {
    for (const s of FLOW) expect((WHAT_YOU_SEE as Record<string, string>)[s]).toBeTruthy()
  })
})
describe('what can be sent', () => {
  it('keeps the two lists apart', () => {
    const banned = new Set(CANNOT_SEND.map((x) => JSON.stringify(x).toLowerCase()))
    expect(CAN_SEND.filter((x) => banned.has(JSON.stringify(x).toLowerCase()))).toEqual([])
  })
})
describe('guides', () => {
  it('have unique slugs and filled sections', () => {
    expect(new Set(GUIDES.map((g) => g.slug)).size).toBe(GUIDES.length)
    for (const g of GUIDES) {
      expect(g.slug).toBe(slugify(g.slug))
      expect(g.sections.length).toBeGreaterThan(0)
      for (const s of g.sections) expect(Math.min(s.heading.trim().length, s.body.trim().length)).toBeGreaterThan(0)
    }
  })
})
describe('policy pages', () => {
  it.each([['privacy', PRIVACY], ['terms', TERMS], ['cancellation', CANCELLATION], ['cookies', COOKIES], ['standards', STANDARDS]])('%s is filled in', (_name, doc) => {
    const sections = Array.isArray(doc) ? doc : (doc as { sections: unknown[] }).sections
    expect(sections.length).toBeGreaterThan(0)
    for (const s of sections as { heading: string; body: string }[]) expect(Math.min(s.heading.length, s.body.length)).toBeGreaterThan(0)
  })
})
describe('area addresses', () => {
  it('are unique and contain only letters, digits and dashes', () => {
    const slugs = Object.keys(AREAS).map(slugify)
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })
})
describe('slugify', () => {
  it.each([['T. Nagar', 't-nagar'], ['Business & supply chain', 'business-supply-chain'], ['  Anna Nagar  ', 'anna-nagar']])('%s', (name, slug) => expect(slugify(name)).toBe(slug))
  it('finds no service for an unknown address', () => expect(offering('teleport')).toBeUndefined())
})
describe('footer', () => {
  it('has only columns with links', () => {
    expect(FOOTER.length).toBeGreaterThan(0)
    for (const column of FOOTER) expect(column.links.length).toBeGreaterThan(0)
  })
})
