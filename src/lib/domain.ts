// Pure rules. The database enforces the same ones; these drive the UI.
import { APP_NAME, BOUNDS } from './config'

export type RequestStatus = 'none' | 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed'
export type RequestAction = 'send' | 'accept' | 'decline' | 'cancel' | 'release' | 'complete'
export type Actor = 'customer' | 'rider'

const TRANSITIONS: Record<RequestStatus, Partial<Record<RequestAction, { to: RequestStatus; by: Actor[] }>>> = {
  none: { send: { to: 'pending', by: ['customer'] } },
  pending: { accept: { to: 'accepted', by: ['rider'] }, decline: { to: 'declined', by: ['rider'] }, cancel: { to: 'cancelled', by: ['customer'] } },
  accepted: { release: { to: 'cancelled', by: ['customer', 'rider'] }, complete: { to: 'completed', by: ['rider'] } },
  completed: { send: { to: 'pending', by: ['customer'] } },
  declined: { send: { to: 'pending', by: ['customer'] } },
  cancelled: { send: { to: 'pending', by: ['customer'] } },
}
export function transition(from: RequestStatus, action: RequestAction, by: Actor): RequestStatus | null {
  const t = TRANSITIONS[from][action]
  return t && t.by.includes(by) ? t.to : null
}

export const COOLDOWN_MS = 24 * 3600_000
export const RATE_LIMIT = 20
export const cooldownLeft = (declinedAt: number | null, now: number) => (declinedAt == null ? 0 : Math.max(0, declinedAt + COOLDOWN_MS - now))
export const rateLimited = (sentAt: number[], now: number) => sentAt.filter((t) => now - t < 3600_000).length >= RATE_LIMIT

export type ShipmentStatus = 'booked' | 'accepted' | 'picked_up' | 'in_transit' | 'delivered' | 'cancelled'
export const STATUS_LABEL: Record<ShipmentStatus, string> = {
  booked: 'Booked', accepted: 'Rider assigned', picked_up: 'Picked up', in_transit: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled',
}
export const NEXT_STATUS: Partial<Record<ShipmentStatus, ShipmentStatus>> = { accepted: 'picked_up', picked_up: 'in_transit', in_transit: 'delivered' }
export const FLOW: ShipmentStatus[] = ['booked', 'accepted', 'picked_up', 'in_transit', 'delivered']

export const ACTIVE_MS = 3 * 60_000
export const HEARTBEAT_MS = 30_000
export const isActive = (heartbeat: string | number, now = Date.now()) => now - new Date(heartbeat).getTime() < ACTIVE_MS
export const roundCoord = (n: number) => Math.round(n * 1e4) / 1e4
export const inArea = (lat: number, lng: number, b = BOUNDS) => lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng

/** A mobile number as people type it (spaces, dashes, +91 or a leading 0) as the ten digits the database keeps. */
export const normalizePhone = (s: string) => s.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=[0-9]{10}$)/, '')
export const validPhone = (s: string) => /^[6-9][0-9]{9}$/.test(s)
export const normalizeReg = (s: string) => s.replace(/[\s-]/g, '').toUpperCase()
export const validVehicleReg = (s: string) => /^[A-Z]{2}[0-9]{2}[A-Z]{1,3}[0-9]{4}$/.test(normalizeReg(s))
export const normalizeAwb = (s: string) => s.replace(/[\s-]/g, '').toUpperCase()
export const validAwb = (s: string) => /^KP[0-9]{10}$/.test(normalizeAwb(s))
/** The tracking number inside a pasted link or message; the input itself when there is not exactly one. */
export function awbFromText(s: string): string {
  const found = new Set((s.match(/(?<![A-Za-z0-9])kp[\s-]*(?:\d[\s-]*){9}\d(?![\s-]*\d)/gi) ?? []).map(normalizeAwb))
  return found.size === 1 ? [...found][0] : s
}
export const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
export const validPassword = (s: string) => s.length >= 8

export type Service = 'standard' | 'express' | 'same_day'
export const SERVICES: Record<Service, { label: string; base: number; perKm: number; eta: string }> = {
  standard: { label: 'Standard', base: 4900, perKm: 900, eta: 'Next day' },
  express: { label: 'Express', base: 9900, perKm: 1100, eta: 'Within 6 hours' },
  same_day: { label: 'Rush', base: 14900, perKm: 1400, eta: 'Within 2 hours' },
}
type Point = { lat: number; lng: number }
export function distanceKm(a: Point, b: Point) {
  const r = (d: number) => (d * Math.PI) / 180
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}
/** The charge for each whole kilogram after the first; the booking function in the database uses the same number. */
export const EXTRA_KG_PAISE = 1500
/** Said wherever a fare is quoted or explained (owner, 2026-12-27): the fare already includes the tax. */
export const GST_NOTE = 'Fares include GST.'
/** The fare for a road distance: base for the speed, plus per km, plus ₹15 for each kg after the first, to the nearest rupee. */
export function farePaise(roadKm: number, weight: number, service: Service) {
  const s = SERVICES[service]
  const raw = s.base + roadKm * s.perKm + Math.max(Math.ceil(weight) - 1, 0) * EXTRA_KG_PAISE
  return Math.round(raw / 100) * 100
}
/** Between two areas the road distance is estimated as 1.3 times the straight line. */
export const quotePaise = (from: Point, to: Point, weight: number, service: Service) => farePaise(distanceKm(from, to) * 1.3, weight, service)
/** Chennai wall-clock time of a moment, for "as of" stamps. */
export const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })
/** The day a parcel was booked, as a list shows it: "25 Dec". */
export const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' })
/** How long a delivered parcel took from booking to handover, in words; null while there is nothing to say. */
export function tookText(events: { status: string; at: string }[]): string | null {
  const at = (s: string) => Date.parse([...events].reverse().find((e) => e.status === s)?.at ?? '')
  const min = Math.round((at('delivered') - at('booked')) / 60_000)
  if (!(min >= 0)) return null
  if (min < 60) return `${Math.max(min, 1)} min`
  if (min < 48 * 60) return `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`
  return `${Math.round(min / 1440)} days`
}
export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN')}`

export type Rider = { id: string; full_name: string; area: string; vehicle_type: string | null; tags: string[]; bio: string; photo: string | null; lat?: number; lng?: number; heartbeat_at?: string }
export type RiderFilter = { q?: string; vehicle?: string; area?: string; tag?: string }
/** True when every word typed is somewhere in the text, in any order. */
export const matchesWords = (text: string, q: string) => { const t = text.toLowerCase(); return q.toLowerCase().split(/\s+/).every((w) => t.includes(w)) }
export function filterRiders<T extends Rider>(list: T[], f: RiderFilter): T[] {
  const q = f.q?.trim()
  return list.filter((r) =>
    (!q || matchesWords([r.full_name, r.area, r.vehicle_type ?? '', ...r.tags].join(' '), q)) &&
    (!f.vehicle || r.vehicle_type === f.vehicle) && (!f.area || r.area === f.area) && (!f.tag || r.tags.includes(f.tag)))
}

export type Cluster<T> = { lat: number; lng: number; items: T[] }
export const CLUSTER_BELOW_ZOOM = 13
export function cluster<T extends { lat: number; lng: number }>(items: T[], zoom: number): Cluster<T>[] {
  if (zoom >= CLUSTER_BELOW_ZOOM) return items.map((i) => ({ lat: i.lat, lng: i.lng, items: [i] }))
  const cell = 80 * (360 / (256 * 2 ** zoom)) // about 80 px
  const map = new Map<string, T[]>()
  for (const i of items) { const k = `${Math.floor(i.lat / cell)}:${Math.floor(i.lng / cell)}`; map.set(k, [...(map.get(k) ?? []), i]) }
  return [...map.values()].map((g) => ({ lat: g.reduce((a, i) => a + i.lat, 0) / g.length, lng: g.reduce((a, i) => a + i.lng, 0) / g.length, items: g }))
}

export const DETENTS = [0.3, 0.6, 0.92]
/** height and velocity are fractions of the viewport; positive velocity grows the sheet. null closes it. */
export function snapDetent(height: number, velocity: number): number | null {
  const projected = height + velocity * 0.2
  if (projected < 0.2) return null
  return DETENTS.reduce((best, d) => (Math.abs(d - projected) < Math.abs(best - projected) ? d : best))
}
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]?.toUpperCase()).join('')

export type Totals = { count: number; paise: number }
/** What a rider delivered today (Chennai date) and in the last seven days: counts and fares of those parcels. */
export function riderTotals(delivered: { shipment_id: string; at: string }[], fares: ReadonlyMap<string, number>, now = new Date()) {
  const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const today: Totals = { count: 0, paise: 0 }, week: Totals = { count: 0, paise: 0 }
  for (const e of delivered) {
    const paise = fares.get(e.shipment_id), at = new Date(e.at)
    if (paise === undefined || now.getTime() - at.getTime() >= 7 * 864e5) continue // not this rider's job, or older
    week.count++; week.paise += paise
    if (day(at) === day(now)) { today.count++; today.paise += paise }
  }
  return { today, week }
}

/** What the sender texts the receiver: kept to one message (160 plain characters), so it costs one. */
export const codeMessage = (awb: string, otp: string, origin: string) =>
  `${APP_NAME} ${awb} is for you. Code ${otp}: tell the rider only once you have the parcel. ${origin}/track/${awb}`

/** The sender's own parcels as a spreadsheet file. A value that a spreadsheet would run as a formula is written as text. */
export function parcelsCsv(rows: { awb: string; created_at: string; pickup_area: string; drop_area: string; service: Service; weight_kg: number; price_paise: number; status: ShipmentStatus }[]) {
  const cell = (v: string | number) => `"${String(v).replace(/^(?=[=+\-@\t\r])/, "'").replace(/"/g, '""')}"`
  // year first: it sorts, and no spreadsheet swaps the day and the month
  const when = (iso: string) => new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' })
  const head = ['Tracking number', 'Booked (Chennai time)', 'From', 'To', 'Speed', 'Weight kg', 'Fare INR', 'Status']
  return [head, ...rows.map((r) => [r.awb, when(r.created_at), r.pickup_area, r.drop_area, SERVICES[r.service].label, Number(r.weight_kg), r.price_paise / 100, STATUS_LABEL[r.status]])]
    .map((line) => line.map(cell).join(',')).join('\r\n')
}
