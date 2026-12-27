import { normalizeAwb, validAwb } from './domain'

const KEY = 'kp-recent'
export const RECENT_MAX = 5

/** Tracking numbers looked up on this device, newest first. */
export function recentAwbs(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string' && validAwb(x)).slice(0, RECENT_MAX) : []
  } catch { return [] }
}
export function rememberAwb(awb: string) {
  if (!validAwb(awb)) return
  const code = normalizeAwb(awb)
  try { localStorage.setItem(KEY, JSON.stringify([code, ...recentAwbs().filter((x) => x !== code)].slice(0, RECENT_MAX))) } catch { /* no storage: no list */ }
}
export function forgetAwbs() {
  try { localStorage.removeItem(KEY) } catch { /* nothing kept */ }
}
