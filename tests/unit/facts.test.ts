import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AREAS, VEHICLES } from '../../src/lib/config'
import { SERVICES } from '../../src/lib/domain'

const read = (f: string) => readFileSync(f, 'utf8')
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

describe('counts written as words', () => {
  it('"the ten areas" in the layout is the number of areas', () => {
    const said = /The (\w+) areas you can send between/.exec(read('src/components/SiteLayout.tsx'))?.[1]
    expect(WORDS.indexOf(said ?? '')).toBe(Object.keys(AREAS).length)
  })
  it('the fastest target on the services page is Rush’s own target', () => {
    expect(SERVICES.same_day.eta).toBe('Within 2 hours')
    expect(read('src/pages/site/More.tsx')).toMatch(/\['2 h', 'Fastest target, with Rush'\]/)
  })
})

describe('counts in page headers come from the data, not from typing', () => {
  it.each([
    ['src/pages/site/Extra.tsx', 'Steps from booking to delivery'],
    ['src/pages/site/Pages.tsx', 'Vehicle types: bike, auto, van, mini truck'],
    ['src/pages/site/More.tsx', 'Vehicle types accepted'],
    ['src/pages/site/More.tsx', 'Delivery speeds'],
  ])('%s: "%s"', (file, label) => {
    const m = new RegExp(`\\[([^\\[\\]]+(?:\\([^)]*\\))?[^\\[\\]]*), '${label}'\\]`).exec(read(file))
    expect(m, 'the fact was not found').toBeTruthy()
    expect(m![1]).toMatch(/\.length/)
  })
  it('the lists those counts come from have the sizes the headers currently show', () => {
    expect(VEHICLES).toHaveLength(4)
    expect(Object.keys(SERVICES)).toHaveLength(3)
  })
})
