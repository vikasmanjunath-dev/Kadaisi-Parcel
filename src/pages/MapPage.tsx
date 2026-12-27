import 'leaflet/dist/leaflet.css'
import L from 'leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, useMap, useMarker } from '../components/leaflet-react'
import { List, LocateFixed, SlidersHorizontal, Users } from 'lucide-react'
import { Button, Chip, Empty, Row, Avatar, Roll, avatarGradient } from '../components/ui'
import { Sheet } from '../components/Sheet'
import { DutyCard, RequestCard, RiderCard, riderState, ShipmentRow } from '../components/domain-ui'
import { useToast } from '../components/Toast'
import { db, liveRiders, type LiveRider } from '../lib/api'
import { useApp } from '../lib/session'
import { AREAS, BOUNDS, TAGS, VEHICLES } from '../lib/config'
import { clock, cluster, distanceKm, filterRiders, initials, type RiderFilter } from '../lib/domain'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export type PinStatus = 'me' | 'connected' | 'requested' | 'none'
export function pinHtml(name: string, status: PinStatus, live: boolean, photo?: string | null) {
  const bg = photo && photo.startsWith('data:image/') ? `url('${esc(photo)}')` : avatarGradient(name)
  return `<div class="pin${live ? ' live' : ''}" style="background-image:${bg}" data-initials="${photo ? '' : esc(initials(name))}">${status === 'none' ? '' : `<span class="dot ${status}"></span>`}</div>`
}

function Pin({ lat, lng, name, status, live, photo, selected, dimmed, onSelect }: { lat: number; lng: number; name: string; status: PinStatus; live: boolean; photo?: string | null; selected: boolean; dimmed: boolean; onSelect: () => void }) {
  const icon = useMemo(() => L.divIcon({ className: 'pin-wrap', iconSize: [44, 44], iconAnchor: [22, 22], html: pinHtml(name, status, live, photo) }), [name, status, live, photo])
  const ref = useMarker(lat, lng, { icon, alt: name, zIndexOffset: selected ? 1000 : 0, onSelect })
  // declared after useMarker, so it runs once the marker (or its new icon) is on the map
  useEffect(() => {
    const el = ref.current?.getElement()
    if (!el) return
    el.setAttribute('role', 'button')
    el.setAttribute('aria-label', `${name}${status === 'none' ? '' : `, ${status === 'me' ? 'you' : status}`}`)
    el.firstElementChild?.classList.toggle('selected', selected)
    el.firstElementChild?.classList.toggle('dimmed', dimmed)
  })
  return null
}

function ClusterMarker({ lat, lng, count, onOpen }: { lat: number; lng: number; count: number; onOpen: () => void }) {
  const icon = useMemo(() => L.divIcon({ className: 'pin-wrap', iconSize: [44, 44], iconAnchor: [22, 22], html: `<div class="pin-cluster glass tnum">${count}</div>` }), [count])
  const ref = useMarker(lat, lng, { icon, alt: `${count} riders`, onSelect: onOpen })
  // a div icon has no alt text, so without this the button is announced as a bare number
  useEffect(() => { ref.current?.getElement()?.setAttribute('aria-label', `${count} riders, zoom in`) })
  return null
}

function Clustered({ riders, selected, onSelect, status }: { riders: LiveRider[]; selected?: string; onSelect: (r: LiveRider) => void; status: (id: string) => PinStatus }) {
  const map = useMap()
  const [zoom, setZoom] = useState(map.getZoom())
  useEffect(() => {
    const zoomed = () => setZoom(map.getZoom())
    map.on('zoomend', zoomed)
    return () => { map.off('zoomend', zoomed) }
  }, [map])
  const groups = useMemo(() => cluster(riders, zoom), [riders, zoom])
  return (
    <>
      {groups.map((c) => c.items.length === 1 ? (
        <Pin key={c.items[0].id} lat={c.lat} lng={c.lng} name={c.items[0].full_name} photo={c.items[0].photo} status={status(c.items[0].id)} live
          selected={selected === c.items[0].id} dimmed={!!selected && selected !== c.items[0].id} onSelect={() => onSelect(c.items[0])} />
      ) : (
        <ClusterMarker key={c.items.map((i) => i.id).join()} lat={c.lat} lng={c.lng} count={c.items.length} onOpen={() => map.setView([c.lat, c.lng], Math.min(zoom + 2, 16))} />
      ))}
    </>
  )
}

function Controls({ onFilters, filters = 0, onList, me }: { onFilters?: () => void; filters?: number; onList: () => void; me: { lat: number; lng: number } | null }) {
  const map = useMap()
  const toast = useToast()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (ref.current) L.DomEvent.disableClickPropagation(ref.current) }, [])
  const locate = () => {
    if (me) { map.setView([me.lat, me.lng], 15); return }
    if (!navigator.geolocation) { toast('Location is not available'); return }
    navigator.geolocation.getCurrentPosition((p) => map.setView([p.coords.latitude, p.coords.longitude], 15), () => toast('Location is not available'), { timeout: 10_000, maximumAge: 60_000 })
  }
  const btn = 'press glass grid h-11 w-11 place-items-center rounded-full text-label shadow-float'
  return (
    <div ref={ref} className="absolute right-3 top-[calc(12px+env(safe-area-inset-top))] z-[800] flex flex-col gap-3">
      <button type="button" className={btn} onClick={locate} aria-label="Locate me"><LocateFixed size={22} strokeWidth={1.75} /></button>
      {onFilters && <button type="button" className={btn} onClick={onFilters} aria-label={filters ? `Filters, ${filters} on` : 'Filters'}><SlidersHorizontal size={22} strokeWidth={1.75} /></button>}
      <button type="button" className={btn} onClick={onList} aria-label="List view"><List size={22} strokeWidth={1.75} /></button>
    </div>
  )
}

export default function MapPage() {
  const { me, data, duty, userId } = useApp()
  const toast = useToast()
  const customer = me.role === 'customer'
  const [riders, setRiders] = useState<LiveRider[]>([])
  const [failed, setFailed] = useState(false)
  const [seen, setSeen] = useState(0)
  const [filter, setFilter] = useState<RiderFilter>({})
  const [selected, setSelected] = useState<LiveRider | null>(null)
  const [panel, setPanel] = useState<'none' | 'filters' | 'list' | 'jobs'>('none')

  useEffect(() => {
    document.title = 'Map · Kadaisi Parcel'
    if (!customer) return
    let timer: number | undefined
    const load = () => liveRiders().then((r) => { setRiders(r); setSeen(Date.now()); setFailed(false) }).catch(() => setFailed(true))
    const soon = () => { clearTimeout(timer); timer = window.setTimeout(load, 300) }
    load()
    const ch = db.channel('presence-map').on('postgres_changes', { event: '*', schema: 'public', table: 'presence' }, soon).subscribe()
    const poll = setInterval(() => { if (!document.hidden) load() }, 8000) // also expires stale pins
    const back = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', back)
    addEventListener('online', back)
    return () => { clearTimeout(timer); clearInterval(poll); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); db.removeChannel(ch) }
  }, [customer])

  const shown = useMemo(() => filterRiders(riders, filter), [riders, filter])
  const active = Object.values(filter).filter(Boolean).length
  const status = (id: string): PinStatus => { const s = riderState(data?.requests ?? [], id).status; return s === 'accepted' ? 'connected' : s === 'pending' ? 'requested' : 'none' }
  const jobs = (data?.requests ?? []).filter((r) => r.rider_id === userId && (r.status === 'pending' || r.status === 'accepted'))
  const area = AREAS[me.area] ?? AREAS['T. Nagar']
  const away = (r: LiveRider) => distanceKm(area, r)
  const nearest = [...shown].sort((a, b) => away(a) - away(b))
  const select = (r: LiveRider) => { setPanel('none'); setSelected(r) }

  return (
    <div className="fixed inset-0 lg:top-[60px]">
      <h1 className="sr-only">Live map</h1>
      <MapContainer className="h-full w-full"
        options={{ center: [area.lat, area.lng], zoom: 13, minZoom: 11, maxZoom: 18, zoomControl: false, maxBounds: [[BOUNDS.minLat, BOUNDS.minLng], [BOUNDS.maxLat, BOUNDS.maxLng]], maxBoundsViscosity: 0.8 }}
        tiles={{ url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', className: 'tiles-muted', attribution: '&copy; OpenStreetMap contributors' }}>
        {customer && <Clustered riders={shown} selected={selected?.id} onSelect={select} status={status} />}
        {!customer && duty.position && <Pin lat={duty.position.lat} lng={duty.position.lng} name={me.full_name} photo={me.photo} status="me" live={duty.on && !duty.ghost} selected={false} dimmed={false} onSelect={() => setPanel('jobs')} />}
        {!customer && jobs.map((r) => {
          const s = data?.shipments.find((x) => x.id === r.shipment_id)
          const name = data?.people.get(r.customer_id)?.full_name ?? 'Customer'
          return s && <Pin key={r.id} lat={s.pickup_lat} lng={s.pickup_lng} name={name} status={r.status === 'accepted' ? 'connected' : 'requested'} live={false} selected={false} dimmed={false} onSelect={() => setPanel('jobs')} />
        })}
        <Controls me={duty.position} filters={active} onFilters={customer ? () => setPanel('filters') : undefined} onList={() => setPanel(customer ? 'list' : 'jobs')} />
      </MapContainer>

      <div className="pointer-events-none absolute inset-x-3 bottom-[calc(73px+env(safe-area-inset-bottom))] z-[800] mx-auto max-w-[420px]">
        <div className="pointer-events-auto">
          {customer ? (
            <p role="status" className="glass mx-auto w-fit rounded-full px-4 py-2 text-subhead font-semibold shadow-float">
              {failed ? (seen ? `Reconnecting… last updated ${clock(seen)}` : 'Reconnecting…') : !seen ? 'Looking for riders…' : <><Roll value={shown.length} /> {shown.length === 1 ? 'rider' : 'riders'} active</>}
            </p>
          ) : <div className="glass rounded-card shadow-float"><DutyCard /></div>}
        </div>
      </div>

      <Sheet open={!!selected} onClose={() => setSelected(null)} label={selected?.full_name ?? 'Rider'}>
        {selected && <RiderCard rider={selected} onBlocked={() => { setRiders((l) => l.filter((r) => r.id !== selected.id)); setSelected(null); toast('Removed from your map') }} />}
      </Sheet>
      <Sheet open={panel === 'filters'} onClose={() => setPanel('none')} label="Filters">
        <div className="space-y-4">
          <div className="flex items-center justify-between"><h2 className="text-title2">Filters</h2>{active > 0 && <button type="button" className="press inline-flex min-h-11 items-center text-body text-[var(--blue-text)]" onClick={() => setFilter({})}>Clear all</button>}</div>
          {([['Vehicle', 'vehicle', VEHICLES], ['Area', 'area', Object.keys(AREAS)], ['Speciality', 'tag', TAGS]] as const).map(([label, key, values]) => (
            <fieldset key={key}>
              <legend className="mb-2 text-footnote text-label-2">{label}</legend>
              <div className="flex flex-wrap gap-3">{values.map((v) => <Chip key={v} selected={filter[key] === v} onClick={() => setFilter({ ...filter, [key]: filter[key] === v ? '' : v })}>{v}</Chip>)}</div>
            </fieldset>
          ))}
        </div>
      </Sheet>
      <Sheet open={panel === 'list'} onClose={() => setPanel('none')} label="Active riders" initial={2}>
        <h2 className="mb-3 text-title2">Active riders</h2>
        {shown.length ? (
          <ul className="card rows overflow-hidden">{nearest.map((r) => <li key={r.id}><Row leading={<Avatar name={r.full_name} src={r.photo} />} title={r.full_name} subtitle={<><span className="capitalize">{r.vehicle_type} · {r.area}</span> · {away(r).toFixed(1)} km from {AREAS[me.area] ? me.area : 'T. Nagar'}</>} chevron onClick={() => select(r)} /></li>)}</ul>
        ) : <Empty icon={Users} title="No riders right now" text="Try again in a few minutes or clear your filters." action={active ? <Button variant="secondary" onClick={() => setFilter({})}>Clear filters</Button> : undefined} />}
      </Sheet>
      <Sheet open={panel === 'jobs'} onClose={() => setPanel('none')} label="Requests and jobs">
        <h2 className="mb-3 text-title2">Requests and jobs</h2>
        {jobs.length ? (
          <div className="card rows overflow-hidden">{jobs.map((r) => {
            if (r.status === 'pending') return <RequestCard key={r.id} request={r} />
            const s = data?.shipments.find((x) => x.id === r.shipment_id)
            return s ? <ShipmentRow key={r.id} s={s} /> : null
          })}</div>
        ) : <Empty icon={Users} title="No requests yet" text="Stay on duty to receive pickup requests." />}
      </Sheet>
    </div>
  )
}
