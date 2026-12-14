import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PackageX } from 'lucide-react'
import { Avatar, Button, ConfirmButton, CopyButton, Empty, Group, Loading, Page, Row, TextField, buttonClass } from '../components/ui'
import { Contact, RequestCard, Safety, useAct } from '../components/domain-ui'
import Timeline from '../components/Timeline'
import { BookAgain, ParcelLabel, SendCode, ShareTracking } from '../components/shipment-actions'
import { useToast } from '../components/Toast'
import { rpc, shipmentExtras } from '../lib/api'
import { useApp } from '../lib/session'
import { NEXT_STATUS, SERVICES, STATUS_LABEL, rupees } from '../lib/domain'

export default function ShipmentDetail() {
  const { id = '' } = useParams()
  const { data, userId, me } = useApp()
  const nav = useNavigate()
  const toast = useToast()
  const { act, busy } = useAct()
  const [extra, setExtra] = useState<Awaited<ReturnType<typeof shipmentExtras>> | null>(null)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const s = data?.shipments.find((x) => x.id === id)
  const load = useCallback(() => { shipmentExtras(id).then(setExtra).catch((e) => toast(e.message)) }, [id, toast])
  useEffect(load, [load, s?.status, s?.rider_id])

  const back = <button type="button" onClick={() => nav(-1)} className="h-11 text-body text-[var(--blue-text)]">Back</button>
  if (!data) return <Page title="Parcel" action={back}><Loading /></Page>
  if (!s) return <Page title="Parcel" action={back}><Empty icon={PackageX} title="Not available" text="This parcel is no longer visible to you." action={<Link to="/app" className={buttonClass()}>Dashboard</Link>} /></Page>

  const customer = me.role === 'customer'
  const mine = s.rider_id === userId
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
          <p className="tnum flex items-center gap-1 text-footnote text-label-2"><span>{s.awb}</span><CopyButton value={s.awb} what="Tracking number" /></p>
          <h2 className="text-title2" aria-live="polite">{STATUS_LABEL[s.status]}</h2>
          <p className="text-subhead text-label-2">{SERVICES[s.service].label} · {Number(s.weight_kg)} kg · {rupees(s.price_paise)}</p>
        </div>
        {extra ? <Timeline events={extra.events} status={s.status} /> : <Loading rows={2} />}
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
          {['delivered', 'cancelled'].includes(s.status) && extra && <BookAgain again={{ from: s.pickup_area, to: s.drop_area, weight: String(Number(s.weight_kg)), service: s.service, pickup: extra.contacts?.pickup_address, drop: extra.contacts?.drop_address, name: extra.contacts?.receiver_name, phone: extra.contacts?.receiver_phone }} />}
        </div>
      )}

      <Group title="Route">
        <Row title={s.pickup_area} subtitle={extra?.contacts?.pickup_address ?? 'Address shown after you accept'} trailing={mine && extra?.contacts && <CopyButton value={`${extra.contacts.pickup_address}, ${s.pickup_area}, Chennai`} what="Pickup address" />} />
        <Row title={s.drop_area} subtitle={extra?.contacts?.drop_address ?? 'Address shown after you accept'} trailing={mine && extra?.contacts && <CopyButton value={`${extra.contacts.drop_address}, ${s.drop_area}, Chennai`} what="Drop address" />} />
        {extra?.contacts && <Row title={extra.contacts.receiver_name} subtitle={`Receiver · ${extra.contacts.receiver_phone}`} />}
      </Group>

      {!customer && pending.map((r) => <div key={r.id} className="card"><RequestCard request={r} /></div>)}

      {other && accepted && (
        <section className="card space-y-3 p-4">
          <div className="flex items-center gap-3">
            <Avatar name={other.full_name} src={other.photo} />
            <div><p className="text-headline">{other.full_name}</p><p className={`text-subhead ${connected ? 'text-[var(--green-text)]' : 'text-label-2'}`}>{connected ? 'Connected' : 'Delivery complete'}</p></div>
          </div>
          {connected && <Contact userId={other.id} />}
          {s.status === 'accepted' && <ConfirmButton label={customer ? 'Release rider' : 'Release job'} question={customer ? `Release ${other.full_name} from this parcel? You can then ask another rider.` : 'Release this job? The sender will have to find another rider.'} yes="Yes, release" disabled={busy} onConfirm={() => act(() => rpc('cancel_request', { request: accepted.id }), customer ? 'Rider released' : 'Job released')} />}
          <Safety user={other} onBlocked={() => nav('/app')} />
        </section>
      )}

      {customer && pending.length > 0 && (
        <Group title="Waiting for a reply">
          {pending.map((r) => <Row key={r.id} title={data.people.get(r.rider_id)?.full_name ?? 'Rider'} trailing={<Button small variant="secondary" disabled={busy} onClick={() => act(() => rpc('cancel_request', { request: r.id }), 'Request cancelled')}>Cancel</Button>} />)}
        </Group>
      )}

      {mine && next && (
        <div className="space-y-3">
          {next === 'delivered' && <TextField label="Delivery code" inputMode="numeric" maxLength={4} value={code} error={codeError} onChange={(e) => { setCode(e.target.value); setCodeError('') }} />}
          <Button className="w-full" disabled={busy} onClick={advance}>Mark {STATUS_LABEL[next].toLowerCase()}</Button>
        </div>
      )}

      {customer && s.status === 'booked' && <Link to="/app/map" className={`${buttonClass()} w-full`}>Find a rider on the map</Link>}
      {customer && ['booked', 'accepted'].includes(s.status) && <ConfirmButton label="Cancel parcel" question={`Cancel parcel ${s.awb}? This cannot be undone.`} yes="Yes, cancel it" disabled={busy} onConfirm={() => act(() => rpc('cancel_shipment', { shipment: s.id }), 'Parcel cancelled')} />}
    </Page>
  )
}
