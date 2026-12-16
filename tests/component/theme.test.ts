// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { applyTheme, getTheme, setTheme } from '../../src/lib/theme'

beforeAll(() => { window.matchMedia = (q: string) => ({ matches: q.includes('dark'), media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList })
afterEach(() => { localStorage.clear(); delete document.documentElement.dataset.theme })

describe('theme', () => {
  it('follows the system until a choice is made', () => {
    expect(getTheme()).toBe('system')
    applyTheme()
    expect(document.documentElement.dataset.theme).toBe('dark') // the stub reports a dark system
  })
  it('remembers light and dark, and ignores anything else saved', () => {
    setTheme('light'); expect(getTheme()).toBe('light'); expect(document.documentElement.dataset.theme).toBe('light')
    localStorage.setItem('kp-theme', 'purple'); expect(getTheme()).toBe('system')
  })
})
