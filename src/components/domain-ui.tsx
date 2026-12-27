import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { m } from 'framer-motion'
import { Ban, Flag, Mail, Phone, Radio } from 'lucide-react'
import { Avatar, Button, ConfirmButton, CopyButton, Loading, Row, Select, Switch, Tag, TextField, buttonClass } from './ui'
import { Sheet } from './Sheet'
import { useToast } from './Toast'
import { friendly } from '../lib/errors'
import { rpc, type PickupRequest, type Profile, type Shipment } from '../lib/api'
import { useApp } from '../lib/session'
import { STATUS_LABEL, SERVICES, cooldownLeft, distanceKm, rupees, shortDate, type RequestStatus, type Rider } from '../lib/domain'

/** Run a server action, show its error as a toast, then refresh. */
export function useAct() {
  const toast = useToast()
  const { refresh } = useApp()
  const [busy, setBusy] = useState(false)
  const act = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true)
    // refused usually means the screen is behind ("already on its way"), so it is refreshed then too
    try { await fn(); if (done) toast(done); await refresh(); return true } catch (e) { toast(friendly(e)); void refresh(); return false } finally { setBusy(false) }
  }
  return { act, busy }
}

export function riderState(requests: PickupRequest[], riderId: string): { status: RequestStatus; request?: PickupRequest } {
  const mine = requests.filter((r) => r.rider_id === riderId)
  const open = mine.find((r) => r.status === 'accepted') ?? mine.find((r) => r.status === 'pending')
  if (open) return { status: open.status, request: open }
  const declined = mine.find((r) => r.status === 'declined' && cooldownLeft(Date.parse(r.responded_at!), Date.now()) > 0)
  return declined ? { status: 'declined', request: declined } : { status: 'none' }
}

export function ShipmentRow({ s }: { s: Shipment }) {
  return (
    <Link to={`/app/shipment/${s.id}`} className="press flex min-h-14 items-center gap-3 px-4 py-2">
      <span className="min-w-0 flex-1">
        <span className="block">{s.pickup_area} → {s.drop_area}</span>
        <span className="tnum block text-subhead text-label-2">{s.awb} · {rupees(s.price_paise)} · {shortDate(s.created_at)}</span>
      </span>
      <span className={`shrink-0 text-footnote font-semibold ${s.status === 'delivered' || s.status === 'accepted' ? 'text-[var(--green-text)]' : s.status === 'cancelled' ? 'text-[var(--red-text)]' : 'text-[var(--blue-text)]'}`}>{STATUS_LABEL[s.status]}</span>
    </Link>
  )
}

const roadKm = (s: Shipment) => distanceKm({ lat: s.pickup_lat, lng: s.pickup_lng }, { lat: s.drop_lat, lng: s.drop_lng }) * 1.3

export function RequestCard({ request }: { request: PickupRequest }) {
  const { data } = useApp()
  const { act, busy } = useAct()
  const [pulse, setPulse] = useState(false)
  const who = data?.people.get(request.customer_id)
  const s = data?.shipments.find((x) => x.id === request.shipment_id)
  const respond = (accept: boolean) => {
    if (accept) { setPulse(true); navigator.vibrate?.(10) }
    act(() => rpc('respond_request', { request: request.id, accept }), accept ? 'Accepted' : 'Declined')
  }
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <m.div animate={pulse ? { scale: [1, 1.08, 1] } : {}} transition={{ duration: 0.4 }}><Avatar name={who?.full_name ?? '?'} src={who?.photo} /></m.div>
        <div className="min-w-0">
          <p className="truncate text-headline">{who?.full_name ?? 'Customer'}</p>
          {s && <p className="text-subhead text-label-2">{s.pickup_area} → {s.drop_area} · {Number(s.weight_kg)} kg · {rupees(s.price_paise)}</p>}
          {s && <p className="text-footnote text-label-2">About {roadKm(s).toFixed(1)} km · {SERVICES[s.service].label}, {SERVICES[s.service].eta.toLowerCase()}</p>}
        </div>
      </div>
      <div className="flex gap-2">
        <Button className="flex-1" disabled={busy} onClick={() => respond(true)}>Accept</Button>
        <Button className="flex-1" variant="secondary" disabled={busy} onClick={() => respond(false)}>Decline</Button>
      </div>
    </div>
  )
}

/** Contact details, available only after acceptance and only what the other side opted into. */
export function Contact({ userId }: { userId: string }) {
  const [c, setC] = useState<{ phone: string | null; email: string | null } | null>()
  const toast = useToast()
  if (c === undefined) return <Button variant="secondary" className="w-full" onClick={() => rpc<typeof c>('get_contact', { other: userId }).then((r) => setC(r ?? null)).catch((e) => toast(friendly(e)))}>Show contact details</Button>
  if (!c || (!c.phone && !c.email)) return <p className="text-subhead text-label-2">No contact details shared.</p>
  return (
    <div className="flex flex-wrap gap-2">
      {c.phone && <span className="inline-flex items-center gap-1"><a className={buttonClass('secondary')} href={`tel:+91${c.phone}`}><Phone size={20} strokeWidth={1.75} aria-hidden />{c.phone}</a><CopyButton value={`+91${c.phone}`} what="Phone number" /></span>}
      {c.email && <span className="inline-flex items-center gap-1"><a className={buttonClass('secondary')} href={`mailto:${c.email}`}><Mail size={20} strokeWidth={1.75} aria-hidden />{c.email}</a><CopyButton value={c.email} what="Email" /></span>}
    </div>
  )
}

export function Safety({ user, onBlocked }: { user: Pick<Profile, 'id' | 'full_name'>; onBlocked?: () => void }) {
  const { act, busy } = useAct()
  const [mode, setMode] = useState<'none' | 'block' | 'report'>('none')
  const [reason, setReason] = useState('safety')
  const asked = useId()
  const [details, setDetails] = useState('')
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button small variant="destructive" onClick={() => setMode('block')}><Ban size={16} strokeWidth={1.75} aria-hidden />Block</Button>
        <Button small variant="destructive" onClick={() => setMode('report')}><Flag size={16} strokeWidth={1.75} aria-hidden />Report</Button>
      </div>
      {mode === 'block' && (
        <div className="space-y-2" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setMode('none') } }}>
          <p className="text-subhead" id={asked}>Block {user.full_name}? You will not see each other, and open requests are cancelled.</p>
          <div className="flex gap-2">
            <Button small variant="destructive" disabled={busy} onClick={async () => { if (await act(() => rpc('block_user', { other: user.id }), 'Blocked')) onBlocked?.() }}>Confirm block</Button>
            <Button small variant="secondary" autoFocus aria-describedby={asked} onClick={() => setMode('none')}>Keep</Button>
          </div>
        </div>
      )}
      {mode === 'report' && (
        <div className="space-y-2">
          <Select label="Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
            {['safety', 'abuse', 'fraud', 'spam', 'other'].map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}
          </Select>
          <TextField label="Details (optional)" maxLength={500} value={details} onChange={(e) => setDetails(e.target.value)} />
          <Button small disabled={busy} onClick={async () => { if (await act(() => rpc('report_user', { other: user.id, reason, details }), 'Report sent')) { setMode('none'); setReason('safety'); setDetails('') } }}>Send report</Button>
        </div>
      )}
    </div>
  )
}

export function DutyCard() {
  const { me, duty, setOnDuty, setGhost, reloadMe } = useApp()
  const { act, busy } = useAct()
  const [consent, setConsent] = useState(false)
  const toggle = (on: boolean) => (on && !me.consented_at ? setConsent(true) : setOnDuty(on))
  return (
    <>
      <div className="card rows overflow-hidden">
        <Row leading={
          <span className="relative grid h-8 w-8 place-items-center">
            {duty.on && <m.span key="ripple" className="absolute inset-0 rounded-full border-2 border-green" initial={{ scale: 1, opacity: 0.8 }} animate={{ scale: 2, opacity: 0 }} transition={{ duration: 1.6 }} />}
            <Radio strokeWidth={1.75} className={duty.on ? 'text-[var(--green-text)]' : 'text-label-2'} aria-hidden />
          </span>}
          title={<m.span data-appear key={String(duty.on)} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{duty.on ? 'On duty' : 'Off duty'}</m.span>}
          subtitle={duty.on ? (duty.ghost ? 'Hidden from customers' : duty.position ? 'Customers can see you' : 'Finding your location…') : 'Your location is not shared'}
          trailing={<Switch label="Go on duty" checked={duty.on} onChange={toggle} />} />
        <Row title="Ghost mode" subtitle="Browse without appearing on the map" trailing={<Switch label="Ghost mode" checked={duty.ghost} onChange={setGhost} />} />
      </div>
      {duty.error && <p role="alert" className="mt-2 text-footnote text-[var(--red-text)]">{duty.error}</p>}
      <Sheet open={consent} onClose={() => setConsent(false)} label="Share your location" initial={1}>
        <div className="space-y-3">
          <h2 className="text-title2">Share your location?</h2>
          <ul className="list-disc space-y-1 pl-5 text-subhead">
            <li>Customers see your pin while you are on duty, rounded to about 10 m.</li>
            <li>Only your latest position is stored, and only inside the service area.</li>
            <li>It stops showing within 3 minutes of going off duty or closing the app.</li>
          </ul>
          <Button className="w-full" disabled={busy} onClick={async () => {
            if (await act(async () => { await rpc('give_consent'); await reloadMe() })) { setConsent(false); setOnDuty(true) }
          }}>I agree, go on duty</Button>
          <Button className="w-full" variant="secondary" onClick={() => setConsent(false)}>Not now</Button>
        </div>
      </Sheet>
    </>
  )
}

export function RiderCard({ rider, onBlocked }: { rider: Rider; onBlocked?: () => void }) {
  const { data } = useApp()
  const { act, busy } = useAct()
  const [chosen, setChosen] = useState('')
  const { status, request } = riderState(data?.requests ?? [], rider.id)
  const open = data?.shipments.filter((s) => s.status === 'booked') ?? []
  const shipment = open.some((s) => s.id === chosen) ? chosen : open[0]?.id
  const hoursLeft = status === 'declined' ? Math.ceil(cooldownLeft(Date.parse(request!.responded_at!), Date.now()) / 3600_000) : 0
  const releasable = data?.shipments.find((s) => s.id === request?.shipment_id)?.status === 'accepted'
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Avatar name={rider.full_name} src={rider.photo} size={64} />
        <div>
          <h2 className="text-title2">{rider.full_name}</h2>
          <p className="text-subhead capitalize text-label-2">{rider.vehicle_type} · {rider.area}</p>
        </div>
      </div>
      {rider.tags.length > 0 && <div className="flex flex-wrap gap-2">{rider.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>}
      {rider.bio && <p className="text-subhead">{rider.bio}</p>}
      <div aria-live="polite" className="space-y-2">
        {status === 'accepted' && request ? (
          <>
            <p className="text-headline text-[var(--green-text)]">Connected</p>
            <Contact userId={rider.id} />
            {releasable && <ConfirmButton label="Release rider" question={`Release ${rider.full_name} from your parcel? You can then ask another rider.`} yes="Yes, release" disabled={busy} onConfirm={() => void act(() => rpc('cancel_request', { request: request.id }), 'Rider released')} />}
          </>
        ) : status === 'pending' && request ? (
          <>
            <Button variant="success" className="w-full" disabled>Requested</Button>
            <Button className="w-full" variant="secondary" disabled={busy} onClick={() => act(() => rpc('cancel_request', { request: request.id }), 'Request cancelled')}>Cancel request</Button>
          </>
        ) : status === 'declined' ? (
          <p className="text-subhead text-label-2">This rider declined. You can ask again in {hoursLeft === 1 ? '1 hour' : `${hoursLeft} hours`}.</p>
        ) : !data ? <Loading rows={1} /> : open.length === 0 ? (
          <Link to="/app/book" className={`${buttonClass('primary')} w-full`}>Book a parcel first</Link>
        ) : (
          <>
            {open.length > 1 && <Select label="Parcel" value={shipment} onChange={(e) => setChosen(e.target.value)}>{open.map((s) => <option key={s.id} value={s.id}>{s.awb} · {s.pickup_area} → {s.drop_area}</option>)}</Select>}
            <Button className="w-full" disabled={busy} onClick={() => act(() => rpc('request_pickup', { shipment, rider: rider.id }), 'Request sent')}>Request pickup</Button>
          </>
        )}
      </div>
      <Safety user={rider} onBlocked={onBlocked} />
    </div>
  )
}
