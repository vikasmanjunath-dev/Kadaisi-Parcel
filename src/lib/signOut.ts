import { db } from './api'
import { forgetFavourites } from './favourites'
import { forgetAwbs } from './recent'

/** Signs out everywhere; with no connection, at least this device is signed out. */
export async function signOut() {
  const r = await db.auth.signOut()
  if (r?.error) await db.auth.signOut({ scope: 'local' })
  forgetAwbs()
  forgetFavourites()
}
