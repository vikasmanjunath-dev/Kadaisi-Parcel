import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, ChevronDown, type LucideIcon } from 'lucide-react'
import { Roll, Segmented, Select, TextField, buttonClass } from './ui'
import type { Faq } from '../content/site'
import { APP_NAME, AREAS } from '../lib/config'
import { keepQuote } from '../lib/quote'
import { GST_NOTE, SERVICES, distanceKm, quotePaise, rupees, type Service } from '../lib/domain'
import { radioKeys } from '../lib/radio'
import { describePage } from '../lib/seo'

export const panel = 'glass rounded-card p-6 shadow-float lg:p-8'
export const eyebrowClass = 'text-size-footnote font-semibold uppercase tracking-[.14em] text-[var(--orange-text)]'
/** Apple-scale marketing type for the inner pages */
export const type = { hero: 'text-[40px] font-semibold leading-[1.06] tracking-[-0.025em] lg:text-[60px]', h2: 'text-size-title1 font-semibold leading-[1.12] tracking-[-0.02em] lg:text-[44px]', lead: 'text-size-body leading-[1.55] text-label-2 lg:text-size-title3', h3: 'text-size-title3 font-semibold leading-[1.3] tracking-[-0.01em]', text: 'text-size-subhead leading-[1.6] text-label-2 lg:text-size-callout' }
export function useTitle(title: string) { useEffect(() => { document.title = `${title} · ${APP_NAME}` }, [title]) }

export type Fact = [value: string, label: string]

/** The page header. With a headline, the page name sits above it as a label, inside the same h1, so the heading and the tab still name the page. */
export function Hero({ title, headline, lead, description, eyebrow, facts, children }: { title: string; headline?: string; lead: string; description?: string; eyebrow?: string; facts?: Fact[]; children?: ReactNode }) {
  useTitle(title)
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const before = meta?.content ?? ''
    if (meta) meta.content = describePage(description ?? lead)
    return () => { if (meta) meta.content = before }
  }, [lead, description])
  return (
    <div className={`section-head grid gap-10 mt-10 lg:mt-20 ${facts ? 'lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-end' : ''}`}>
      <div className="space-y-6">
        {eyebrow && <p className={eyebrowClass}>{eyebrow}</p>}
        {headline
          ? <h1><span className={`block ${eyebrowClass}`}>{title}</span><span className="sr-only">: </span><span className={`mt-4 block ${type.hero}`}>{headline}</span></h1>
          : <h1 className={type.hero}>{title}</h1>}
        <p className={`max-w-[38rem] ${type.lead}`}>{lead}</p>
        {children && <div className="flex flex-wrap items-center gap-3 pt-2">{children}</div>}
      </div>
      {facts && (
        <dl className="grid grid-cols-2 gap-3">
          {facts.map(([value, label]) => (
            <div key={label} className="glass flex flex-col-reverse gap-1.5 rounded-card p-5 lg:p-6">
              <dt className="text-size-subhead leading-snug text-label-2">{label}</dt>
              <dd className="tnum text-size-title1 font-semibold leading-none tracking-[-0.02em] text-[var(--orange-text)] lg:text-size-large">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

export function Block({ id, title, eyebrow, lead, children }: { id: string; title: string; eyebrow?: string; lead?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-8 lg:space-y-10">
      <div className="section-head max-w-[46rem] space-y-4">
        {eyebrow && <p className={eyebrowClass}>{eyebrow}</p>}
        <h2 id={id} className={type.h2}>{title}</h2>
        {lead && <p className={type.lead}>{lead}</p>}
      </div>
      {children}
    </section>
  )
}

/** A closing call to action: one line of why, then the buttons, on one wide glass band. */
export function CtaBand({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={`${panel} flex flex-col gap-6 !p-8 lg:flex-row lg:items-center lg:justify-between lg:!p-12`}>
      <div className="space-y-3">
        <h2 className="text-size-title1 font-semibold leading-tight tracking-[-0.02em] lg:text-size-large">{title}</h2>
        <p className={`max-w-[40rem] ${type.text}`}>{text}</p>
      </div>
      <div className="flex shrink-0 flex-wrap gap-3">{children}</div>
    </section>
  )
}

/** Short statements with a green tick, in one or two columns. */
export function Checklist({ items, title, columns = 2 }: { items: readonly ReactNode[]; title?: string; columns?: 1 | 2 | 3 }) {
  const cols = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' }[columns]
  return (
    <div className={panel}>
      {title && <h3 className={`mb-4 ${type.h3}`}>{title}</h3>}
      <ul className={`grid gap-x-8 gap-y-3 text-size-subhead leading-[1.55] lg:text-size-callout ${cols}`}>
        {items.map((x, i) => <li key={i} className="flex gap-3"><Check size={18} strokeWidth={2.25} className="mt-0.5 shrink-0 text-[var(--green-text)]" aria-hidden /><span>{x}</span></li>)}
      </ul>
    </div>
  )
}

export type Tile = { to: string; icon: LucideIcon; title: string; text: string }
/** Shortcuts as cards: icon, title, one line, and an arrow. */
export function Tiles({ items }: { items: Tile[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(({ to, icon: Icon, title, text }) => (
        <li key={to}>
          <Link to={to} className={`${panel} press lift flex h-full items-start gap-4`}>
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-btn bg-fill text-[var(--orange-text)]"><Icon size={22} strokeWidth={1.75} aria-hidden /></span>
            <span className="flex-1">
              <span className={`block ${type.h3}`}>{title}</span>
              <span className={`mt-1.5 block ${type.text}`}>{text}</span>
            </span>
            <ArrowRight size={18} className="mt-1 shrink-0 text-[var(--blue-text)]" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function Cards({ items, columns = 'md:grid-cols-2 lg:grid-cols-3' }: { items: readonly { title: string; text: string; extra?: ReactNode }[]; columns?: string }) {
  return (
    <ul className={`cards ${/lg:grid-cols-4/.test(columns) ? 'cards-4' : /lg:grid-cols-3/.test(columns) ? 'cards-3' : 'cards-2'} grid gap-5 ${columns}`}>
      {items.map((i) => (
        <li key={i.title} className={panel}>
          <h3 className={type.h3}>{i.title}</h3>
          <p className={`mt-2 ${type.text}`}>{i.text}</p>
          {i.extra}
        </li>
      ))}
    </ul>
  )
}

export function Steps({ steps }: { steps: string[][] }) {
  return (
    <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map(([title, text], i) => (
        <li key={title} className={`${panel} space-y-3`}>
          <span className="tnum grid h-10 w-10 place-items-center rounded-full bg-fill text-size-body font-semibold text-[var(--orange-text)]">{i + 1}</span>
          <h3 className={type.h3}>{title}</h3>
          <p className={type.text}>{text}</p>
        </li>
      ))}
    </ol>
  )
}

export function FaqList({ items, bare }: { items: Faq[]; bare?: boolean }) {
  return (
    <div className={`${bare ? '' : `${panel} narrow !py-0`} rows`}>
      {items.map((f) => (
        <details key={f.q} className="group">
          <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-3 text-size-body font-medium">
            <span className="flex-1">{f.q}</span>
            <ChevronDown size={20} strokeWidth={1.75} className="text-label-2 group-open:rotate-180" aria-hidden />
          </summary>
          <p className={`max-w-[48rem] pb-5 ${type.text}`}>{f.a}</p>
        </details>
      ))}
    </div>
  )
}

export function Quote({ compact, id = 'quote' }: { compact?: boolean; id?: string } = {}) {
  const [from, setFrom] = useState('T. Nagar')
  const [to, setTo] = useState('Velachery')
  const [weightText, setWeightText] = useState('1')
  const weight = Math.min(30, Math.max(0, Number(weightText) || 0))
  const [service, setService] = useState<Service>('express')
  const Heading = compact ? 'h3' : 'h2' // directly under the page title on the pricing page
  const areas = Object.keys(AREAS).map((a) => <option key={a}>{a}</option>)
  const price = quotePaise(AREAS[from], AREAS[to], weight, service) / 100
  const distance = `${(distanceKm(AREAS[from], AREAS[to]) * 1.3).toFixed(1)} km · ${SERVICES[service].eta} · GST included`
  const weightField = <TextField label="Weight (kg, up to 30)" type="number" min={0.1} max={30} step={0.1} value={weightText} onChange={(e) => setWeightText(e.target.value)} onBlur={() => setWeightText(String(weight || 1))} />
  const fromField = <Select label="Pickup area" value={from} onChange={(e) => setFrom(e.target.value)}>{areas}</Select>
  const toField = <Select label="Drop area" value={to} onChange={(e) => setTo(e.target.value)}>{areas}</Select>
  // the home page card: pick a speed card, then where and how heavy, and read the price
  if (compact) return (
    <section aria-labelledby={id} className="space-y-3">
      <Heading id={id} className="sr-only">Instant quote</Heading>
      <div role="radiogroup" aria-label="Delivery speeds" onKeyDown={radioKeys} className="grid grid-cols-3 gap-2">
        {(Object.keys(SERVICES) as Service[]).map((s) => (
          <button key={s} type="button" role="radio" aria-checked={s === service} tabIndex={s === service ? 0 : -1} onClick={() => setService(s)}
            className={`press rounded-control border-2 p-2 ${s === service ? 'border-[var(--blue)] bg-surface' : 'border-transparent bg-fill'}`}>
            <span className="block text-footnote">{SERVICES[s].label}</span>
            <span className="tnum block text-headline text-[var(--orange-text)]">{rupees(SERVICES[s].base)}+</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 text-left sm:grid-cols-3">
        {fromField}{toField}
        <div className="col-span-2 sm:col-span-1">{weightField}</div>
      </div>
      <p className="flex flex-wrap items-baseline justify-center gap-x-3" aria-live="polite">
        <span className="text-title1" data-testid="quote">₹<Roll value={price} /></span>
        <span className="text-subhead text-label-2">{distance}</span>
      </p>
    </section>
  )
  return (
    <section aria-labelledby={id} className={`${panel} narrow grid gap-4 md:grid-cols-2`}>
      <div className="space-y-3">
        <Heading id={id} className="text-title3">Instant quote</Heading>
        <div className="space-y-3">{fromField}{toField}</div>
        {weightField}
        <Segmented label="Speed" value={service} onChange={setService} options={(Object.keys(SERVICES) as Service[]).map((s) => ({ value: s, label: SERVICES[s].label }))} />
      </div>
      <div className="flex flex-col items-center justify-center gap-3 text-center" aria-live="polite">
        <div>
          <p className="text-subhead text-label-2">{distance}</p>
          <p className="text-title1" data-testid="quote">₹<Roll value={price} /></p>
        </div>
        <Link to="/signup" className={buttonClass('primary')} onClick={() => keepQuote({ from, to, weight: String(weight || 1), service })}>Book this parcel</Link>
      </div>
    </section>
  )
}

export function ServiceCards() {
  return (
    <Cards items={(Object.keys(SERVICES) as Service[]).map((s) => ({
      title: SERVICES[s].label,
      text: `Target: ${SERVICES[s].eta.toLowerCase()}. From ${rupees(SERVICES[s].base)} plus ${rupees(SERVICES[s].perKm)} per km.`,
    }))} />
  )
}

export function FareTable({ from }: { from: string }) {
  const speeds = Object.keys(SERVICES) as Service[]
  return (
    <div className={`${panel} narrow overflow-x-auto`} tabIndex={0} role="region" aria-label={`Fare table for ${from}`}>
      <table className="tnum w-full text-subhead">
        <caption className="caption-bottom pt-3 text-left text-footnote text-label-2">Fares from {from} for a 1 kg parcel, in rupees. {GST_NOTE}</caption>
        <thead><tr className="text-left text-label-2"><th scope="col" className="py-2">To</th><th scope="col" className="hidden sm:table-cell">km</th>{speeds.map((s) => <th scope="col" key={s}>{SERVICES[s].label}</th>)}</tr></thead>
        <tbody>
          {Object.keys(AREAS).filter((a) => a !== from).map((a) => (
            <tr key={a} className="border-t-[.5px] border-separator">
              <th scope="row" className="py-2 text-left font-normal">{a}</th>
              <td className="hidden sm:table-cell">{(distanceKm(AREAS[from], AREAS[a]) * 1.3).toFixed(1)}</td>
              {speeds.map((s) => <td key={s}>{rupees(quotePaise(AREAS[from], AREAS[a], 1, s))}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
