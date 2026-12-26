import type { Tracking } from './api'

// The public tracking lookup needs no sign-in, so it is one plain request. The full database client (60 KB of script)
// is not downloaded for it: on a slow phone that download was the last thing the tracking page waited for.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

async function request(code: string): Promise<Tracking | null> {
  if (!url || !key) throw new Error('The server is not set up.')
  const res = await fetch(`${url}/rest/v1/rpc/track`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
    signal: AbortSignal.timeout?.(15_000), // a lookup that never answers would leave the page spinning
  })
  if (!res.ok) throw new Error(`Tracking failed (${res.status})`)
  return (await res.json()) as Tracking | null
}

// A tracking link is opened for one reason: the lookup. It starts from the first script, while the page's own script is
// still arriving, and the page picks the answer up. Used once, and only while fresh; every later look is a new request.
let early: { code: string; at: number; answer: Promise<Tracking | null> } | null = null
export function startTracking(code: string) {
  early = { code, at: Date.now(), answer: request(code) }
  early.answer.catch(() => undefined) // a failure is shown by the page that takes the answer; nobody else must hear of it
}
export function trackParcel(code: string): Promise<Tracking | null> {
  const e = early; early = null
  return e && e.code === code && Date.now() - e.at < 8000 ? e.answer : request(code)
}
