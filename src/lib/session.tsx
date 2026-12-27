import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db, getProfile, getProfiles, listRequests, listShipments, rpc, type PickupRequest, type Profile, type Shipment } from './api'
import { HEARTBEAT_MS } from './domain'
import { friendly } from './errors'
import { useToast } from '../components/Toast'

type Data = { shipments: Shipment[]; requests: PickupRequest[]; people: Map<string, Profile> }
type Duty = { on: boolean; ghost: boolean; position: { lat: number; lng: number } | null; error: string }
type Ctx = {
  userId: string; me: Profile; data: Data | null; error: string; refresh: () => Promise<void>; reloadMe: () => Promise<void>
  duty: Duty; setOnDuty: (v: boolean) => void; setGhost: (v: boolean) => void
}
const SessionCtx = createContext<Ctx | null>(null)
export const useApp = () => useContext(SessionCtx)!

const NO_FIX = 'Waiting for a GPS signal. You stay on duty.'

export function useAuth() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    db.auth.getSession().then(({ data }) => setSession(data.session), () => setSession(null))
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

export function AppProvider({ userId, fallback, children }: { userId: string; fallback: (error: string, retry: () => void) => ReactNode; children: ReactNode }) {
  const toast = useToast()
  const [me, setMe] = useState<Profile | null>(null)
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [duty, setDuty] = useState<Duty>({ on: false, ghost: false, position: null, error: '' })
  const seen = useRef<Map<string, string> | null>(null)
  const parcels = useRef<Map<string, string> | null>(null)
  const latest = useRef(0)

  const reloadMe = useCallback(async () => {
    try { const p = await getProfile(userId); if (!p) { await db.auth.signOut(); return } setMe(p); setError('') } catch (e) { setError(friendly(e)) }
  }, [userId])

  const refresh = useCallback(async () => {
    const turn = ++latest.current
    try {
      const [shipments, requests] = await Promise.all([listShipments(), listRequests()])
      const ids = [...new Set(requests.flatMap((r) => [r.customer_id, r.rider_id]).filter((i) => i !== userId))]
      const people = new Map((await getProfiles(ids)).map((p) => [p.id, p]))
      if (turn !== latest.current) return // a newer refresh has already started
      const prev = seen.current
      if (prev) for (const r of requests) {
        if (prev.get(r.id) === r.status) continue
        const name = people.get(r.rider_id === userId ? r.customer_id : r.rider_id)?.full_name ?? 'Someone'
        if (r.status === 'pending' && r.rider_id === userId) { toast(`New pickup request from ${name}`); navigator.vibrate?.([200, 100, 200]) }
        if (r.status === 'accepted' && r.customer_id === userId) { toast(`${name} accepted your request`); navigator.vibrate?.(10) }
        if (r.status === 'declined' && r.customer_id === userId) toast(`${name} declined the request`)
      }
      for (const s of shipments) {
        const was = parcels.current?.get(s.id)
        if (s.customer_id !== userId || !was || was === s.status) continue
        const news = { picked_up: 'picked up', in_transit: 'on the way', delivered: 'delivered' }[s.status as 'picked_up']
        if (news) toast(`Parcel ${s.awb} is ${news}`)
      }
      parcels.current = new Map(shipments.map((s) => [s.id, s.status]))
      seen.current = new Map(requests.map((r) => [r.id, r.status]))
      setData({ shipments, requests, people })
      setError('')
    } catch (e) { if (turn === latest.current) setError(friendly(e)) }
  }, [userId, toast])

  useEffect(() => {
    reloadMe(); refresh()
    let pending: number | undefined
    const soon = () => { clearTimeout(pending); pending = window.setTimeout(refresh, 250) }
    const ch = db.channel(`me-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pickup_requests' }, soon)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shipments' }, soon)
      .subscribe()
    const poll = setInterval(() => { if (!document.hidden) refresh() }, 8000) // fallback when realtime drops
    const back = () => { if (!document.hidden) refresh() }
    document.addEventListener('visibilitychange', back)
    addEventListener('online', back)
    return () => { clearTimeout(pending); removeEventListener('online', back); clearInterval(poll); document.removeEventListener('visibilitychange', back); db.removeChannel(ch) }
  }, [userId, refresh, reloadMe])

  // Go live: heartbeat every 30 s. Off by default; nothing is sent until switched on.
  useEffect(() => {
    if (!duty.on) return
    let last: { lat: number; lng: number } | null = null
    let sentFirst = false
    let over = false
    const send = async () => {
      if (!last) return
      try {
        const inside = await rpc<boolean>('set_presence', { lat: last.lat, lng: last.lng, ghost: duty.ghost })
        if (!over) setDuty((d) => ({ ...d, position: last, error: inside ? '' : 'You are outside the service area, so your location is not shared.' }))
      } catch (e) { if (!over) setDuty((d) => ({ ...d, error: friendly(e) })) }
    }
    const watch = navigator.geolocation.watchPosition(
      (p) => { last = { lat: p.coords.latitude, lng: p.coords.longitude }; setDuty((d) => (d.error === NO_FIX ? { ...d, error: '' } : d)); if (!sentFirst) { sentFirst = true; send() } },
      (err) => setDuty((d) => err.code === err.PERMISSION_DENIED
        ? { ...d, on: false, error: 'Location permission is needed to go on duty.' }
        : { ...d, error: NO_FIX }), // signal lost or slow: stay on duty and keep trying
      { enableHighAccuracy: true, maximumAge: 15000 })
    const beat = setInterval(send, HEARTBEAT_MS)
    const back = () => { if (!document.hidden) void send() }
    document.addEventListener('visibilitychange', back)
    return () => { over = true; navigator.geolocation.clearWatch(watch); clearInterval(beat); document.removeEventListener('visibilitychange', back) }
  }, [duty.on, duty.ghost])

  const setOnDuty = useCallback((on: boolean) => {
    setDuty((d) => ({ ...d, on, error: '', position: on ? d.position : null }))
    if (!on) rpc('go_off_duty').catch((e) => toast(friendly(e)))
  }, [toast])
  const setGhost = useCallback((ghost: boolean) => setDuty((d) => ({ ...d, ghost })), [])

  const value = useMemo(() => (me ? { userId, me, data, error, refresh, reloadMe, duty, setOnDuty, setGhost } : null), [userId, me, data, error, refresh, reloadMe, duty, setOnDuty, setGhost])
  if (!value) return <>{fallback(error, () => { reloadMe(); refresh() })}</>
  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>
}
