import { describe, expect, it } from 'vitest'
import { DESCRIPTION_MAX, DESCRIPTION_MIN, describePage } from '../../src/lib/seo'
import { GUIDES } from '../../src/content/library'
import { OFFERINGS } from '../../src/content/services'

const ok = (s: string) => s.length >= DESCRIPTION_MIN && s.length <= DESCRIPTION_MAX
describe('describePage', () => {
  it('leaves a right-sized lead as it is', () => {
    const lead = 'Base fare for the speed, plus distance, plus 15 rupees for each kilogram after the first one.'
    expect(ok(lead)).toBe(true)
    expect(describePage(lead)).toBe(lead)
  })
  it('adds one plain sentence to a short lead, with a full stop before it', () => {
    const out = describePage('What we hold about you and who can see it')
    expect(out).toMatch(/^What we hold about you and who can see it\. Kadaisi Parcel delivers parcels/)
    expect(ok(out)).toBe(true)
  })
  it('cuts a long lead at a sentence end when one fits', () => {
    const lead = `${'Choose the vehicle and the speed that suit the parcel. '.repeat(2)}Every booking has a fixed fare, a tracking number anyone can follow, and a four digit code that proves the handover.`
    const out = describePage(lead)
    expect(ok(out)).toBe(true)
    expect(out.endsWith('.')).toBe(true)
    expect(lead.startsWith(out)).toBe(true)
  })
  it('cuts at a word with an ellipsis when no sentence end fits, never in the middle of a word', () => {
    const out = describePage('word '.repeat(60))
    expect(ok(out)).toBe(true)
    expect(out.endsWith('word…')).toBe(true)
  })
  it('collapses line breaks and repeated spaces', () => {
    expect(describePage('A  lead\nthat   spans lines and is long enough to be used as the description by itself, yes.')).not.toMatch(/\s\s|\n/)
  })
  it('gives every guide and service a description that fits', () => {
    for (const lead of [...GUIDES.map((g) => g.summary), ...OFFERINGS.map((o) => o.intro)]) expect(ok(describePage(lead)), lead).toBe(true)
  })
})
