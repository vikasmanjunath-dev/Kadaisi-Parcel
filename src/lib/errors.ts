/** What to show a person when a request fails: the browser's own words for "no network" mean nothing to them. */
export function friendly(e: unknown) {
  const message = (e as Error)?.message || 'Something went wrong. Try again.'
  return /failed to fetch|networkerror|load failed|fetch failed/i.test(message) ? 'Can\u2019t reach the server. Check your connection and try again.' : message
}
