import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Inbox, Map as MapIcon, PackagePlus, Search } from 'lucide-react'
import { Avatar, Button, Empty, Group, Item, Loading, Page, Roll, Row, buttonClass } from '../components/ui'
import { Contact, DutyCard, RequestCard, ShipmentRow } from '../components/domain-ui'
import { liveRiders } from '../lib/api'
import { useApp } from '../lib/session'

export default function Dashboard() {
  const { me, data, error, refresh, userId } = useApp()
  const nav = useNavigate()
  const customer = me.role === 'customer'
  const [active, setActive] = useState<number | null>(null)
  useEffect(() => {
    if (!customer) return
    const load = () => liveRiders().then((r) => setActive(r.length)).catch(() => {})
    load()
    const t = setInterval(load, 10000)
    return () => clearInterval(t)
  }, [customer])

  const pending = data?.requests.filter((r) => r.status === 'pending') ?? []
  const connected = data?.requests.filter((r) => r.status === 'accepted' && ['accepted', 'picked_up', 'in_transit'].includes(data.shipments.find((s) => s.id === r.shipment_id)?.status ?? '')) ?? []
  const shipments = data?.shipments.filter((s) => (customer ? true : s.rider_id === userId)) ?? []
  const hour = new Date().getHours()

  return (
    <Page title={`${hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, ${me.full_name.split(' ')[0]}`}>
      {error && <p role="alert" className="text-footnote text-[var(--red-text)]">{error} <Button small variant="secondary" onClick={refresh}>Retry</Button></p>}
      {customer ? (
        <>
          <p className="text-body text-label-2">{active == null ? 'Checking riders…' : <><strong className="text-label"><Roll value={active} /></strong> riders active now</>}</p>
          <div className="grid grid-cols-3 gap-3">
            {[{ to: '/app/book', icon: PackagePlus, label: 'Book' }, { to: '/app/map', icon: MapIcon, label: 'Live map' }, { to: '/app/find', icon: Search, label: 'Riders' }].map(({ to, icon: Icon, label }) => (
              <Link key={to} to={to} className="card press lift flex flex-col items-center gap-2 p-4 text-subhead"><Icon strokeWidth={1.75} className="text-[var(--blue-text)]" aria-hidden />{label}</Link>
            ))}
          </div>
        </>
      ) : <DutyCard />}
      {!data ? <Loading /> : (
        <>
          {pending.length > 0 && (
            <Group title="Pending requests">
              {pending.map((r) => r.rider_id === userId ? <RequestCard key={r.id} request={r} /> : (
                <Row key={r.id} leading={<Avatar name={data.people.get(r.rider_id)?.full_name ?? '?'} />} title={data.people.get(r.rider_id)?.full_name ?? 'Rider'} subtitle="Waiting for a reply" chevron onClick={() => nav(`/app/shipment/${r.shipment_id}`)} />
              ))}
            </Group>
          )}
          {connected.length > 0 && (
            <Group title="Connections">
              {connected.map((r) => {
                const other = r.rider_id === userId ? r.customer_id : r.rider_id
                const p = data.people.get(other)
                return (
                  <div key={r.id}>
                    <Row leading={<Avatar name={p?.full_name ?? '?'} src={p?.photo} />} title={p?.full_name ?? 'User'} subtitle={<span className="text-[var(--green-text)]">Connected</span>} chevron onClick={() => nav(`/app/shipment/${r.shipment_id}`)} />
                    <div className="px-4 pb-3"><Contact userId={other} /></div>
                  </div>
                )
              })}
            </Group>
          )}
          {shipments.length > 0 ? (
            <Group title={customer ? 'Your parcels' : 'Your jobs'}>{shipments.slice(0, 20).map((s, i) => <Item key={s.id} i={i}><ShipmentRow s={s} /></Item>)}</Group>
          ) : pending.length === 0 && (
            <Empty icon={Inbox} title={customer ? 'No parcels yet' : 'No jobs yet'} text={customer ? 'Book your first parcel to see it here.' : 'Go on duty so customers can send you requests.'}
              action={customer ? <Link to="/app/book" className={buttonClass()}>Book a parcel</Link> : <Link to="/app/map" className={buttonClass('secondary')}>Open the map</Link>} />
          )}
        </>
      )}
    </Page>
  )
}
