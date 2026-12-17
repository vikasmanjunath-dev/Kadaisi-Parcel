import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] }
const lines = readFileSync('public/_headers', 'utf8').split('\n')

// public/_headers: a path line, then indented "Name: value" lines
const file: Record<string, Record<string, string>> = {}
let at = ''
for (const line of lines) {
  if (!line.trim()) continue
  if (!line.startsWith(' ')) { at = line.trim(); file[at] = {}; continue }
  const i = line.indexOf(':')
  file[at][line.slice(0, i).trim()] = line.slice(i + 1).trim()
}
const rule = (source: string) => Object.fromEntries((vercel.headers.find((h) => h.source === source)?.headers ?? []).map((h) => [h.key, h.value]))
const SECURITY = ['Content-Security-Policy', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy', 'Strict-Transport-Security', 'Cross-Origin-Opener-Policy']

describe('security headers', () => {
  it.each(SECURITY)('%s is the same in vercel.json and public/_headers', (name) => {
    expect(rule('/(.*)')[name]).toBeTruthy()
    expect(file['/*'][name]).toBe(rule('/(.*)')[name])
  })
  it('keeps the content policy strict', () => {
    const csp = Object.fromEntries(rule('/(.*)')['Content-Security-Policy'].split(';').map((d) => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v]))
    expect(csp['default-src']).toEqual(["'self'"])
    expect(csp['script-src']).toEqual(["'self'"])
    expect(csp['object-src']).toEqual(["'none'"])
    expect(csp['frame-ancestors']).toEqual(["'none'"])
    expect(csp['base-uri']).toEqual(["'self'"])
    expect(JSON.stringify(csp)).not.toMatch(/unsafe-eval/)
    expect(csp['connect-src'].every((s) => /^('self'|blob:|https:\/\/\*\.supabase\.co|wss:\/\/\*\.supabase\.co)$/.test(s))).toBe(true)
  })
})

describe('cache rules', () => {
  const immutable = 'public, max-age=31536000, immutable'
  const fresh = 'public, max-age=0, must-revalidate'
  it('hashed files are cached for a year in both files', () => {
    expect(rule('/assets/(.*)')['Cache-Control']).toBe(immutable)
    expect(file['/assets/*']['Cache-Control']).toBe(immutable)
  })
  it.each(['/sw.js', '/registerSW.js', '/manifest.webmanifest', '/index.html'])('%s is always revalidated in both files', (path) => {
    expect(rule('/(sw.js|registerSW.js|manifest.webmanifest|index.html)')['Cache-Control']).toBe(fresh)
    expect(file[path]['Cache-Control']).toBe(fresh)
  })
})
