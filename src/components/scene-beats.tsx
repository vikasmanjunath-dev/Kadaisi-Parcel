import { Link } from 'react-router-dom'
import { eyebrowClass, panel } from './site-blocks'
import { SAFETY, SEND_STEPS, SOLUTIONS, VEHICLE_GUIDE, WHAT_YOU_SEE } from '../content/site'
import { SERVICES, rupees, type Service } from '../lib/domain'

type Row = readonly string[]
const more = 'inline-flex min-h-11 items-center font-semibold text-[var(--blue-text)]'

/**
 * A second card in a scene's long stretch of road: what the picture is about, in facts the site already states
 * elsewhere (nothing is invented here). It stands to one side so the picture's subject stays clear.
 */
function Beat({ side, eyebrow, title, rows, note, to }: { side: 'left' | 'right'; eyebrow: string; title: string; rows: readonly Row[]; note?: string; to: [string, string] }) {
  return (
    <div className={`scene-beat scene-beat-${side}`}>
      <div className={`${panel} space-y-3 text-left max-sm:space-y-2 max-sm:p-4`}>
        <p><span className={`${eyebrowClass} inline-block rounded-full bg-fill px-3 py-1`}>{eyebrow}</span></p>
        <h2 className="text-balance text-title2 max-sm:text-headline">{title}</h2>
        <ol className="space-y-3 max-sm:space-y-1.5">
          {rows.map(([head, text], i) => (
            <li key={head} className="flex gap-3 max-sm:gap-2">
              <span aria-hidden className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-fill text-footnote font-semibold">{i + 1}</span>
              <div><p className="text-callout font-semibold max-sm:text-subhead max-sm:font-semibold">{head}</p><p className="text-subhead text-label-2 max-sm:text-footnote">{text}</p></div>
            </li>
          ))}
        </ol>
        {note && <p className="text-footnote text-label-2">{note}</p>}
        <p><Link to={to[0]} className={more}>{to[1]} →</Link></p>
      </div>
    </div>
  )
}

const speeds = (['standard', 'express', 'same_day'] as Service[]).map((k): Row => [`${SERVICES[k].label}: ${SERVICES[k].eta}`, `From ${rupees(SERVICES[k].base)} plus ${rupees(SERVICES[k].perKm)} a km.`])
const journey = [['Booked', 'booked'], ['Rider assigned', 'accepted'], ['Picked up', 'picked_up'], ['On the way', 'in_transit'], ['Delivered', 'delivered']] as const

export const HomeBeat = () => <Beat side="left" eyebrow="How a booking works" title="Four steps from counter to door." rows={SEND_STEPS} to={['/how-it-works', 'Read How it works']} />
export const PriceBeat = () => <Beat side="right" eyebrow="Speeds and fares" title="Pick a speed. The fare is fixed." rows={speeds} note="Times are targets, not guarantees." to={['/pricing', 'See all fares']} />
export const RiderBeat = () => <Beat side="left" eyebrow="Vehicles" title="The right vehicle for what you send." rows={VEHICLE_GUIDE.map((v): Row => [v.title, v.text])} to={['/services', 'All services']} />
export const AreasBeat = () => <Beat side="right" eyebrow="What you can follow" title="Five steps, each with a plain meaning." rows={journey.map(([label, key]): Row => [label, WHAT_YOU_SEE[key]])} to={['/areas', 'Areas we serve']} />
export const PrivacyBeat = () => <Beat side="left" eyebrow="Staying safe" title="What we do, and never do." rows={SAFETY.map((s): Row => [s.heading, s.body])} to={['/safety', 'Read the safety guide']} />
export const WhoBeat = () => <Beat side="right" eyebrow="Who it is for" title="Made for the city's everyday sends." rows={SOLUTIONS.map((s): Row => [s.title, s.text])} to={['/business', 'For business']} />
