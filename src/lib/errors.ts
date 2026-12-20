/** The browser's own words for a lost connection ("TypeError: Failed to fetch") mean nothing to a person. */
export const OFFLINE = /failed to fetch|networkerror|load failed|fetch failed/i
export const OFFLINE_MESSAGE = 'No connection. Check your internet and try again.'

/** What to show a person when a request fails. */
export function friendly(e: unknown) {
  const message = (e as Error)?.message || 'Something went wrong. Try again.'
  return OFFLINE.test(message) ? OFFLINE_MESSAGE : message
}
