import { useEffect, useState } from 'react'
import { SearchX, Star } from 'lucide-react'
import { Avatar, Button, Chip, Empty, Item, Loading, Page, Row, Select, TextField } from '../components/ui'
import { Sheet } from '../components/Sheet'
import { RiderCard, ShipmentRow, riderState } from '../components/domain-ui'
import { listRiders, liveRiders, type Profile } from '../lib/api'
import { favouriteIds, toggleFavourite } from '../lib/favourites'
import { useApp } from '../lib/session'
import { friendly } from '../lib/errors'
import { AREAS, TAGS, VEHICLES } from '../lib/config'
import { STATUS_LABEL, filterRiders, matchesWords, normalizeAwb, type RiderFilter } from '../lib/domain'

export default function Find() {
  const { me } = useApp()
  return me.role === 'customer' ? <Riders /> : <Jobs />
}

function Riders() {
  const { data } = useApp()
  const [riders, setRiders] = useState<Profile[] | null>(null)
  const [error, setError] = useState('')
  const [f, setF] = useState<RiderFilter>({})
  const [open, setOpen] = useState<Profile | null>(null)
  const [live, setLive] = useState<ReadonlySet<string>>(new Set())
  const load = () => {
    setError('')
    listRiders().then(setRiders).catch((e) => setError(friendly(e)))
    liveRiders().then((l) => setLive(new Set(l.map((r) => r.id)))).catch(() => {})
  }
  useEffect(load, [])
  useEffect(() => {
    const back = () => { if (!document.hidden) liveRiders().then((l) => setLive(new Set(l.map((r) => r.id)))).catch(() => {}) }
    document.addEventListener('visibilitychange', back)
    addEventListener('online', back)
    return () => { document.removeEventListener('visibilitychange', back); removeEventListener('online', back) }
  }, [])
  const [starred, setStarred] = useState(favouriteIds)
  const rank = (id: string) => (starred.has(id) ? 2 : 0) + (live.has(id) ? 1 : 0)
  const [only, setOnly] = useState(false)
  const shown = filterRiders(riders ?? [], f).filter((r) => !only || !starred.size || starred.has(r.id)).sort((a, b) => rank(b.id) - rank(a.id))
  const label = { none: 'Connect', pending: 'Requested', accepted: 'Connected', declined: 'Declined', cancelled: 'Connect', completed: 'Connect' }
  return (
    <Page title="Find riders">
      <div className="space-y-3">
        <TextField label="Search" type="search" placeholder="Name, area, vehicle or tag" value={f.q ?? ''} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <Select label="Vehicle" value={f.vehicle ?? ''} onChange={(e) => setF({ ...f, vehicle: e.target.value })}><option value="">Any</option>{VEHICLES.map((v) => <option key={v} value={v}>{v[0].toUpperCase() + v.slice(1)}</option>)}</Select>
          <Select label="Area" value={f.area ?? ''} onChange={(e) => setF({ ...f, area: e.target.value })}><option value="">Any</option>{Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)}</Select>
        </div>
        <div className="flex gap-2 overflow-x-auto py-1" role="group" aria-label="Tags">
          {starred.size > 0 && <Chip selected={only} onClick={() => setOnly(!only)}>Starred</Chip>}
          {TAGS.map((t) => <Chip key={t} selected={f.tag === t} onClick={() => setF({ ...f, tag: f.tag === t ? '' : t })}>{t}</Chip>)}
        </div>
      </div>
      <p role="status" className="sr-only">{riders ? (shown.length === 1 ? '1 rider' : shown.length ? `${shown.length} riders` : 'No riders') : ''}</p>
      {error ? <Empty icon={SearchX} title="Couldn't load riders" text={error} action={<Button onClick={load}>Try again</Button>} />
        : !riders ? <Loading rows={6} />
        : shown.length === 0 ? (riders.length === 0
          ? <Empty icon={SearchX} title="No riders yet" text="Riders appear here as they sign up." />
          : <Empty icon={SearchX} title="No riders match" text="Try fewer filters." action={<Button variant="secondary" onClick={() => setF({})}>Clear filters</Button>} />)
        : (
          <ul className="card rows overflow-hidden" aria-label="Riders">
            {shown.map((r, i) => {
              const s = riderState(data?.requests ?? [], r.id).status
              return (
                <li key={r.id}><Item i={i}>
                  <Row leading={<Avatar name={r.full_name} src={r.photo} />} title={r.full_name} subtitle={<><span className="capitalize">{r.vehicle_type} · {r.area}</span>{live.has(r.id) && <span className="text-[var(--green-text)]"> · On duty now</span>}</>}
                    trailing={<span className="flex flex-col-reverse items-end min-[400px]:flex-row min-[400px]:items-center"><button type="button" aria-pressed={starred.has(r.id)} aria-label={`Favourite ${r.full_name}`} onClick={() => setStarred(toggleFavourite(r.id))} className="press grid h-11 w-11 place-items-center rounded-full"><Star size={18} aria-hidden className={starred.has(r.id) ? 'fill-[var(--orange)] text-[var(--orange)]' : 'text-label-3'} /></button><Button small variant={s === 'accepted' || s === 'pending' ? 'success' : 'secondary'} onClick={() => setOpen(r)} aria-label={`${label[s]}: ${r.full_name}`}>{label[s]}</Button></span>} />
                </Item></li>
              )
            })}
          </ul>
        )}
      <Sheet open={!!open} onClose={() => setOpen(null)} label={open?.full_name ?? 'Rider'}>
        {open && <RiderCard rider={open} onBlocked={() => { setOpen(null); load() }} />}
      </Sheet>
    </Page>
  )
}

function Jobs() {
  const { data, userId } = useApp()
  const [q, setQ] = useState('')
  const words = q.trim(), awb = normalizeAwb(q).toLowerCase()
  const jobs = (data?.shipments ?? []).filter((s) => s.rider_id === userId && (!words || matchesWords([s.awb, s.pickup_area, s.drop_area, STATUS_LABEL[s.status]].join(' '), words) || (awb && s.awb.toLowerCase().includes(awb))))
  return (
    <Page title="Find jobs">
      <TextField label="Search" type="search" placeholder="Tracking number, area or status" value={q} onChange={(e) => setQ(e.target.value)} />
      {!data ? <Loading /> : jobs.length ? <div className="card rows overflow-hidden">{jobs.map((s) => <ShipmentRow key={s.id} s={s} />)}</div>
        : <Empty icon={SearchX} title="No jobs found" text={q.trim() ? 'No job matches that search.' : 'Jobs you accept appear here.'} action={q.trim() ? <Button variant="secondary" onClick={() => setQ('')}>Clear search</Button> : undefined} />}
    </Page>
  )
}
