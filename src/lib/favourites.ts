const KEY = 'kp-favourites'

/** Riders starred on this device (ids only). */
export function favouriteIds(): ReadonlySet<string> {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [])
  } catch { return new Set() }
}
export function forgetFavourites() {
  try { localStorage.removeItem(KEY) } catch { /* nothing kept */ }
}
/** Stars or unstars, and returns the new set. */
export function toggleFavourite(id: string): ReadonlySet<string> {
  const next = new Set(favouriteIds())
  if (!next.delete(id)) next.add(id)
  try { localStorage.setItem(KEY, JSON.stringify([...next])) } catch { /* kept for this visit only */ }
  return next
}
