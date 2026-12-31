import { useEffect, useLayoutEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useNavigationType, useParams } from 'react-router-dom'
import { PackageSearch } from 'lucide-react'
import { Button, CopyButton, Empty, Loading, Page, TextField, buttonClass } from '../components/ui'
import { OFFLINE, OFFLINE_MESSAGE } from '../lib/errors'
import Timeline from '../components/Timeline'
import { ShareTracking } from '../components/shipment-actions'
import type { Tracking } from '../lib/api'
import { trackParcel } from '../lib/publicApi'
import { forgetAwbs, recentAwbs, recentStatus, rememberAwb } from '../lib/recent'
import { SERVICES, STATUS_LABEL, clock, awbFromText, normalizeAwb, tookText, validAwb } from '../lib/domain'

export default function Track() {
  const { awb } = useParams()
  const nav = useNavigate()
  // arriving from a scrolled page starts at the top; back and forward keep the reader's place
  const arrived = useNavigationType()
  useLayoutEffect(() => { if (arrived !== 'POP') window.scrollTo(0, 0) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [typed, setCode] = useState(awb ?? '')
  const [invalid, setInvalid] = useState('')
  const [state, setState] = useState<{ loading: boolean; data: Tracking | null; error: string; at?: number; stale?: boolean }>({ loading: false, data: null, error: '' })
  const [tick, setTick] = useState(0)

  // one address and one description for the page, whichever parcel number it was opened with; restored on leaving
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const was = meta?.content ?? ''
    if (meta) meta.content = 'Track a Kadaisi Parcel delivery in Chennai. Enter the tracking number to see where the parcel is, and when it will arrive.'
    const link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' }))
    link.href = 'https://kadaisi-parcel.vercel.app/track'
    return () => { if (meta) meta.content = was; link.remove() }
  }, [])

  // back and forward change the number in the address: the box follows it
  useEffect(() => { setCode(awb ?? ''); setInvalid('') }, [awb])

  useEffect(() => {
    if (!awb) return
    // a number that cannot exist is answered here: no lookup, and no "could not reach the server" for an address typed by hand
    if (!validAwb(awb)) { setState({ loading: false, data: null, error: '' }); return }
    let live = true, final = false
    const load = () => trackParcel(awb)
      .then((data) => { if (!live) return; final = data?.status === 'delivered' || data?.status === 'cancelled'; setState({ loading: false, data, error: '', at: Date.now() }) })
      .catch((e: Error) => live && setState((s) => (s.data ? { ...s, stale: true } : { loading: false, data: null, error: OFFLINE.test(e.message) ? OFFLINE_MESSAGE : 'We could not reach the server.' })))
    setState({ loading: true, data: null, error: '' })
    load()
    // refreshed every 10 s while someone is looking, and at once when they come back
    const back = () => { if (!document.hidden && !final) load() }
    const t = setInterval(back, 10000)
    document.addEventListener('visibilitychange', back)
    addEventListener('online', back)
    return () => { live = false; clearInterval(t); document.removeEventListener('visibilitychange', back); removeEventListener('online', back) }
  }, [awb, tick])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const code = awbFromText(typed)
    if (!validAwb(code)) return setInvalid('A tracking number is KP followed by 10 digits.')
    if (normalizeAwb(code) === normalizeAwb(awb ?? '')) return setTick((t) => t + 1)
    nav(`/track/${normalizeAwb(code)}`)
  }
  const d = state.data
  const [recent, setRecent] = useState(recentAwbs)
  useEffect(() => { if (d) { rememberAwb(d.awb, d.status); setRecent(recentAwbs()) } }, [d])
  useEffect(() => { document.title = `${d ? `${d.awb} · ${STATUS_LABEL[d.status]}` : 'Track'} · Kadaisi Parcel` }, [d])
  return (
    <Page title="Track" gate>
      <form onSubmit={submit} noValidate className="space-y-3">
        <TextField label="Tracking number" value={typed} error={invalid} onChange={(e) => { setCode(e.target.value); setInvalid('') }} placeholder="KP0000000000" autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} />
        <Button type="submit" className="w-full">Track</Button>
        {!awb && <p className="text-footnote text-label-2">The number is KP followed by 10 digits. Names, phones and addresses are never shown here. <Link className="underline" to="/how-it-works">How tracking works</Link></p>}
      </form>
      {!awb && recent.length > 0 && (
        <section aria-labelledby="recent-parcels">
          <div className="flex items-center justify-between">
            <h2 id="recent-parcels" className="text-headline">Looked up on this device</h2>
            <span className="sr-only">Status is as of the last look.</span>
            <button type="button" className="press inline-flex min-h-11 items-center text-subhead text-[var(--blue-text)]" onClick={() => { forgetAwbs(); setRecent([]) }}>Clear</button>
          </div>
          <ul className="rows">{recent.map((n) => <li key={n}><Link to={`/track/${n}`} className="tnum flex min-h-11 items-center justify-between gap-3 text-body">{n}{STATUS_LABEL[recentStatus(n) as keyof typeof STATUS_LABEL] && <span className="text-subhead text-label-2">{STATUS_LABEL[recentStatus(n) as keyof typeof STATUS_LABEL]}</span>}</Link></li>)}</ul>
        </section>
      )}
      {state.loading && <Loading />}
      {state.error && <Empty icon={PackageSearch} title="Something went wrong" text={state.error} action={<Button onClick={() => setTick(tick + 1)}>Try again</Button>} />}
      {awb && !state.loading && !state.error && !d && <Empty icon={PackageSearch} title="Not found" text="Check the tracking number and try again." action={<Link to="/" className={buttonClass('secondary')}>Back home</Link>} />}
      {d && (
        <section className="card space-y-4 p-4" aria-live="polite">
          <div>
            <p className="tnum flex flex-wrap items-center gap-1 text-footnote text-label-2"><span>{d.awb} · {SERVICES[d.service].label}</span><CopyButton value={d.awb} what="Tracking number" /></p>
            <h2 className="text-title2">{STATUS_LABEL[d.status]}</h2>
            <p className="text-subhead text-label-2">{d.pickup_area} → {d.drop_area}</p>
          </div>
          <Timeline events={d.events} status={d.status} />
          {d.status === 'delivered' && tookText(d.events) && <p className="text-subhead text-label-2">Delivered in {tookText(d.events)}</p>}
          {['picked_up', 'in_transit'].includes(d.status) && <p className="rounded-btn bg-fill p-3 text-subhead">Receiving this parcel? Keep the 4-digit code from the sender ready, and give it to the rider only when the parcel is in your hands.</p>}
          <ShareTracking awb={d.awb} />
        </section>
      )}
      {/* outside the live region above, so a new time is not read out on every refresh */}
      {d && state.at && <p className="text-center text-footnote text-label-2">{state.stale ? 'Could not refresh. Status as of' : 'Status as of'} <time dateTime={new Date(state.at).toISOString()}>{clock(state.at)}</time></p>}
    </Page>
  )
}
