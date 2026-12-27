import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Navigation, Phone, PackageX } from 'lucide-react'
import { Avatar, Button, ConfirmButton, CopyButton, Empty, Group, Loading, Page, Row, TextField, buttonClass } from '../components/ui'
import { Contact, RequestCard, Safety, useAct } from '../components/domain-ui'
import Timeline from '../components/Timeline'
import { BookAgain, DeliveryRecord, ParcelLabel, SendCode, ShareTracking } from '../components/shipment-actions'
import { getShipment, rpc, shipmentExtras, type Shipment } from '../lib/api'
import { directionsUrl } from '../lib/maps'
import { useApp } from '../lib/session'
import { friendly } from '../lib/errors'
import { NEXT_STATUS, SERVICES, STATUS_LABEL, rupees, tookText } from '../lib/domain'

const Directions = ({ address, area, to }: { address: string; area: string; to: string }) => (
  <a className="press grid h-11 w-11 place-items-center rounded-full text-[var(--blue-text)]" href={directionsUrl(address, area)} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${to}`}><Navigation size={18} aria-hidden /></a>
)

export default function ShipmentDetail() {
  const { id = '' } = useParams()
  const { data, userId, me } = useApp()
  const nav = useNavigate()
  const { act, busy } = useAct()
  const [extra, setExtra] = useState<Awaited<ReturnType<typeof shipmentExtras>> | null>(null)
  const [loadError, setLoadError] = useState('')
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  // a parcel older than the listed ones (a bookmark, "Load older") is asked for by its id
  const listed = data?.shipments.find((x) => x.id === id)
  const [older, setOlder] = useState<{ found: Shipment | null; failed: boolean }>()
  const missing = !!data && !listed
  const find = useCallback(() => { getShipment(id).then((found) => setOlder({ found, failed: false }), () => setOlder((o) => (o?.found ? o : { found: null, failed: true }))) }, [id])
  useEffect(() => { if (missing) find() }, [data, missing, find])
  const s = listed ?? older?.found ?? undefined
  const load = useCallback(() => { setLoadError(''); shipmentExtras(id).then(setExtra, (e: Error) => setLoadError(friendly(e))) }, [id])
  useEffect(load, [load, s?.status, s?.rider_id])

  const back = <button type="button" onClick={() => nav(-1)} className="h-11 min-w-11 text-body text-[var(--blue-text)]">Back</button>
  if (!data || (!s && !older)) return <Page title="Parcel" action={back}><Loading /></Page>
  if (!s) return (
    <Page title="Parcel" action={back}>
      {older?.failed
        ? <Empty icon={PackageX} title="Could not load" text="Check your internet and try again." action={<Button onClick={() => { setOlder(undefined); find() }}>Retry</Button>} />
        : <Empty icon={PackageX} title="Not available" text="This parcel is no longer visible to you." action={<Link to="/app" className={buttonClass()}>Dashboard</Link>} />}
    </Page>
  )

  const customer = me.role === 'customer'
  const mine = s.rider_id === userId
  const noAddress = mine && ['delivered', 'cancelled'].includes(s.status) ? 'Address hidden once the parcel is closed' : 'Address shown after you accept'
  const pending = data.requests.filter((r) => r.shipment_id === s.id && r.status === 'pending')
  const accepted = data.requests.find((r) => r.shipment_id === s.id && (r.status === 'accepted' || r.status === 'completed'))
  const connected = accepted?.status === 'accepted'
  const otherId = customer ? s.rider_id : accepted?.customer_id
  const other = otherId ? data.people.get(otherId) : undefined
  const next = NEXT_STATUS[s.status]

  const advance = async () => {
    if (next === 'delivered' && !/^[0-9]{4}$/.test(code)) return setCodeError('Enter the 4-digit code from the receiver.')
    await act(async () => {
      const result = await rpc<string>('advance_shipment', { shipment: s.id, next_status: next, code: next === 'delivered' ? code : null })
      if (result === 'wrong_code') setCodeError('That code is not right.')
      if (result === 'locked') setCodeError('Too many wrong codes. Contact support.')
    })
    load()
  }

  return (
    <Page title="Parcel" action={back}>
      <section className="card space-y-4 p-4">
        <div>
          <p className="tnum flex flex-wrap items-center gap-1 text-footnote text-label-2"><span>{s.awb}</span><CopyButton value={s.awb} what="Tracking number" /></p>
          <h2 ref={heading} tabIndex={-1} className="text-title2" aria-live="polite">{STATUS_LABEL[s.status]}</h2>
          <p className="text-subhead text-label-2">{SERVICES[s.service].label} · {Number(s.weight_kg)} kg · {rupees(s.price_paise)}</p>
        </div>
        {loadError && <p role="alert" className="text-footnote text-[var(--red-text)]">{loadError} <Button small variant="secondary" onClick={load}>Retry</Button></p>}
        {extra ? <Timeline events={extra.events} status={s.status} /> : !loadError && <Loading rows={2} />}
        {extra && s.status === 'delivered' && tookText(extra.events) && <p className="text-subhead text-label-2">Delivered in {tookText(extra.events)}</p>}
      </section>

      {customer && extra?.otp && !['delivered', 'cancelled'].includes(s.status) && (
        <section className="card p-4">
          <h2 className="text-headline">Delivery code</h2>
          <p className="tnum text-large" data-testid="otp">{extra.otp}</p>
          <p className="text-footnote text-label-2">Give this to {extra.contacts?.receiver_name ?? 'the receiver'}. The rider needs it to finish the delivery.</p>
          {extra.contacts && <SendCode awb={s.awb} otp={extra.otp} phone={extra.contacts.receiver_phone} receiver={extra.contacts.receiver_name} />}
        </section>
      )}

      {customer && (
        <div className="space-y-2">
          {!['delivered', 'cancelled'].includes(s.status) && <ShareTracking awb={s.awb} />}
          {extra?.contacts && !['delivered', 'cancelled'].includes(s.status) && <ParcelLabel label={{ awb: s.awb, service: s.service, weight: Number(s.weight_kg), from: s.pickup_area, to: s.drop_area, address: extra.contacts.drop_address, receiver: extra.contacts.receiver_name }} />}
          {s.status === 'delivered' && extra && <DeliveryRecord record={{ awb: s.awb, service: s.service, weight: Number(s.weight_kg), from: s.pickup_area, to: s.drop_area, fare: s.price_paise, rider: s.rider_id ? data?.people.get(s.rider_id)?.full_name : undefined, events: extra.events }} />}
          {['delivered', 'cancelled'].includes(s.status) && extra && <BookAgain again={{ from: s.pickup_area, to: s.drop_area, weight: String(Number(s.weight_kg)), service: s.service, pickup: extra.contacts?.pickup_address, drop: extra.contacts?.drop_address, name: extra.contacts?.receiver_name, phone: extra.contacts?.receiver_phone }} />}
        </div>
      )}

      <Group title="Route">
        <Row title={s.pickup_area} subtitle={extra?.contacts?.pickup_address ?? noAddress} trailing={mine && extra?.contacts && <><CopyButton value={`${extra.contacts.pickup_address}, ${s.pickup_area}, Chennai`} what="Pickup address" />{!['delivered', 'cancelled'].includes(s.status) && <Directions address={extra.contacts.pickup_address} area={s.pickup_area} to="pickup" />}</>} />
        <Row title={s.drop_area} subtitle={extra?.contacts?.drop_address ?? noAddress} trailing={mine && extra?.contacts && <><CopyButton value={`${extra.contacts.drop_address}, ${s.drop_area}, Chennai`} what="Drop address" />{!['delivered', 'cancelled'].includes(s.status) && <Directions address={extra.contacts.drop_address} area={s.drop_area} to="drop" />}</>} />
        {extra?.contacts && <Row title={extra.contacts.receiver_name} subtitle={`Receiver · ${extra.contacts.receiver_phone}`}
          trailing={mine && <a className={buttonClass('secondary', true)} href={`tel:+91${extra.contacts.receiver_phone}`} aria-label={`Call ${extra.contacts.receiver_name}`}><Phone size={16} aria-hidden />Call</a>} />}
      </Group>

      {!customer && pending.map((r) => <div key={r.id} className="card"><RequestCard request={r} /></div>)}

      {other && accepted && (
        <section className="card space-y-3 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={other.full_name} src={other.photo} />
            <div><p className="text-headline">{other.full_name}</p><p className={`text-subhead ${connected ? 'text-[var(--green-text)]' : 'text-label-2'}`}>{connected ? 'Connected' : 'Delivery complete'}</p></div>
          </div>
          {connected && <Contact userId={other.id} />}
          {/* the pressed button goes with the action: the sender's focus moves to the new status, a rider who let the job go leaves it */}
          {s.status === 'accepted' && <ConfirmButton label={customer ? 'Release rider' : 'Release job'} question={customer ? `Release ${other.full_name} from this parcel? You can then ask another rider.` : 'Release this job? The sender will have to find another rider.'} yes="Yes, release" disabled={busy} onConfirm={() => void act(() => rpc('cancel_request', { request: accepted.id }), customer ? 'Rider released' : 'Job released').then((ok) => { if (ok && !customer) nav('/app'); else heading.current?.focus() })} />}
          <Safety user={other} onBlocked={() => nav('/app')} />
        </section>
      )}

      {customer && pending.length > 0 && (
        <Group title="Waiting for a reply">
          {pending.map((r) => <Row key={r.id} title={data.people.get(r.rider_id)?.full_name ?? 'Rider'} trailing={<Button small variant="secondary" disabled={busy} onClick={() => act(() => rpc('cancel_request', { request: r.id }), 'Request cancelled')}>Cancel</Button>} />)}
        </Group>
      )}

      {mine && next && (
        <form className="space-y-3" noValidate onSubmit={(e) => { e.preventDefault(); void advance() }}>
          {next === 'delivered' && <TextField label="Delivery code" inputMode="numeric" autoComplete="one-time-code" enterKeyHint="done" value={code} error={codeError} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 4)); setCodeError('') }} />}
          <Button type="submit" className="w-full" disabled={busy}>Mark {STATUS_LABEL[next].toLowerCase()}</Button>
        </form>
      )}

      {customer && s.status === 'booked' && <Link to="/app/map" className={`${buttonClass()} w-full`}>Find a rider on the map</Link>}
      {customer && ['booked', 'accepted'].includes(s.status) && <ConfirmButton label="Cancel parcel" question={`Cancel parcel ${s.awb}? This cannot be undone.`} yes="Yes, cancel it" disabled={busy} onConfirm={() => void act(() => rpc('cancel_shipment', { shipment: s.id }), 'Parcel cancelled').then(() => heading.current?.focus())} />}
    </Page>
  )
}
