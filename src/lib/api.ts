import { friendly } from './errors'
import { createClient } from '@supabase/supabase-js'
import type { Rider, RequestStatus, Service, ShipmentStatus } from './domain'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const configured = !!(url && key)
// A server that never answers would leave "Please wait…" on screen for good. Sign-in and reads give up after 20 s;
// other writes are left to finish, so nobody is told that something failed when it was saved.
export function patient(input: RequestInfo | URL, init?: RequestInit) {
  const read = /^(GET|HEAD)?$/i.test(init?.method ?? '')
  const limit = !init?.signal && (read || String(input).includes('/auth/v1/'))
  return fetch(input, limit ? { ...init, signal: AbortSignal.timeout?.(20_000) } : init)
}
export const db = createClient(url || 'http://localhost:54321', key || 'missing', { global: { fetch: patient } })

export type Profile = Rider & { role: 'customer' | 'rider'; consented_at: string | null }
export type Contacts = { email: string; phone: string; vehicle_reg: string | null; share_phone: boolean; share_email: boolean }
export type Shipment = {
  id: string; awb: string; customer_id: string; rider_id: string | null; pickup_area: string; pickup_lat: number; pickup_lng: number
  drop_area: string; drop_lat: number; drop_lng: number; weight_kg: number; service: Service; price_paise: number; status: ShipmentStatus; created_at: string
}
export type PickupRequest = { id: string; shipment_id: string; customer_id: string; rider_id: string; status: Exclude<RequestStatus, 'none'>; created_at: string; responded_at: string | null }
export type Tracking = { awb: string; status: ShipmentStatus; pickup_area: string; drop_area: string; service: Service; events: { status: ShipmentStatus; at: string }[] }
export type LiveRider = Rider & { lat: number; lng: number; heartbeat_at: string }

const PROFILE = 'id,role,full_name,area,vehicle_type,tags,bio,photo,consented_at'

function unwrap<T>({ data, error }: { data: unknown; error: { message: string } | null }): T {
  // `raw` keeps the server's own words for code that has to tell failures apart; people see only the message
  if (error) throw Object.assign(new Error(friendly(error)), { raw: error.message })
  return data as T
}
export const rpc = async <T = void>(fn: string, args?: Record<string, unknown>) => unwrap<T>(await db.rpc(fn, args))

export const getProfile = async (id: string) => unwrap<Profile | null>(await db.from('profiles').select(PROFILE).eq('id', id).maybeSingle())
export const listRiders = async () => unwrap<Profile[]>(await db.from('profiles').select(PROFILE).eq('role', 'rider').order('full_name').limit(500))
export const getProfiles = async (ids: string[]) => (ids.length ? unwrap<Profile[]>(await db.from('profiles').select(PROFILE).in('id', ids)) : [])
export const updateProfile = async (id: string, patch: Partial<Profile>) => unwrap(await db.from('profiles').update(patch).eq('id', id))
export const getContacts = async (id: string) => unwrap<Contacts>(await db.from('private_contacts').select('email,phone,vehicle_reg,share_phone,share_email').eq('id', id).single())
export const updateContacts = async (id: string, patch: Partial<Contacts>) => unwrap(await db.from('private_contacts').update(patch).eq('id', id))
export const LISTED = 200
// newest first, one page at a time; `from` is how many are already on screen
export const listShipments = async (from = 0) => unwrap<Shipment[]>(await db.from('shipments').select('*').order('created_at', { ascending: false }).order('id').range(from, from + LISTED - 1))
export const getShipment = async (id: string) => (/^[0-9a-f-]{36}$/i.test(id) ? unwrap<Shipment | null>(await db.from('shipments').select('*').eq('id', id).maybeSingle()) : null)
export const listRequests = async () => unwrap<PickupRequest[]>(await db.from('pickup_requests').select('*').order('created_at', { ascending: false }).limit(200))

// joined with the parcel, so the rider's fares are right however long their job list has grown
export const deliveredSince = async (iso: string, riderId: string) => unwrap<{ shipment_id: string; at: string; shipments: { price_paise: number } }[]>(
  await db.from('shipment_events').select('shipment_id,at,shipments!inner(price_paise)').eq('status', 'delivered').eq('shipments.rider_id', riderId).gte('at', iso).limit(1000))

// the parcel file holds everything, so it pages past the newest 200 that the dashboard lists
export async function allShipments(customerId: string) {
  const all: Shipment[] = []
  for (;;) {
    const page = unwrap<Shipment[]>(await db.from('shipments').select('*').eq('customer_id', customerId).order('created_at', { ascending: false }).order('id').range(all.length, all.length + 999))
    if (!page.length) return all
    all.push(...page)
  }
}
export async function shipmentExtras(id: string) {
  const [c, s, e] = await Promise.all([
    db.from('shipment_contacts').select('*').eq('shipment_id', id).maybeSingle(),
    db.from('shipment_secrets').select('otp').eq('shipment_id', id).maybeSingle(),
    db.from('shipment_events').select('status,at').eq('shipment_id', id).order('at').order('id'),
  ])
  return {
    contacts: unwrap<{ pickup_address: string; drop_address: string; receiver_name: string; receiver_phone: string } | null>(c),
    otp: unwrap<{ otp: string } | null>(s)?.otp ?? null,
    events: unwrap<Tracking['events']>(e),
  }
}

/** How many riders are live, without fetching who they are. */
export async function countLiveRiders() {
  const since = new Date(Date.now() - 3 * 60_000).toISOString()
  const { count, error } = await db.from('presence').select('user_id', { count: 'exact', head: true }).gt('heartbeat_at', since).eq('ghost', false)
  return unwrap<number | null>({ data: count, error }) ?? 0
}

export async function liveRiders(): Promise<LiveRider[]> {
  const since = new Date(Date.now() - 3 * 60_000).toISOString()
  const rows = unwrap<{ user_id: string; lat: number; lng: number; heartbeat_at: string; ghost: boolean }[]>(
    await db.from('presence').select('user_id,lat,lng,heartbeat_at,ghost').gt('heartbeat_at', since).eq('ghost', false).limit(500))
  const profiles = new Map((await getProfiles(rows.map((r) => r.user_id))).map((p) => [p.id, p]))
  return rows.flatMap((r) => { const p = profiles.get(r.user_id); return p ? [{ ...p, lat: r.lat, lng: r.lng, heartbeat_at: r.heartbeat_at }] : [] })
}
