import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, TextField, buttonClass } from '../components/ui'
import { FaqList, Quote, eyebrowClass, panel, useTitle } from '../components/site-blocks'
import { CodePanel, TrackingPanel, VehiclePanel } from '../components/scene-panels'
import { FAQ_SEND } from '../content/site'
import { slugify } from '../content/services'
import { AREAS } from '../lib/config'
import { SERVICES, rupees, type Service } from '../lib/domain'

/** The scene's own frame, lying behind the film. It shows only where the film layer is not: in full-page
 * captures, printouts, and before the film has arrived. */
const Still = ({ name }: { name: string }) => <img className="still" src={`/media/stills/${name}.webp`} alt="" loading={name === 'home' ? 'eager' : 'lazy'} decoding="async" width={1600} height={670} />

const link = 'inline-flex min-h-11 items-center font-semibold text-[var(--blue-text)]'

/**
 * One moment of the film, one idea, one main button. The panel keeps to one side so the picture stays
 * in view, and nothing on it moves by itself: only the film does.
 */
function Scene({ id, film, pan, framed, eyebrow, title, text, action, top, children }: {
  id: string; film: number; pan?: number; framed?: boolean; eyebrow: string; title: string; text: string; action: [string, string]; top?: boolean; children?: ReactNode
}) {
  const Title = top ? 'h1' : 'h2'
  return (
    <section id={id} data-film={film} data-pan={pan} data-frame={framed ? 1 : undefined} aria-labelledby={`${id}-h`} className="scene scroll-mt-16">
      <div className="scene-column">
        <Still name={id} />
        <div className={`${panel} space-y-3`}>
          <p className={eyebrowClass}>{eyebrow}</p>
          <Title id={`${id}-h`} className={top ? 'text-large' : 'text-title1'}>{title}</Title>
          <p className="text-body text-label-2">{text}</p>
          {children}
          <Link to={action[0]} className={`${buttonClass('primary')} w-full`}>{action[1]}</Link>
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  const nav = useNavigate()
  const [awb, setAwb] = useState('')
  const [error, setError] = useState('')
  useTitle('Same-day delivery in Chennai')
  const track = (e: FormEvent) => {
    e.preventDefault()
    if (!/^KP[0-9]{10}$/i.test(awb.trim())) return setError('A tracking number is KP followed by 10 digits.')
    nav(`/track/${encodeURIComponent(awb.trim().toUpperCase())}`)
  }
  return (
    <div className="home">
      <Scene id="home" film={0.75} top eyebrow="Chennai · Parcel delivery" title="Every parcel arrives. Even the last one."
        text="Same-day delivery with a fixed price, a 4-digit code at the door and private phone numbers." action={['/signup', 'Send a parcel']}>
        <form onSubmit={track} noValidate aria-label="Track a parcel" className="space-y-2">
          <TextField label="Tracking number" placeholder="KP0000000000" value={awb} error={error} autoCapitalize="characters" onChange={(e) => { setAwb(e.target.value); setError('') }} />
          <Button type="submit" variant="secondary" className="w-full">Track parcel</Button>
        </form>
      </Scene>

      <Scene id="price" film={4} pan={0.1} eyebrow="Price" title="Tell us where it is going." text="The fare is fixed before you confirm." action={['/pricing', 'Get price']}>
        <ul className="grid grid-cols-3 gap-2" aria-label="Delivery speeds">
          {(Object.keys(SERVICES) as Service[]).map((s) => (
            <li key={s} className="rounded-control bg-fill p-2 text-center">
              <p className="text-footnote">{SERVICES[s].label}</p>
              <p className="tnum text-headline text-[var(--orange-text)]">{rupees(SERVICES[s].base)}+</p>
            </li>
          ))}
        </ul>
        <Quote compact bare action={false} />
      </Scene>

      <Scene id="rider" film={10} eyebrow="Choose a rider" title="Pick who carries it." text="Riders on duty appear on a live map." action={['/signup', 'Choose rider']}>
        <VehiclePanel bare />
      </Scene>

      <Scene id="areas" film={20} eyebrow="Areas and tracking" title="Follow every turn of the night." text="Anyone with the tracking number can follow along. Names, phones and addresses stay hidden." action={['/track', 'Track']}>
        <TrackingPanel bare />
        <ul className="flex flex-wrap gap-2" aria-label="Areas we serve">
          {Object.keys(AREAS).map((a) => <li key={a}><Link to={`/areas/${slugify(a)}`} className="inline-flex min-h-11 items-center rounded-full bg-fill px-3 text-footnote">{a}</Link></li>)}
        </ul>
      </Scene>

      <Scene id="handover" film={43.4} eyebrow="Hand over and privacy" title="Four digits close the delivery."
        text="Your number is shared only after a rider accepts, and only if you allow it. It is hidden again after delivery." action={['/safety', 'How it works']}>
        <CodePanel bare />
      </Scene>

      <Scene id="questions" film={49} framed eyebrow="Questions" title="Right on time, every last parcel." text="The five things people ask first." action={['/contact', 'Contact us']}>
        <FaqList bare items={FAQ_SEND.slice(0, 5)} />
        <p className="flex flex-wrap gap-x-5">
          <Link to="/riders" className={link}>Ride with us →</Link>
          <Link to="/business" className={link}>For business →</Link>
        </p>
      </Scene>

      {/* the end card: nothing over the title */}
      <div data-film={56.25} className="end-card" aria-hidden><Still name="end" /></div>
    </div>
  )
}
