import { AREAS } from './config'
import type { Service } from './domain'

export type KeptQuote = { from: string; to: string; weight: string; service: Service }
const KEY = 'kp-quote'

/** The choices behind a price on a public page, held in this tab until the booking form opens. */
export function keepQuote(q: KeptQuote) {
  try { sessionStorage.setItem(KEY, JSON.stringify(q)) } catch { /* private mode: the form starts empty */ }
}
/** Reading does not remove it: React may read twice before the form is on screen. */
export function keptQuote(): KeptQuote | null {
  try {
    const q = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as KeptQuote | null
    return q && AREAS[q.from] && AREAS[q.to] && ['standard', 'express', 'same_day'].includes(q.service) ? q : null
  } catch { return null }
}
export function dropQuote() {
  try { sessionStorage.removeItem(KEY) } catch { /* nothing was kept */ }
}
