// Interactive pieces for the inner pages: each one answers a question the visitor came with, using the same data and fare
// formula as the booking, so nothing shown here can drift from what the product really does.
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { m, useReducedMotion } from 'framer-motion'
import { ArrowRight, Bike, Boxes, Briefcase, Cake, CarFront, Check, FileText, Gift, Package, Store, Truck, User, Van, type LucideIcon } from 'lucide-react'
import { Button, Roll, TextField, buttonClass } from './ui'
import { panel, type } from './site-blocks'
import { offering } from '../content/services'
import { EXTRA_KG_PAISE, FLOW, SERVICES, STATUS_LABEL, distanceKm, farePaise, normalizeAwb, rupees, validAwb, type Service } from '../lib/domain'
import { AREAS } from '../lib/config'
import { radioKeys } from '../lib/radio'
import { VEHICLE_GUIDE, WHAT_YOU_SEE } from '../content/site'

const SPEEDS = Object.keys(SERVICES) as Service[]
const pill = (on: boolean) => `press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-size-subhead font-medium transition-colors ${on ? 'bg-[var(--blue-solid)] text-[var(--on-accent)]' : 'bg-fill text-label hover:bg-[color-mix(in_srgb,var(--fill)_60%,var(--label)_8%)]'}`

/** A sticky bar of the page's sections; the one in view is highlighted, so a visitor can jump straight to what they need. */
export function SectionNav({ items }: { items: [id: string, label: string][] }) {
  const [active, setActive] = useState(items[0][0])
  const bar = useRef<HTMLUListElement>(null)
  const calm = useReducedMotion()
  // on a narrow screen the bar scrolls sideways: bring the current pill to the middle of it
  useEffect(() => {
    const list = bar.current, pill = list?.querySelector<HTMLElement>('[aria-current]')
    if (!list || !pill || list.scrollWidth <= list.clientWidth) return
    list.scrollTo?.({ left: list.scrollLeft + pill.getBoundingClientRect().left - list.getBoundingClientRect().left - (list.clientWidth - pill.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' })
  }, [active, calm])
  useEffect(() => {
    const seen = new Map<string, boolean>()
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => seen.set(e.target.getAttribute('data-nav') ?? '', e.isIntersecting))
      const first = items.find(([id]) => seen.get(id))
      if (first) setActive(first[0])
    }, { rootMargin: '-130px 0px -55% 0px' })
    items.forEach(([id]) => {
      const section = document.getElementById(id)?.closest('section')
      if (section) { section.setAttribute('data-nav', id); watch.observe(section) }
    })
    return () => watch.disconnect()
  }, [items])
  const go = (id: string) => document.getElementById(id)?.closest('section')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
  return (
    <nav aria-label="On this page" className="sticky top-[68px] z-20 -mb-6 lg:-mb-14">
      <ul ref={bar} className="glass inline-flex max-w-full gap-1 overflow-x-auto rounded-full p-1.5 shadow-float">
        {items.map(([id, label]) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={active === id ? 'true' : undefined} onClick={(e) => { e.preventDefault(); go(id); setActive(id) }}
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-4 text-size-subhead font-medium transition-colors ${active === id ? 'bg-[var(--label)] text-[var(--canvas,#fff)]' : 'text-label-2 hover:text-label'}`}>{label}</a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Type a tracking number, go straight to the parcel. */
export function TrackBox() {
  const nav = useNavigate()
  const [awb, setAwb] = useState('')
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!validAwb(awb)) return setError('A tracking number is KP followed by 10 digits.')
    nav(`/track/${normalizeAwb(awb)}`)
  }
  return (
    <form onSubmit={submit} noValidate aria-label="Track a parcel" className="flex w-full max-w-[34rem] items-start gap-2 max-[379px]:flex-col max-[379px]:items-stretch">
      <div className="min-w-0 flex-1 max-[379px]:flex-none"><TextField label="Tracking number" placeholder="KP0000000000" value={awb} error={error} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => { setAwb(e.target.value); setError('') }} /></div>
      <Button type="submit" className="mt-[21px] shrink-0 max-[379px]:mt-0">Track</Button>
    </form>
  )
}

type Kind = { id: string; label: string; icon: LucideIcon; slug: string; vehicle: string; tip: string }
const KINDS: Kind[] = [
  { id: 'docs', label: 'Documents', icon: FileText, slug: 'documents', vehicle: 'Two-wheeler', tip: 'Ask a rider tagged Documents. The parcel is released only against the receiver’s code.' },
  { id: 'small', label: 'A small parcel', icon: Package, slug: 'two-wheeler', vehicle: 'Two-wheeler', tip: 'Anything that fits in a carrier or backpack. Quickest through traffic.' },
  { id: 'food', label: 'Sealed food', icon: Cake, slug: 'two-wheeler', vehicle: 'Two-wheeler', tip: 'Ask a rider tagged Food safe. Packaged and sealed food only.' },
  { id: 'gift', label: 'A gift for family', icon: Gift, slug: 'personal-courier', vehicle: 'Two-wheeler', tip: 'No business account needed, and the receiver needs no account.' },
  { id: 'cartons', label: 'Several cartons', icon: Boxes, slug: 'auto', vehicle: 'Auto', tip: 'More room for cartons and awkward shapes, within 30 kg a booking.' },
  { id: 'bulky', label: 'Bulky but light', icon: Truck, slug: 'van-and-mini-truck', vehicle: 'Van or mini truck', tip: 'Flat, covered space for large items, within 30 kg a booking.' },
]
const WHEN: { id: Service; label: string }[] = [{ id: 'standard', label: 'Tomorrow is fine' }, { id: 'express', label: 'Today' }, { id: 'same_day', label: 'Within 2 hours' }]

/** Two questions, one answer: which service, vehicle and speed fit, and what the fare starts at. */
export function ServiceFinder() {
  const [kind, setKind] = useState(KINDS[0])
  const [speed, setSpeed] = useState<Service>('express')
  const s = SERVICES[speed], o = offering(kind.slug)!
  const Icon = kind.icon
  return (
    <div className={`${panel} grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-12`}>
      <div className="space-y-7">
        <fieldset>
          <legend className={`mb-3 ${type.h3}`}>1. What are you sending?</legend>
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => <button key={k.id} type="button" aria-pressed={kind.id === k.id} onClick={() => setKind(k)} className={pill(kind.id === k.id)}><k.icon size={17} strokeWidth={1.75} aria-hidden />{k.label}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <legend className={`mb-3 ${type.h3}`}>2. When should it arrive?</legend>
          <div className="flex flex-wrap gap-2">
            {WHEN.map((w) => <button key={w.id} type="button" aria-pressed={speed === w.id} onClick={() => setSpeed(w.id)} className={pill(speed === w.id)}>{w.label}</button>)}
          </div>
        </fieldset>
      </div>
      <m.div data-appear key={kind.id + speed} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
        aria-live="polite" className="flex flex-col gap-5 rounded-card bg-fill p-6 lg:p-7">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-btn bg-[var(--blue-solid)] text-[var(--on-accent)]"><Icon size={22} strokeWidth={1.75} aria-hidden /></span>
          <div><p className="text-size-footnote font-semibold uppercase tracking-[.12em] text-label-2">We suggest</p><p className={type.h3}>{o.name}, {s.label}</p></div>
        </div>
        <dl className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          {[[kind.vehicle, 'Vehicle'], [s.eta, 'Target'], [rupees(s.base), `Base, + ${rupees(s.perKm)}/km`]].map(([v, l]) => (
            <div key={l} className="flex flex-row-reverse items-center justify-between gap-3 rounded-btn bg-[var(--glass)] px-4 py-3 sm:flex-col sm:justify-center sm:gap-1 sm:px-2 sm:text-center">
              <dd className="text-right text-size-body font-semibold leading-tight sm:text-center">{v}</dd><dt className="text-size-footnote text-label-2 sm:text-size-caption">{l}</dt>
            </div>
          ))}
        </dl>
        <p className={type.text}>{kind.tip}</p>
        <div className="mt-auto flex flex-wrap gap-3">
          <Link to="/pricing#fare-explorer" className={buttonClass()}>Work out the fare</Link>
          <Link to={`/services/${kind.slug}`} className={buttonClass('secondary')}>About {o.name.toLowerCase()}</Link>
        </div>
      </m.div>
    </div>
  )
}

/** Drag distance and weight; the three speeds redraw as bars, and the chosen one is broken down line by line. */
export function FareExplorer() {
  const [km, setKm] = useState(8)
  const [kg, setKg] = useState(2)
  const [pick, setPick] = useState<Service>('express')
  const id = useId()
  const fares = SPEEDS.map((k) => farePaise(km, kg, k))
  const max = Math.max(...fares)
  const s = SERVICES[pick]
  const extra = Math.max(Math.ceil(kg) - 1, 0)
  const slider = (label: string, value: number, set: (n: number) => void, min: number, max: number, step: number, unit: string) => (
    <label className="block space-y-2">
      <span className="flex items-baseline justify-between"><span className="text-size-subhead font-medium">{label}</span><span className="tnum text-size-title2 font-semibold">{value} <span className="text-size-subhead font-normal text-label-2">{unit}</span></span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(Number(e.target.value))} className="range w-full" aria-label={label} aria-valuetext={`${value} ${unit}`} />
      <span className="flex justify-between text-size-caption text-label-2"><span>{min} {unit}</span><span>{max} {unit}</span></span>
    </label>
  )
  return (
    <div className={`${panel} grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14`}>
      <div className="space-y-7">
        {slider('Road distance', km, setKm, 1, 30, 0.5, 'km')}
        {slider('Weight', kg, setKg, 1, 30, 1, 'kg')}
        <p className="text-size-footnote leading-relaxed text-label-2">When you book, the distance is estimated from the two areas you choose. Times are targets, not guarantees.</p>
      </div>
      <div className="space-y-5">
        <div role="radiogroup" aria-label="Compare speeds" onKeyDown={radioKeys} className="space-y-3">
          {SPEEDS.map((k, i) => (
              <button key={k} type="button" role="radio" aria-checked={pick === k} tabIndex={pick === k ? 0 : -1} onClick={() => setPick(k)} aria-describedby={`${id}-${k}`}
                className={`press w-full rounded-btn p-3 text-left transition-colors ${pick === k ? 'bg-fill ring-2 ring-[var(--blue-solid)]' : 'hover:bg-fill'}`}>
                <span className="mb-2 flex items-baseline justify-between"><span className="text-size-subhead font-semibold">{SERVICES[k].label} <span id={`${id}-${k}`} className="font-normal text-label-2">· {SERVICES[k].eta}</span></span><span className="tnum text-size-title2 font-semibold">₹<Roll value={fares[i] / 100} /></span></span>
                <span className="block h-3 overflow-hidden rounded-full bg-fill">
                  {/* revealed by a clip, not resized: the page is not laid out again on every frame of the spring, and the ends stay round */}
                  <m.span className="block h-full w-full rounded-full" style={{ background: ['#8E8E93', '#F2AE3D', '#E8590C'][i] }} initial={false}
                    animate={{ clipPath: `inset(0 ${(100 - (fares[i] / max) * 100).toFixed(2)}% 0 0 round 999px)` }} transition={{ type: 'spring', stiffness: 220, damping: 30 }} />
                </span>
              </button>
          ))}
        </div>
        <dl className="rows rounded-btn bg-fill px-4 text-size-subhead">
          {[[`${s.label} base fare`, rupees(s.base)], [`${km} km at ${rupees(s.perKm)} a km`, rupees(Math.round(km * s.perKm))], [`${extra} extra kg at ${rupees(EXTRA_KG_PAISE)}`, rupees(extra * EXTRA_KG_PAISE)]].map(([a, b]) => (
            <div key={a} className="flex justify-between gap-4 py-2.5"><dt className="text-label-2">{a}</dt><dd className="tnum">{b}</dd></div>
          ))}
          <div className="flex justify-between gap-4 py-3 text-size-body font-semibold"><dt>Total for this trip<span className="block text-size-caption font-normal text-label-2">to the nearest rupee, GST included</span></dt><dd className="tnum">{rupees(farePaise(km, kg, pick))}</dd></div>
        </dl>
      </div>
    </div>
  )
}

type Audience = { id: string; label: string; icon: LucideIcon; title: string; points: string[]; slugs: string[]; cta: [string, string] }
const AUDIENCES: Audience[] = [
  { id: 'personal', label: 'Sending for myself', icon: User, title: 'Send something across town in a few taps', slugs: ['personal-courier', 'same-day', 'documents'], cta: ['/signup', 'Send a parcel'],
    points: ['No business account needed', 'The receiver needs no account', 'Phone numbers appear only after a rider accepts', 'Follow it live and hand the code to the receiver'] },
  { id: 'shop', label: 'A shop or online seller', icon: Store, title: 'Send the day’s orders from one account', slugs: ['business-parcels', 'same-day', 'next-day'], cta: ['/signup', 'Create an account'],
    points: ['Up to 20 bookings an hour', 'A tracking number for each order to share with buyers', 'Proof of handover on every order', 'All bookings and statuses on one dashboard'] },
  { id: 'office', label: 'An office', icon: Briefcase, title: 'Paperwork between branches, clients and auditors', slugs: ['documents', 'business-parcels', 'same-day'], cta: ['/signup', 'Create an account'],
    points: ['Riders tagged Documents', 'Handed over only against the receiver’s code', 'Contact details hidden from public tracking', 'Rush within 2 hours when it cannot wait'] },
  { id: 'rider', label: 'I want to deliver', icon: Bike, title: 'Earn with your own vehicle, on your own hours', slugs: ['two-wheeler', 'auto', 'van-and-mini-truck'], cta: ['/signup?role=rider', 'Sign up as a rider'],
    points: ['Switch on duty when you want work', 'Every request shows a fixed fare before you accept', 'Decline what you do not want', 'Your vehicle number is never shown to customers'] },
]

/** "I am…": one choice reshapes the panel into what fits that visitor. */
export function AudiencePicker() {
  const [at, setAt] = useState(0)
  const id = useId()
  const a = AUDIENCES[at]
  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Who you are" className="flex flex-wrap gap-2">
        {AUDIENCES.map((x, i) => (
          <button key={x.id} id={`${id}-tab-${i}`} type="button" role="tab" aria-selected={at === i} aria-controls={`${id}-panel`} tabIndex={at === i ? 0 : -1} onClick={() => setAt(i)}
            onKeyDown={(e) => { if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) { e.preventDefault(); const n = e.key === 'Home' ? 0 : e.key === 'End' ? AUDIENCES.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : AUDIENCES.length - 1)) % AUDIENCES.length; setAt(n); document.getElementById(`${id}-tab-${n}`)?.focus() } }}
            className={pill(at === i)}><x.icon size={17} strokeWidth={1.75} aria-hidden />{x.label}</button>
        ))}
      </div>
      <m.div data-appear key={a.id} id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-tab-${at}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
        className={`${panel} grid gap-8 lg:grid-cols-2 lg:gap-12`}>
        <div className="space-y-5">
          <h3 className="text-size-title1 font-semibold leading-tight tracking-[-0.02em] lg:text-size-large">{a.title}</h3>
          <ul className="space-y-3 text-size-callout">{a.points.map((p) => <li key={p} className="flex gap-3"><Check size={18} strokeWidth={2.25} className="mt-0.5 shrink-0 text-[var(--green-text)]" aria-hidden />{p}</li>)}</ul>
          <Link to={a.cta[0]} className={buttonClass()}>{a.cta[1]}</Link>
        </div>
        <div className="space-y-3">
          <p className="text-size-footnote font-semibold uppercase tracking-[.12em] text-label-2">Services that fit</p>
          {a.slugs.map((slug) => { const o = offering(slug)!; return (
            <Link key={slug} to={`/services/${slug}`} className="press lift flex items-center gap-4 rounded-btn bg-fill p-4">
              <span className="flex-1"><span className="block text-size-callout font-semibold">{o.name}</span><span className="block text-size-subhead text-label-2">{o.summary}</span></span>
              <ArrowRight size={18} className="shrink-0 text-[var(--blue-text)]" aria-hidden />
            </Link>
          ) })}
        </div>
      </m.div>
    </div>
  )
}

const VEHICLE_ICON: Record<string, LucideIcon> = { bike: Bike, auto: CarFront, van: Van, truck: Truck }
const VEHICLE_SERVICE: Record<string, string> = { bike: 'two-wheeler', auto: 'auto', van: 'van-and-mini-truck', truck: 'van-and-mini-truck' }
const EXAMPLE: Record<string, [string, string, number, Service]> = { bike: ['T. Nagar', 'Velachery', 1, 'same_day'], auto: ['Anna Nagar', 'Egmore', 12, 'express'], van: ['Adyar', 'Guindy', 20, 'express'], truck: ['Porur', 'T. Nagar', 28, 'standard'] }

/** Pick a vehicle: what it suits, and a request as a rider would see it, with the fare from the real formula. */
export function VehiclePicker() {
  const [v, setV] = useState(VEHICLE_GUIDE[0].type)
  const g = VEHICLE_GUIDE.find((x) => x.type === v)!
  const [from, to, kg, speed] = EXAMPLE[v]
  const km = Math.round(distanceKm(AREAS[from], AREAS[to]) * 1.3 * 10) / 10 // the same road estimate the booking uses
  const Icon = VEHICLE_ICON[v]
  return (
    <div className={`${panel} grid gap-8 lg:grid-cols-2 lg:gap-12`}>
      <div className="space-y-6">
        <div role="radiogroup" aria-label="Your vehicle" onKeyDown={radioKeys} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {VEHICLE_GUIDE.map((x) => { const I = VEHICLE_ICON[x.type]; return (
            <button key={x.type} type="button" role="radio" aria-checked={v === x.type} tabIndex={v === x.type ? 0 : -1} onClick={() => setV(x.type)}
              className={`press flex flex-col items-center gap-2 rounded-btn p-4 text-size-subhead font-medium transition-colors ${v === x.type ? 'bg-[var(--blue-solid)] text-[var(--on-accent)]' : 'bg-fill'}`}><I size={26} strokeWidth={1.5} aria-hidden />{x.title}</button>
          ) })}
        </div>
        <div>
          <h3 className={type.h3}>{g.title}</h3>
          <p className={`mt-2 ${type.text}`}>{g.text}</p>
          <Link to={`/services/${VEHICLE_SERVICE[v]}`} className="mt-3 inline-flex min-h-11 items-center gap-1 text-size-subhead font-semibold text-[var(--blue-text)]">What customers book <ArrowRight size={16} aria-hidden /></Link>
        </div>
      </div>
      <m.figure data-appear key={v} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25 }} className="rounded-card bg-fill p-5 lg:p-6">
        <figcaption className="mb-4 text-size-footnote font-semibold uppercase tracking-[.12em] text-label-2">Example request, as you would see it</figcaption>
        <div className="space-y-4 rounded-card bg-[var(--surface)] p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-size-subhead font-semibold"><Icon size={18} aria-hidden />{SERVICES[speed].label} · {SERVICES[speed].eta}</span>
            <span className="tnum text-size-title2 font-semibold text-[var(--orange-text)]">{rupees(farePaise(km, kg, speed))}</span>
          </div>
          <ol className="relative space-y-3 pl-6 text-size-subhead before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[var(--separator)]">
            <li className="relative"><span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full border-2 border-[var(--blue-solid)] bg-[var(--surface)]" />Pickup · <strong>{from}</strong></li>
            <li className="relative"><span className="absolute -left-6 top-1 h-3.5 w-3.5 rounded-full bg-[var(--blue-solid)]" />Drop · <strong>{to}</strong></li>
          </ol>
          <p className="text-size-subhead text-label-2">{kg} kg · about {km} km by road</p>
          <div className="grid grid-cols-2 gap-2"><span className={`${buttonClass('secondary')} pointer-events-none`} aria-hidden>Decline</span><span className={`${buttonClass()} pointer-events-none`} aria-hidden>Accept</span></div>
        </div>
        <p className="mt-3 text-size-caption text-label-2">Illustration. The fare shown is the customer’s fare from our rate card for this distance and weight.</p>
      </m.figure>
    </div>
  )
}

/** The parcel's journey: every step and what it means, readable at a glance. A highlight walks through the steps on its own
 *  until the visitor picks one. */
export function StatusTimeline() {
  const [at, setAt] = useState(0)
  const [auto, setAuto] = useState(true)
  const still = useReducedMotion()
  const list = useRef<HTMLOListElement>(null)
  const [seen, setSeen] = useState(false)
  // it walks only while on screen, so it never works out of sight
  useEffect(() => {
    const el = list.current
    if (!el) return
    const watch = new IntersectionObserver(([e]) => setSeen(e.isIntersecting))
    watch.observe(el)
    return () => watch.disconnect()
  }, [])
  useEffect(() => {
    if (!auto || still || !seen) return
    const t = setInterval(() => setAt((n) => (n + 1) % FLOW.length), 2600)
    return () => clearInterval(t)
  }, [auto, still, seen])
  return (
    <ol ref={list} onFocus={() => setAuto(false)} className={`${panel} grid gap-2 !p-3 sm:grid-cols-5 lg:!p-4`}>
      {FLOW.map((s, i) => (
        <li key={s} className="relative">
          {i > 0 && <span aria-hidden className="absolute right-1/2 top-9 hidden h-[3px] w-full -translate-y-1/2 rounded-full bg-fill sm:block"><m.span className="block h-full w-full origin-left rounded-full bg-[var(--blue-solid)]" initial={false} animate={{ scaleX: i <= at ? 1 : 0 }} transition={{ duration: 0.4 }} /></span>}
          <div onClick={() => { setAuto(false); setAt(i) }}
            className={`relative grid h-full w-full cursor-pointer grid-cols-[auto_1fr] items-start gap-x-4 gap-y-1 rounded-card p-4 text-left transition-colors sm:flex sm:flex-col sm:items-center sm:gap-3 sm:px-3 sm:pb-5 sm:text-center ${at === i ? 'bg-fill' : 'hover:bg-fill'}`}>
            <button type="button" aria-pressed={at === i} aria-label={`Step ${i + 1}: ${STATUS_LABEL[s]}`} onClick={(e) => { e.stopPropagation(); setAuto(false); setAt(i) }}
              className={`row-span-2 grid h-10 w-10 place-items-center rounded-full text-size-subhead font-semibold transition-colors ${i <= at ? 'bg-[var(--blue-solid)] text-[var(--on-accent)]' : 'bg-[var(--surface)] text-label-2 ring-1 ring-[var(--separator)]'} ${at === i ? 'ring-4 ring-[color-mix(in_srgb,var(--blue-solid)_35%,transparent)]' : ''}`}>{i < at ? <Check size={18} strokeWidth={2.5} aria-hidden /> : i + 1}</button>
            <h3 className="self-center text-size-callout font-semibold">{STATUS_LABEL[s]}</h3>
            <p className={`col-start-2 text-size-subhead leading-relaxed ${at === i ? 'text-label' : 'text-label-2'}`}>{WHAT_YOU_SEE[s]}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
