import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

const run = (url: string) => spawnSync('sh', ['scripts/keep-riders-live.sh'], { env: { ...process.env, DATABASE_URL: url }, encoding: 'utf8', timeout: 5000 })

describe('keep-riders-live.sh', () => {
  it.each(['postgresql://postgres:x@db.abcdefgh.supabase.co:5432/postgres', 'postgresql://u:p@10.0.0.5:5432/x', 'postgresql://u:p@localhost.evil.example:5432/x'])('refuses a database that is not on this Mac: %s', (url) => {
    const r = run(url)
    expect(r.status).toBe(1)
    expect(r.stderr).toMatch(/Refusing to run/)
  })
})
