import { Link } from 'react-router-dom'
import { ArrowRight, Building2, Check, Package, ShieldCheck, Truck } from 'lucide-react'
import { panel, type } from './site-blocks'
import type { Offering, Status } from '../content/services'

export function Badge({ status }: { status: Status }) {
  return status === 'live'
    ? <span className="inline-block rounded-full bg-[color-mix(in_srgb,var(--green)_18%,transparent)] px-2 py-0.5 text-caption font-semibold text-[var(--green-text)]">Available now</span>
    : <span className="inline-block rounded-full bg-[color-mix(in_srgb,var(--orange)_18%,transparent)] px-2 py-0.5 text-caption font-semibold text-[var(--orange-text)]">Planned</span>
}

export function OfferingGrid({ items }: { items: Offering[] }) {
  return (
    <ul className="cards cards-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((s) => (
        <li key={s.slug}>
          <Link to={`/services/${s.slug}`} className={`${panel} press lift block h-full`}>
            <Badge status={s.status} />
            <h3 className="mt-2 text-headline">{s.name}</h3>
            <p className="text-subhead text-label-2">{s.summary}</p>
          </Link>
        </li>
      ))}
    </ul>
  )
}
