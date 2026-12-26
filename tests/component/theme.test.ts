// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { THEME_KEY, followOtherTabs, applyTheme, getTheme, setTheme } from '../../src/lib/theme'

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

describe('a choice made in another tab', () => {
  it('is applied, other keys are ignored, and listening can stop', () => {
    window.matchMedia = ((q: string) => ({ matches: false, media: q })) as never
    const stop = followOtherTabs()
    const changed = (key: string) => dispatchEvent(new StorageEvent('storage', { key }))
    localStorage.setItem(THEME_KEY, 'dark')
    changed('something-else')
    expect(document.documentElement.dataset.theme).not.toBe('dark')
    changed(THEME_KEY)
    expect(document.documentElement.dataset.theme).toBe('dark')
    stop()
    localStorage.setItem(THEME_KEY, 'light'); changed(THEME_KEY)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})

describe('storage that throws', () => {
  it('falls back to the system theme and still applies a choice', () => {
    window.matchMedia = ((q: string) => ({ matches: false, media: q })) as never
    const get = Storage.prototype.getItem, put = Storage.prototype.setItem
    Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error('denied') }
    try {
      expect(getTheme()).toBe('system')
      setTheme('dark')
      expect(document.documentElement.dataset.theme).toBe('dark')
    } finally { Storage.prototype.getItem = get; Storage.prototype.setItem = put }
  })
})
