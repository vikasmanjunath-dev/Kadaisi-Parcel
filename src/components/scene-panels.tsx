// The right-hand panel of each story scene. Several of them fill in as the visitor scrolls.
import { KeyRound } from 'lucide-react'
import { panel } from './site-blocks'
import { VEHICLE_GUIDE } from '../content/site'
import { FLOW, STATUS_LABEL } from '../lib/domain'


export function VehiclePanel({ bare }: { bare?: boolean } = {}) {
  return (
    <ul className={`${bare ? '' : panel} rows`}>
      {VEHICLE_GUIDE.map((v) => (
        <li key={v.type} className="py-2">
          <p className="text-headline">{v.title}</p>
          <p className="text-subhead text-label-2">{v.text}</p>
        </li>
      ))}
    </ul>
  )
}

export function TrackingPanel({ bare }: { bare?: boolean } = {}) {
  return (
    <div className={bare ? '' : panel}>
      <p className="text-footnote text-label-2">Example parcel</p>
      <ol className="mt-2 space-y-2">
        {FLOW.map((s, i) => (
          <li key={s} className="flex items-center gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-fill text-footnote">{i + 1}</span>
            <span className="text-headline">{STATUS_LABEL[s]}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function CodePanel({ bare }: { bare?: boolean } = {}) {
  return (
    <div className={`${bare ? '' : panel} space-y-3 text-center`}>
      <KeyRound size={32} strokeWidth={1.75} className="mx-auto text-[var(--orange-text)]" aria-hidden />
      <p className="text-subhead text-label-2">Example delivery code</p>
      <p className="flex justify-center gap-3">
        <span className="sr-only">4 8 2 7</span>
        {['4', '8', '2', '7'].map((d, i) => (
          <span key={i} aria-hidden className={`tnum grid h-16 w-12 place-items-center rounded-control bg-fill text-title1`}>{d}</span>
        ))}
      </p>
      <p className="text-subhead">Only the person who booked can see the real code. Five wrong tries lock it.</p>
    </div>
  )
}
