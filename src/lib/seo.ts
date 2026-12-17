import { APP_NAME } from './config'

export const DESCRIPTION_MIN = 70
export const DESCRIPTION_MAX = 160

/** A page lead as the description search engines show: whole sentences, 70 to 160 characters. */
export function describePage(lead: string): string {
  let text = lead.replace(/\s+/g, ' ').trim()
  if (text.length < DESCRIPTION_MIN) text = `${text.replace(/[.!?]?$/, '.')} ${APP_NAME} delivers parcels the same day across Chennai.`
  if (text.length <= DESCRIPTION_MAX) return text
  const room = text.slice(0, DESCRIPTION_MAX - 1)
  const sentence = Math.max(room.lastIndexOf('. '), room.lastIndexOf('! '), room.lastIndexOf('? '))
  if (sentence >= DESCRIPTION_MIN - 1) return room.slice(0, sentence + 1)
  return `${room.slice(0, room.lastIndexOf(' ')).replace(/[,;:\s]+$/, '')}…`
}
