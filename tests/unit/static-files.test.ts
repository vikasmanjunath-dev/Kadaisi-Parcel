import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('index.html', () => {
  const html = readFileSync('index.html', 'utf8')
  it('declares the language, the viewport and both colour schemes', () => {
    expect(html).toContain('<html lang="en">')
    expect(html).toContain('width=device-width')
    expect(html).toContain('<meta name="color-scheme" content="light dark" />')
  })
})
