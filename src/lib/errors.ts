/** The browser's own words for a lost connection ("TypeError: Failed to fetch") mean nothing to a person. */
export const OFFLINE = /failed to fetch|networkerror|load failed|fetch failed/i
export const OFFLINE_MESSAGE = 'No connection. Check your internet and try again.'
export const SILENT_MESSAGE = 'We could not reach the server. Try again.'

/** Words from the database or the API layer, never written for a visitor. First match wins. */
const INTERNAL: [RegExp, string][] = [
  [/duplicate key value/i, 'That has already been done. Refresh and check.'],
  [/jwt (expired|is expired)|invalid jwt/i, 'Your session has ended. Log in again.'],
  [/permission denied|row-level security/i, 'That is not allowed for this account.'],
  [/violates .*constraint|invalid input (syntax|value)|does not exist|schema cache|database error|value too long|statement timeout/i, 'Something went wrong. Check what you entered and try again.'],
]

/** What to show a person when a request fails. */
export function friendly(e: unknown) {
  const message = (e as Error)?.message || 'Something went wrong. Try again.'
  if (OFFLINE.test(message)) return OFFLINE_MESSAGE
  if (/signal timed out|operation timed out|aborted due to timeout|TimeoutError/i.test(message)) return SILENT_MESSAGE
  return INTERNAL.find(([words]) => words.test(message))?.[1] ?? message
}
