// The right-hand panel of each story scene. Several of them fill in as the visitor scrolls.
import { Check, KeyRound } from 'lucide-react'
import { panel } from './site-blocks'
import { useSceneStep } from './story'
import { VEHICLE_GUIDE } from '../content/site'
import { FLOW, STATUS_LABEL } from '../lib/domain'

const lit = (on: boolean) => `transition-all duration-300 ${on ? 'opacity-100 translate-x-0' : 'opacity-40 translate-x-3'}`

export function VehiclePanel() {
  const step = useSceneStep(VEHICLE_GUIDE.length, 0.1, 0.8)
  return (
    <ul className={`${panel} rows`}>
      {VEHICLE_GUIDE.map((v, i) => (
        <li key={v.type} className={`py-3 ${lit(i < step)}`}>
          <p className="text-headline">{v.title}</p>
          <p className="text-subhead text-label-2">{v.text}</p>
        </li>
      ))}
    </ul>
  )
}

export function TrackingPanel() {
  const step = useSceneStep(FLOW.length)
  return (
    <div className={panel}>
      <p className="text-subhead text-label-2">Example parcel</p>
      <ol className="mt-3 space-y-4">
        {FLOW.map((s, i) => (
          <li key={s} className={`flex items-center gap-4 ${lit(i < step)}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${i < step ? 'bg-green text-black' : 'bg-fill'}`}>
              {i < step ? <Check size={22} strokeWidth={2.5} aria-hidden /> : i + 1}
            </span>
            <span className="text-headline">{STATUS_LABEL[s]}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function CodePanel() {
  const step = useSceneStep(4, 0.15, 0.7)
  return (
    <div className={`${panel} space-y-4 text-center`}>
      <KeyRound size={48} strokeWidth={1.75} className="mx-auto text-[var(--orange-text)]" aria-hidden />
      <p className="text-subhead text-label-2">Example delivery code</p>
      <p className="flex justify-center gap-3">
        <span className="sr-only">4 8 2 7</span>
        {['4', '8', '2', '7'].map((d, i) => (
          <span key={i} aria-hidden className={`tnum grid h-20 w-12 min-[360px]:w-16 place-items-center rounded-card bg-fill text-title1 ${lit(i < step)}`}>{d}</span>
        ))}
      </p>
      <p className="text-subhead">Only the person who booked can see the real code. Five wrong tries lock it.</p>
    </div>
  )
}

export function DeliveredPanel() {
  const step = useSceneStep(4, 0.1, 0.75)
  const done = ['The parcel is marked delivered', 'The tracking page shows the time', 'Contact details are hidden again', 'You can block or report if anything was wrong']
  return (
    <ul className={`${panel} space-y-4`}>
      {done.map((d, i) => (
        <li key={d} className={`flex items-start gap-3 ${lit(i < step)}`}>
          <Check size={28} strokeWidth={2.5} className="mt-0.5 shrink-0 text-[var(--green-text)]" aria-hidden />
          <span>{d}</span>
        </li>
      ))}
    </ul>
  )
}
