import { db } from './api'

/** Signs out everywhere; with no connection, at least this device is signed out. */
export async function signOut() {
  const r = await db.auth.signOut()
  if (r?.error) await db.auth.signOut({ scope: 'local' })
}
