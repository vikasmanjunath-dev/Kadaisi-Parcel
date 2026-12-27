import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Download, Inbox, Map as MapIcon, PackagePlus, Search } from 'lucide-react'
import { Avatar, Button, Empty, Group, Item, Loading, Page, Roll, Row, Segmented, TextField, buttonClass } from '../components/ui'
import { Contact, DutyCard, RequestCard, ShipmentRow } from '../components/domain-ui'
import { LISTED, allShipments, countLiveRiders, deliveredSince, listShipments, type Shipment } from '../lib/api'
import { useToast } from '../components/Toast'
import { STATUS_LABEL, matchesWords, normalizeAwb, parcelsCsv, riderTotals, rupees } from '../lib/domain'
import { useApp } from '../lib/session'
import { friendly } from '../lib/errors'

// the rider's own tally, from the parcels they closed with a code; money is collected in person, so these are fares, not a payout
function RiderTotals({ jobs, riderId }: { jobs: Shipment[]; riderId: string }) {
  // asked again whenever another job turns delivered
  const closed = jobs.filter((s) => s.status === 'delivered').map((s) => s.id).join()
  const [delivered, setDelivered] = useState<Awaited<ReturnType<typeof deliveredSince>> | null>(null)
  useEffect(() => { if (closed) deliveredSince(new Date(Date.now() - 7 * 864e5).toISOString(), riderId).then(setDelivered).catch(() => {}) }, [closed, riderId])
  if (!closed || !delivered) return null
  const t = riderTotals(delivered, new Map(delivered.map((d) => [d.shipment_id, d.shipments.price_paise])))
  return (
    <Group title="Delivered by you">
      {([['Today', t.today], ['Last 7 days', t.week]] as const).map(([label, x]) => <Row key={label} title={label} subtitle={`${x.count} ${x.count === 1 ? 'parcel' : 'parcels'}`} trailing={<span className="tnum">{rupees(x.paise)} in fares</span>} />)}
    </Group>
  )
}

function download(name: string, text: string) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' })), download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 40_000) // a phone may ask before saving: the link has to still be there
}

export default function Dashboard() {
  const { me, data, error, refresh, userId } = useApp()
  const nav = useNavigate()
  const customer = me.role === 'customer'
  const [active, setActive] = useState<number | null>(null)
  const [countFailed, setCountFailed] = useState(false)
  useEffect(() => {
    if (!customer) return
    const load = () => countLiveRiders().then((n) => { setActive(n); setCountFailed(false) }).catch(() => setCountFailed(true))
    load()
    const back = () => { if (!document.hidden) load() }
    const t = setInterval(back, 10000)
    document.addEventListener('visibilitychange', back)
    addEventListener('online', back)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', back); removeEventListener('online', back) }
  }, [customer])

  const pending = data?.requests.filter((r) => r.status === 'pending') ?? []
  const connected = data?.requests.filter((r) => r.status === 'accepted' && ['accepted', 'picked_up', 'in_transit'].includes(data.shipments.find((s) => s.id === r.shipment_id)?.status ?? '')) ?? []
  const [older, setOlder] = useState<Shipment[]>([]) // past the newest page, asked for by hand
  const [end, setEnd] = useState(false) // nothing older is left
  const [fetching, setFetching] = useState(false)
  const listed = data?.shipments ?? []
  const seen = new Set(listed.map((s) => s.id))
  const all = [...listed, ...older.filter((s) => !seen.has(s.id))]
  const shipments = all.filter((s) => (customer ? true : s.rider_id === userId))
  const [q, setQ] = useState('')
  const [which, setWhich] = useState<'all' | 'active' | 'finished'>('all')
  const [pages, setPages] = useState(1) // the list grows twenty at a time
  const [exporting, setExporting] = useState(false)
  const toast = useToast()
  // a tracking number is often typed or pasted with spaces or dashes
  const needle = q.trim(), code = normalizeAwb(q)
  const kept = which === 'all' ? shipments : shipments.filter((s) => (s.status === 'delivered' || s.status === 'cancelled') === (which === 'finished'))
  const found = needle ? kept.filter((s) => matchesWords(`${s.awb} ${s.pickup_area} ${s.drop_area} ${STATUS_LABEL[s.status]}`, needle) || (/[0-9]/.test(code) && s.awb.includes(code))) : kept
  const shown = found.slice(0, pages * 20)
  const loadOlder = async () => {
    setFetching(true)
    try {
      const next = await listShipments(all.length)
      // parcels booked meanwhile push the pages along, so a page can repeat what is already here
      const have = new Set(all.map((s) => s.id))
      setOlder((o) => [...o, ...next.filter((s) => !have.has(s.id))])
      setEnd(next.length < LISTED)
      setPages((n) => n + 1)
    } catch (e) { toast(friendly(e)) } finally { setFetching(false) }
  }
  const exportAll = async () => {
    setExporting(true)
    try { download(`kadaisi-parcels-${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}.csv`, parcelsCsv(await allShipments(userId))) }
    catch { toast('Could not make the file. Please try again.') }
    finally { setExporting(false) }
  }
  const hour = new Date().getHours()

  return (
    <Page title={`${hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'}, ${me.full_name.split(' ')[0]}`}>
      {error && <p role="alert" className="text-footnote text-[var(--red-text)]">{error} <Button small variant="secondary" onClick={refresh}>Retry</Button></p>}
      {customer ? (
        <>
          <p className="text-body text-label-2">{active == null ? (countFailed ? 'Rider count is not available right now.' : 'Checking riders…') : <><strong className="text-label"><Roll value={active} /></strong> riders active now</>}</p>
          <div className="grid grid-cols-3 gap-3">
            {[{ to: '/app/book', icon: PackagePlus, label: 'Book' }, { to: '/app/map', icon: MapIcon, label: 'Live map' }, { to: '/app/find', icon: Search, label: 'Riders' }].map(({ to, icon: Icon, label }) => (
              <Link key={to} to={to} className="card press lift flex flex-col items-center gap-2 p-4 text-subhead"><Icon strokeWidth={1.75} className="text-[var(--blue-text)]" aria-hidden />{label}</Link>
            ))}
          </div>
        </>
      ) : <><DutyCard /><RiderTotals jobs={shipments} riderId={userId} /></>}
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
          {(shipments.length > 5 || q) && <TextField label={customer ? 'Find a parcel' : 'Find a job'} placeholder="Tracking number, area or status" value={q} onChange={(e) => { setQ(e.target.value); setPages(1) }} />}
          {shipments.length > 5 && <Segmented label="Which parcels" value={which} onChange={(w) => { setWhich(w); setPages(1) }} options={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'finished', label: 'Finished' }]} />}
          {shipments.length > 0 ? (
            <>
              <Group title={customer ? 'Your parcels' : 'Your jobs'}>{shown.map((s, i) => <Item key={s.id} i={i % 20}><ShipmentRow s={s} /></Item>)}{found.length === 0 && <p className="px-4 py-4 text-subhead text-label-2">{needle ? `Nothing matches “${needle}”.` : `No ${which} ${customer ? 'parcels' : 'jobs'} yet.`}</p>}</Group>
              {found.length > shown.length && <Button variant="secondary" className="w-full" onClick={() => setPages(pages + 1)}>Show more ({shown.length} of {found.length})</Button>}
              {found.length <= shown.length && listed.length >= LISTED && !end && <Button variant="secondary" className="w-full" disabled={fetching} onClick={loadOlder}>{fetching ? 'Loading…' : customer ? 'Load older parcels' : 'Load older jobs'}</Button>}
              {customer && <Button variant="secondary" className="w-full" disabled={exporting} onClick={exportAll}><Download size={17} aria-hidden /> {exporting ? 'Preparing…' : 'Download my parcels (CSV)'}</Button>}
            </>
          ) : pending.length === 0 && (
            <Empty icon={Inbox} title={customer ? 'No parcels yet' : 'No jobs yet'} text={customer ? 'Book your first parcel to see it here.' : 'Go on duty so customers can send you requests.'}
              action={customer ? <Link to="/app/book" className={buttonClass()}>Book a parcel</Link> : <Link to="/app/map" className={buttonClass('secondary')}>Open the map</Link>} />
          )}
        </>
      )}
    </Page>
  )
}
