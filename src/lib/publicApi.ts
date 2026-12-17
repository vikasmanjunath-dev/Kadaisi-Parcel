import type { Tracking } from './api'

// The public tracking lookup needs no sign-in, so it is one plain request. The full database client (60 KB of script)
// is not downloaded for it: on a slow phone that download was the last thing the tracking page waited for.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export async function trackParcel(code: string): Promise<Tracking | null> {
  if (!url || !key) throw new Error('The server is not set up.')
  const res = await fetch(`${url}/rest/v1/rpc/track`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
  if (!res.ok) throw new Error(`Tracking failed (${res.status})`)
  return (await res.json()) as Tracking | null
}
