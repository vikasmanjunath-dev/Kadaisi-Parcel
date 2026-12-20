// R-018: the first few errors a visitor's browser hits are sent to our own database (no id, no query string).
// A plain request, so no page has to load the database client for it; silent when there is nowhere to send.
import { OFFLINE_MESSAGE } from './errors'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const seen = new Set<string>()
// a visitor's browser add-ons break things too; those are not faults of this site
const ADDON = /(chrome|moz|safari|safari-web)-extension:/
// where it was thrown: an add-on further down the stack can still be reporting a fault of ours
const thrownAt = (e: Error) => e.stack?.split('\n').find((line) => line.includes('://')) ?? ''

export function report(error: unknown, source = '') {
  if (ADDON.test(source) || (error instanceof Error && ADDON.test(thrownAt(error)))) return
  const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  // aborted loads when a page is left are noise, not faults
  if (!url || !key || seen.size >= 3 || seen.has(message) || /ResizeObserver|access control checks|AbortError|Load failed|Failed to fetch/i.test(message) || message.includes(OFFLINE_MESSAGE)) return
  seen.add(message)
  void fetch(`${url}/rest/v1/rpc/log_client_error`, {
    method: 'POST', keepalive: true,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, path: location.pathname, version: __VERSION__ }),
  }).catch(() => undefined)
}

export function watchErrors() {
  addEventListener('error', (e) => { if (e.error) report(e.error, e.filename) })
  addEventListener('unhandledrejection', (e) => report(e.reason))
}
