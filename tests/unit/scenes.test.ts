import { describe, expect, it } from 'vitest'
import { SCENE_SERVICE } from '../../src/content/scenes'
import { offering } from '../../src/content/services'
import { SHOTS } from '../../src/world/flight'

describe('what each scene of the film offers', () => {
  it('every scene names a service and links to its page', () => {
    for (const { name } of SHOTS) {
      const s = SCENE_SERVICE[name]
      expect(s, name).toBeDefined()
      expect(s.to.startsWith('/')).toBe(true)
      expect(s.line.length).toBeGreaterThan(20)
    }
  })
  it('a planned service is never shown as live', () => {
    for (const s of Object.values(SCENE_SERVICE)) {
      const slug = s.to.match(/^\/services\/(.+)$/)?.[1]
      if (slug) expect(s.live).toBe(offering(slug)!.status === 'live')
    }
  })
})
