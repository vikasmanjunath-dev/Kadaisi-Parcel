import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Button, Group, Page, Roll, Segmented, Select, TextField } from '../components/ui'
import { useAct } from '../components/domain-ui'
import { rpc, shipmentExtras } from '../lib/api'
import type { Again } from '../components/shipment-actions'
import { useApp } from '../lib/session'
import { useToast } from '../components/Toast'
import { friendly } from '../lib/errors'
import { focusFirstError } from '../lib/forms'
import { AREAS } from '../lib/config'
import { dropQuote, keptQuote } from '../lib/quote'
import { keepDraft, keptDraft } from '../lib/draft'
import { EXTRA_KG_PAISE, GST_NOTE, SERVICES, distanceKm, normalizePhone, rupees, quotePaise, validPhone, type Service } from '../lib/domain'

export default function Book() {
  const { me, data, userId } = useApp()
  const toast = useToast()
  const nav = useNavigate()
  const { act, busy } = useAct()
  const passed = useLocation().state as Again | null // "Book again" from an earlier parcel; the sender still confirms
  const [kept] = useState(keptQuote) // or the price worked out on the public pages
  useEffect(dropQuote, [])
  const [drafted] = useState(() => keptDraft(userId))
  const again: Again | null = passed ?? kept ?? drafted
  const [v, setV] = useState(() => ({ from: again?.from && AREAS[again.from] ? again.from : 'Adyar', pickup: again?.pickup ?? '', to: again?.to && AREAS[again.to] ? again.to : 'Anna Nagar', drop: again?.drop ?? '', name: again?.name ?? '', phone: again?.phone ?? '', weight: again?.weight ?? '1' }))
  const [service, setService] = useState<Service>(again?.service ?? 'express')
  // R-015: the same details sent again book once; changed details are a new booking, with a new key
  const sent = useRef({ key: '', body: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const typed = !!(v.pickup || v.drop || v.name || v.phone), booked = useRef(false)
  useEffect(() => {
    if (booked.current) return
    keepDraft(userId, typed ? { ...v, service } : null)
    if (!typed) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault() // a reload or a closed tab would lose it
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [userId, typed, v, service])
  if (me.role !== 'customer') return <Navigate to="/app" replace />
  // a shop sends from the same counter every time: take the pickup from the last booking, no new storage
  const last = passed ? undefined : data?.shipments[0]
  const useLast = () => shipmentExtras(last!.id)
    .then(({ contacts }) => { if (!contacts) return toast('That pickup address is no longer available'); setV((x) => ({ ...x, from: AREAS[last!.pickup_area] ? last!.pickup_area : x.from, pickup: contacts.pickup_address })); setErrors((x) => ({ ...x, pickup: '' })) })
    .catch((e: Error) => toast(friendly(e)))
  const weight = Number(v.weight)
  const field = (k: keyof typeof v) => ({ value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }) } })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const x: Record<string, string> = {}
    if (v.pickup.trim().length < 5) x.pickup = 'Enter the street address.'
    if (v.drop.trim().length < 5) x.drop = 'Enter the street address.'
    if (v.name.trim().length < 2) x.name = 'Enter the receiver’s name.'
    const phone = normalizePhone(v.phone)
    if (!validPhone(phone)) x.phone = 'Enter a 10-digit mobile number.'
    if (!(weight >= 0.1 && weight <= 30)) x.weight = 'Weight must be between 0.1 and 30 kg.'
    const flat = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
    if (!x.drop && v.from === v.to && flat(v.pickup) === flat(v.drop)) x.drop = 'This is the pickup address.'
    setErrors(x)
    if (Object.keys(x).length) return void focusFirstError(e.target as HTMLElement)
    let id = ''
    await act(async () => {
      const a = AREAS[v.from], b = AREAS[v.to]
      const parcel = {
        pickup_area: v.from, pickup_address: v.pickup.trim(), pickup_lat: a.lat, pickup_lng: a.lng,
        drop_area: v.to, drop_address: v.drop.trim(), drop_lat: b.lat, drop_lng: b.lng,
        receiver_name: v.name.trim(), receiver_phone: phone, weight_kg: weight, service,
      }
      const body = JSON.stringify(parcel)
      if (sent.current.body !== body) sent.current = { key: crypto.randomUUID?.() ?? '', body }
      // a database that does not know the key yet (not migrated) still takes the booking
      id = await rpc<string>('create_shipment', { ...parcel, ...(sent.current.key && { request_key: sent.current.key }) }).catch((e: Error & { raw?: string }) => {
        if (!/could not find the function/i.test(e.raw ?? e.message)) throw e
        return rpc<string>('create_shipment', parcel)
      })
    }, 'Parcel booked')
    if (!id) return
    booked.current = true
    keepDraft(userId, null)
    nav(`/app/shipment/${id}`, { replace: true })
  }
  const areas = Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)
  const priced = v.weight === '' || (weight >= 0.1 && weight <= 30)
  const km = distanceKm(AREAS[v.from], AREAS[v.to]) * 1.3, extra = Math.max(Math.ceil(weight || 1) - 1, 0), rate = SERVICES[service]
  const price = quotePaise(AREAS[v.from], AREAS[v.to], weight || 1, service) / 100

  return (
    <Page title="Book a parcel">
      <form onSubmit={submit} noValidate className="space-y-6">
        <Group title="Pickup"><div className="space-y-3 p-4">{last && <Button variant="secondary" small onClick={useLast}>Use my last pickup</Button>}<Select label="Pickup area" {...field('from')}>{areas}</Select><TextField label="Pickup address" maxLength={200} {...field('pickup')} /></div></Group>
        <Group title="Drop">
          <div className="space-y-3 p-4">
            <Select label="Drop area" {...field('to')}>{areas}</Select><TextField label="Drop address" maxLength={200} {...field('drop')} />
            <TextField label="Receiver name" autoComplete="off" maxLength={60} {...field('name')} /><TextField label="Receiver mobile" autoComplete="off" type="tel" inputMode="numeric" {...field('phone')} />
          </div>
        </Group>
        <Group title="Parcel">
          <div className="space-y-3 p-4">
            <TextField label="Weight (kg)" type="number" inputMode="decimal" min="0.1" max="30" step="0.1" {...field('weight')} />
            <Segmented label="Speed" value={service} onChange={setService} options={(Object.keys(SERVICES) as Service[]).map((s) => ({ value: s, label: SERVICES[s].label }))} />
            <p className="text-subhead text-label-2">{SERVICES[service].eta}</p>
          </div>
        </Group>
        <p className="text-title2" aria-live="polite">{priced ? <>Total ₹<Roll value={price} /></> : 'Total: enter 0.1 to 30 kg'}</p>
        {priced && <p className="text-footnote text-label-2">About {km.toFixed(1)} km: {rupees(rate.base)} base + {rupees(Math.round(km * rate.perKm))} distance{extra > 0 && ` + ${rupees(extra * EXTRA_KG_PAISE)} for ${extra} extra kg`}, to the nearest rupee. {GST_NOTE}</p>}
        <Button type="submit" className="w-full" disabled={busy}>Confirm booking</Button>
        <p className="text-footnote text-label-2">Payment is collected in person. Online payment is not included.</p>
      </form>
    </Page>
  )
}
