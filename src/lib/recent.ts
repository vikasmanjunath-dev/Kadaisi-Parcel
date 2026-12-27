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
const STATUS = 'kp-recent-status'
function seen(): Record<string, string> {
  try {
    const o: unknown = JSON.parse(localStorage.getItem(STATUS) ?? '{}')
    return o && typeof o === 'object' ? (o as Record<string, string>) : {}
  } catch { return {} }
}
/** The status this number had when it was last looked up here. */
export const recentStatus = (awb: string): string | undefined => seen()[awb]

export function rememberAwb(awb: string, status?: string) {
  if (!validAwb(awb)) return
  const code = normalizeAwb(awb)
  const list = [code, ...recentAwbs().filter((x) => x !== code)].slice(0, RECENT_MAX), old = seen()
  if (status) old[code] = status
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
    localStorage.setItem(STATUS, JSON.stringify(Object.fromEntries(list.filter((x) => old[x]).map((x) => [x, old[x]]))))
  } catch { /* no storage: no list */ }
}
export function forgetAwbs() {
  try { localStorage.removeItem(KEY); localStorage.removeItem(STATUS) } catch { /* nothing kept */ }
}
