import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button, Group, Page, Roll, Segmented, Select, TextField } from '../components/ui'
import { useAct } from '../components/domain-ui'
import { rpc } from '../lib/api'
import { useApp } from '../lib/session'
import { AREAS } from '../lib/config'
import { SERVICES, quotePaise, validPhone, type Service } from '../lib/domain'

export default function Book() {
  const { me } = useApp()
  const nav = useNavigate()
  const { act, busy } = useAct()
  const [v, setV] = useState({ from: 'Adyar', pickup: '', to: 'Anna Nagar', drop: '', name: '', phone: '', weight: '1' })
  const [service, setService] = useState<Service>('express')
  const [errors, setErrors] = useState<Record<string, string>>({})
  if (me.role !== 'customer') return <Navigate to="/app" replace />
  const weight = Number(v.weight)
  const field = (k: keyof typeof v) => ({ value: v[k], error: errors[k], onChange: (e: { target: { value: string } }) => { setV({ ...v, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }) } })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const x: Record<string, string> = {}
    if (v.pickup.trim().length < 5) x.pickup = 'Enter the street address.'
    if (v.drop.trim().length < 5) x.drop = 'Enter the street address.'
    if (v.name.trim().length < 2) x.name = 'Enter the receiver’s name.'
    if (!validPhone(v.phone)) x.phone = 'Enter a 10-digit mobile number.'
    if (!(weight > 0 && weight <= 30)) x.weight = 'Weight must be between 0.1 and 30 kg.'
    setErrors(x)
    if (Object.keys(x).length) return
    let id = ''
    await act(async () => {
      const a = AREAS[v.from], b = AREAS[v.to]
      id = await rpc<string>('create_shipment', {
        pickup_area: v.from, pickup_address: v.pickup.trim(), pickup_lat: a.lat, pickup_lng: a.lng,
        drop_area: v.to, drop_address: v.drop.trim(), drop_lat: b.lat, drop_lng: b.lng,
        receiver_name: v.name.trim(), receiver_phone: v.phone, weight_kg: weight, service,
      })
    }, 'Parcel booked')
    if (id) nav(`/app/shipment/${id}`, { replace: true })
  }
  const areas = Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)
  const price = quotePaise(AREAS[v.from], AREAS[v.to], weight || 1, service) / 100

  return (
    <Page title="Book a parcel">
      <form onSubmit={submit} noValidate className="space-y-6">
        <Group title="Pickup"><div className="space-y-3 p-4"><Select label="Pickup area" {...field('from')}>{areas}</Select><TextField label="Pickup address" {...field('pickup')} /></div></Group>
        <Group title="Drop">
          <div className="space-y-3 p-4">
            <Select label="Drop area" {...field('to')}>{areas}</Select><TextField label="Drop address" {...field('drop')} />
            <TextField label="Receiver name" {...field('name')} /><TextField label="Receiver mobile" type="tel" inputMode="numeric" {...field('phone')} />
          </div>
        </Group>
        <Group title="Parcel">
          <div className="space-y-3 p-4">
            <TextField label="Weight (kg)" type="number" step="0.1" {...field('weight')} />
            <Segmented label="Speed" value={service} onChange={setService} options={(Object.keys(SERVICES) as Service[]).map((s) => ({ value: s, label: SERVICES[s].label }))} />
            <p className="text-subhead text-label-2">{SERVICES[service].eta}</p>
          </div>
        </Group>
        <p className="text-title2" aria-live="polite">Total ₹<Roll value={price} /></p>
        <Button type="submit" className="w-full" disabled={busy}>Confirm booking</Button>
        <p className="text-footnote text-label-2">Payment is collected in person. Online payment is not included.</p>
      </form>
    </Page>
  )
}
