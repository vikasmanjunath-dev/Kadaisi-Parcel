// NFR: JavaScript needed for first load stays under 250 KB gzipped.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const html = readFileSync('dist/index.html', 'utf8')
const files = [...new Set([...html.matchAll(/(?:src|href)="\/(assets\/[^"]+\.js)"/g)].map((m) => m[1]))]
const kb = files.reduce((sum, f) => sum + gzipSync(readFileSync(`dist/${f}`)).length, 0) / 1024
console.log(`initial JS ${kb.toFixed(1)} KB gzip (${files.length} files, limit 250)`)
if (!files.length || kb > 250) process.exit(1)
