export type Theme = 'system' | 'light' | 'dark'
export const THEME_KEY = 'kp-theme'
const KEY = THEME_KEY
export function getTheme(): Theme {
  try { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : 'system' } catch { return 'system' }
}
export function applyTheme(t: Theme = getTheme()) {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#F2F2F7')
}
/** The choice is shared by every open tab. */
export function followOtherTabs() {
  const changed = (e: StorageEvent) => { if (e.key === THEME_KEY) applyTheme() }
  addEventListener('storage', changed)
  return () => removeEventListener('storage', changed)
}
export function setTheme(t: Theme) {
  try { localStorage.setItem(KEY, t) } catch { /* private mode */ }
  applyTheme(t)
}
