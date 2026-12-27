import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('index.html', () => {
  const html = readFileSync('index.html', 'utf8')
  it('declares the language, the viewport and both colour schemes', () => {
    expect(html).toContain('<html lang="en">')
    expect(html).toContain('width=device-width')
    expect(html).toContain('<meta name="color-scheme" content="light dark" />')
  })
})
describe('app shortcuts', () => {
  const config = readFileSync('vite.config.ts', 'utf8'), routes = readFileSync('src/main.tsx', 'utf8')
  const shortcuts = [...config.matchAll(/\{ name: '[^']+', url: '(\/[^']*)', icons: \[\{ src: '([^']+)'/g)]
  it('points somewhere that exists', () => {
    expect(shortcuts.length).toBeGreaterThanOrEqual(3)
    for (const [, url, icon] of shortcuts) {
      const first = url.split('/')[1]
      expect(routes).toMatch(new RegExp(`['"]/?${first}(/\\*)?['"]`))
      expect(existsSync(`public${icon}`)).toBe(true)
    }
  })
})
describe('README test table', () => {
  it('names folders that are there', () => {
    const folders = [...readFileSync('README.md', 'utf8').matchAll(/^\| `(tests\/[a-z0-9]+)` \|/gm)].map((m) => m[1])
    expect(folders.length).toBeGreaterThanOrEqual(4)
    for (const f of folders) expect(existsSync(f)).toBe(true)
  })
})
