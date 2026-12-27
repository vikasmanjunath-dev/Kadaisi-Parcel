import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { GST_NOTE } from '../../src/lib/domain'

// The owner confirmed on 2026-12-27 that fares include GST: every place that quotes or explains one says so.
const read = (p: string) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8')

describe('GST is stated beside fares', () => {
  it('uses one wording', () => expect(GST_NOTE).toBe('Fares include GST.'))
  it.each([
    ['pages/site/Pages.tsx', /\$\{GST_NOTE\}/], ['pages/Book.tsx', /\{GST_NOTE\}/], ['components/site-blocks.tsx', /\{GST_NOTE\}/],
    ['components/site-blocks.tsx', /· GST included`/], ['components/interactive.tsx', /GST included/], ['pages/site/Extra.tsx', /nearest rupee, GST included/],
    ['pages/site/More.tsx', /GST included/], ['content/site.ts', /Fares include GST\./], ['content/site.ts', /includes GST and is paid in person/],
  ])('%s', (file, said) => expect(read(file)).toMatch(said))
})
