import { Link } from 'react-router-dom'
import { ArrowRight, Building2, Check, Package, ShieldCheck, Truck } from 'lucide-react'
import { panel, type } from './site-blocks'
import { GROUPS, type Offering, type Status } from '../content/services'

export function Badge({ status }: { status: Status }) {
  return status === 'live'
    ? <span className="inline-block rounded-full bg-[color-mix(in_srgb,var(--green)_18%,transparent)] px-2 py-0.5 text-caption font-semibold text-[var(--green-text)]">Available now</span>
    : <span className="inline-block rounded-full bg-[color-mix(in_srgb,var(--orange)_18%,transparent)] px-2 py-0.5 text-caption font-semibold text-[var(--orange-text)]">Planned</span>
}

const ICON = { 'Parcel delivery': Package, 'Goods transport': Truck, 'Business and supply chain': Building2, 'Add-on services': ShieldCheck } as const

/** A service as a card: what it is, what it is for, the first three things it includes, and the way to its page. */
export function OfferingGrid({ items }: { items: Offering[] }) {
  return (
    <ul className="cards cards-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s) => {
        const Icon = ICON[s.group]
        return (
          <li key={s.slug}>
            <Link to={`/services/${s.slug}`} className={`${panel} press lift flex h-full flex-col gap-4`}>
              <div className="flex items-center justify-between gap-2">
                <span className="grid h-12 w-12 place-items-center rounded-btn bg-fill text-[var(--orange-text)]"><Icon size={22} strokeWidth={1.75} aria-hidden /></span>
                <Badge status={s.status} />
              </div>
              <div>
                <h3 className={type.h3}>{s.name}</h3>
                <p className={`mt-1.5 ${type.text}`}>{s.summary}</p>
              </div>
              <ul className="space-y-2 text-size-subhead leading-snug text-label-2">
                {s.features.slice(0, 3).map((f) => <li key={f} className="flex gap-2"><Check size={14} strokeWidth={2} className="mt-0.5 shrink-0 text-[var(--green-text)]" aria-hidden />{f}</li>)}
              </ul>
              <span className="mt-auto inline-flex items-center gap-1 pt-2 text-size-subhead font-semibold text-[var(--blue-text)]">Know more <ArrowRight size={16} aria-hidden /></span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Planned services as plain rows, grouped: there is nothing to buy yet, so a name and a way in are enough. */
export function PlannedList({ items }: { items: Offering[] }) {
  return (
    <div className={`${panel} grid gap-6 sm:grid-cols-2 lg:grid-cols-3`}>
      {GROUPS.map((g) => {
        const rows = items.filter((s) => s.group === g)
        return rows.length > 0 && (
          <div key={g}>
            <h3 className="text-headline text-label-2">{g}</h3>
            <ul className="mt-2">
              {rows.map((s) => <li key={s.slug}><Link to={`/services/${s.slug}`} className="flex min-h-11 items-center justify-between gap-2 border-t border-separator text-subhead">{s.name}<ArrowRight size={16} className="shrink-0 text-[var(--blue-text)]" aria-hidden /></Link></li>)}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
