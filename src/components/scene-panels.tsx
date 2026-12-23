// What sits inside each home scene's card.
import { KeyRound } from 'lucide-react'
import { VEHICLE_GUIDE } from '../content/site'
import { FLOW, STATUS_LABEL } from '../lib/domain'

export function VehiclePanel() {
  return (
    <ul className="vehicle-panel grid gap-3 text-left sm:grid-cols-2">
      {VEHICLE_GUIDE.map((v) => (
        <li key={v.type} className="rounded-control bg-fill p-3">
          <p className="text-headline">{v.title}</p>
          <p className="text-subhead text-label-2">{v.text}</p>
        </li>
      ))}
    </ul>
  )
}

export function TrackingPanel() {
  return (
    <div className="tracking-panel">
      <p className="text-footnote text-label-2">Example parcel</p>
      <ol className="mt-2 grid grid-cols-5 gap-1">
        {FLOW.map((s, i) => (
          <li key={s} className="flex flex-col items-center gap-1.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-fill text-footnote">{i + 1}</span>
            <span className="text-footnote">{STATUS_LABEL[s]}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function CodePanel() {
  return (
    <div className="space-y-3">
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
