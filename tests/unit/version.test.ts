import { execSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'

describe('the deployed copy', () => {
  // Releases are uploaded from `git archive`, which stamps the commit into public/version.txt.
  it('names its commit in /version.txt', () => {
    const head = execSync('git rev-parse HEAD').toString().trim()
    const shipped = execSync('git archive HEAD public/version.txt | tar -xO').toString().trim()
    expect(shipped).toBe(head)
  })
})
