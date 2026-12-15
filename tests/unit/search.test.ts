import { describe, expect, it } from 'vitest'
import { searchEntries } from '../../src/components/SearchPalette'

describe('site search', () => {
  it('offers the main pages before anything is typed', () => {
    expect(searchEntries('').map((e) => e.to)).toContain('/pricing')
  })
  it('finds a page by its name or by what people call it', () => {
    expect(searchEntries('price')[0].to).toBe('/pricing')
    expect(searchEntries('refund')[0].to).toBe('/support')
    expect(searchEntries('adyar').some((e) => e.to === '/areas/adyar')).toBe(true)
  })
  it('needs every word to match, and returns nothing for nonsense', () => {
    expect(searchEntries('track xyzzy')).toEqual([])
  })
  it('ignores punctuation in what is typed and in page names', () => {
    expect(searchEntries('t nagar').map((e) => e.to)).toContain('/areas/t-nagar')
    expect(searchEntries('refund?')[0].to).toBe('/support')
  })
  it("only links real paths", () => {
    const links = ["", "a", "e", "o"].flatMap((q) => searchEntries(q)).map((e) => e.to)
    expect(links.every((to) => to.startsWith("/"))).toBe(true)
  })
})
