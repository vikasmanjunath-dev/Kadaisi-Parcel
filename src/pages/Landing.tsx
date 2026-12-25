import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, TextField, buttonClass } from '../components/ui'
import { FaqList, Quote, eyebrowClass, panel, useTitle } from '../components/site-blocks'
import { CodePanel, TrackingPanel, VehiclePanel } from '../components/scene-panels'
import { AreasBeat, HomeBeat, PriceBeat, PrivacyBeat, RiderBeat, WhoBeat } from '../components/scene-beats'
import { FAQ_SEND } from '../content/site'
import { slugify } from '../content/services'
import { AREAS } from '../lib/config'
import { normalizeAwb, validAwb } from '../lib/domain'

/** The scene's own frame, lying behind the film. It shows only where the film layer is not: in full-page
 * captures, printouts, and before the film has arrived. */
const Still = ({ name }: { name: string }) => <img className="still" src={`/media/stills/${name}.webp`} alt="" loading={name === 'home' ? 'eager' : 'lazy'} decoding="async" width={1600} height={670} />

const link = 'inline-flex min-h-11 items-center font-semibold text-[var(--blue-text)]'

/**
 * One moment of the film, one idea, one main button, centred over the picture. Nothing on the card
 * moves by itself: only the film does.
 */
function Scene({ id, film, eyebrow, title, text, action, top, beat, children }: {
  id: string; film: number; eyebrow: string; title: string; text: string; action: [string, string]; top?: boolean; beat?: ReactNode; children?: ReactNode
}) {
  // shown only with the 3D road (see index.css)
  const hint = top && <p className="road-hint justify-center text-footnote text-label-2">Scroll to step into the night ↓</p>
  const Title = top ? 'h1' : 'h2'
  return (
    <section id={id} data-film={film} data-still={id} aria-labelledby={`${id}-h`} className="scene scroll-mt-16">
      <div className="scene-column">
        <Still name={id} />
        <div className={`${panel} space-y-4 text-center`}>
          <p><span className={`${eyebrowClass} inline-block rounded-full bg-fill px-3 py-1 max-[379px]:!tracking-normal`}>{eyebrow}</span></p>
          <Title id={`${id}-h`} className={`text-balance ${top ? 'text-large' : 'text-title1'}`}>{title}</Title>
          <p className="mx-auto max-w-[46ch] text-balance text-body text-label-2">{text}</p>
          {children}
          <p className="flex justify-center"><Link to={action[0]} className={`${buttonClass('primary')} w-full sm:w-auto sm:min-w-[240px]`}>{action[1]}</Link></p>
          {hint}
        </div>
      </div>
      {beat}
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
    if (!validAwb(awb)) return setError('A tracking number is KP followed by 10 digits.')
    nav(`/track/${normalizeAwb(awb)}`)
  }
  return (
    <div className="home">
      <Scene id="home" film={0.75} top eyebrow="Chennai · Parcel delivery" title="Every parcel arrives. Even the last one."
        text="Same-day delivery with a fixed price, a 4-digit code at the door and private phone numbers." action={['/signup', 'Send a parcel']} beat={<HomeBeat />}>
        <form onSubmit={track} noValidate aria-label="Track a parcel" className="mx-auto flex max-w-[440px] items-start gap-2 text-left max-[379px]:flex-col max-[379px]:items-stretch">
          <div className="min-w-0 flex-1 max-[379px]:flex-none"><TextField label="Tracking number" placeholder="KP0000000000" value={awb} error={error} autoCapitalize="characters" autoComplete="off" spellCheck={false} onChange={(e) => { setAwb(e.target.value); setError('') }} /></div>
          <Button type="submit" variant="secondary" className="mt-[21px] shrink-0 max-[379px]:mt-0">Track parcel</Button>
        </form>
      </Scene>

      <Scene id="price" film={4} eyebrow="Price" title="Tell us where it is going." text="The fare is fixed before you confirm." action={['/pricing', 'Get price']} beat={<PriceBeat />}>
        <Quote compact />
      </Scene>

      <Scene id="rider" film={10} eyebrow="Choose a rider" title="Pick who carries it." text="Riders on duty appear on a live map." action={['/signup', 'Choose rider']} beat={<RiderBeat />}>
        <VehiclePanel />
      </Scene>

      <Scene id="areas" film={20} eyebrow="Areas and tracking" title="Follow every turn of the night." text="Anyone with the tracking number can follow along. Names, phones and addresses stay hidden." action={['/track', 'Track']} beat={<AreasBeat />}>
        <TrackingPanel />
        <ul className="flex flex-wrap justify-center gap-2" aria-label="Areas we serve">
          {Object.keys(AREAS).map((a) => <li key={a}><Link to={`/areas/${slugify(a)}`} className="inline-flex min-h-11 items-center rounded-full bg-fill px-3 text-footnote">{a}</Link></li>)}
        </ul>
      </Scene>

      <Scene id="handover" film={43.4} eyebrow="Hand over and privacy" title="Four digits close the delivery."
        text="Your number is shared only after a rider accepts, and only if you allow it. It is hidden again after delivery." action={['/how-it-works', 'How it works']} beat={<PrivacyBeat />}>
        <CodePanel />
      </Scene>

      <Scene id="questions" film={49} eyebrow="Questions" title="Right on time, every last parcel." text="The five things people ask first." action={['/contact', 'Contact us']} beat={<WhoBeat />}>
        <div className="text-left"><FaqList bare items={FAQ_SEND.slice(0, 5)} /></div>
        <p className="flex flex-wrap justify-center gap-x-6">
          <Link to="/riders" className={link}>Ride with us →</Link>
          <Link to="/business" className={link}>For business →</Link>
        </p>
      </Scene>

      {/* the end card: nothing over the title */}
      <div data-film={56.25} data-still="end" className="end-card" aria-hidden><Still name="end" /></div>
    </div>
  )
}
