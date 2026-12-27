import type { Again } from '../components/shipment-actions'

// A half-filled booking, held in memory only: it survives a look at another tab of the app, and no address or
// phone number is written to the device. It belongs to the person who typed it.
let draft: { user: string; form: Again } | null = null
export const keepDraft = (user: string, form: Again | null) => { draft = form && { user, form } }
export const keptDraft = (user: string) => (draft?.user === user ? draft.form : null)
