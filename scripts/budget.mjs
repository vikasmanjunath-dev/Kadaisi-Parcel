// NFR: JavaScript needed for first load stays under 250 KB gzipped.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

import { readdirSync } from 'node:fs'

const JS_LIMIT = 250, CSS_LIMIT = 40
const html = readFileSync('dist/index.html', 'utf8')
const pick = (ext) => [...new Set([...html.matchAll(new RegExp(`(?:src|href)="\\/(assets\\/[^"]+\\.${ext})"`, 'g'))].map((m) => m[1]))]
const size = (f) => gzipSync(readFileSync(`dist/${f}`)).length / 1024
const js = pick('js'), css = pick('css')
const jsKb = js.reduce((sum, f) => sum + size(f), 0), cssKb = css.reduce((sum, f) => sum + size(f), 0)
for (const f of [...js, ...css].sort((a, b) => size(b) - size(a))) console.log(`  ${size(f).toFixed(1).padStart(7)} KB  ${f}`)
console.log(`initial JS ${jsKb.toFixed(1)} KB gzip (${js.length} files, limit ${JS_LIMIT})`)
console.log(`initial CSS ${cssKb.toFixed(1)} KB gzip (${css.length} files, limit ${CSS_LIMIT})`)
const first = new Set([...js, ...css])
const lazy = readdirSync('dist/assets').filter((f) => f.endsWith('.js') && !first.has(`assets/${f}`)).map((f) => [f, size(`assets/${f}`)]).sort((a, b) => b[1] - a[1])[0]
if (lazy) console.log(`largest lazy chunk ${lazy[1].toFixed(1)} KB gzip (${lazy[0]})`)
if (!js.length || jsKb > JS_LIMIT) { console.error('first-load JavaScript is over its limit'); process.exit(1) }
if (cssKb > CSS_LIMIT) { console.error('first-load CSS is over its limit'); process.exit(1) }
