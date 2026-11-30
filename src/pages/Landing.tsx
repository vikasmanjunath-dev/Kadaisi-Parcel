import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Segmented, TextField, buttonClass } from '../components/ui'
import { Block, Cards, FaqList, FareTable, Quote, Steps, eyebrowClass, panel, useTitle } from '../components/site-blocks'
import { Badge, OfferingGrid } from '../components/offerings'
import EnquiryForm from '../components/EnquiryForm'
import { Chapter, SceneDots, Walk } from '../components/story'
import { CodePanel, DeliveredPanel, TrackingPanel, VehiclePanel } from '../components/scene-panels'
import { CANNOT_SEND, CAN_SEND, FAQ_MORE, FAQ_SEND, FEATURES, RIDE_STEPS, SAFETY, SOLUTIONS } from '../content/site'
import { GROUPS, OFFERINGS, slugify } from '../content/services'
import { GUIDES, INDUSTRIES, PARTNERS } from '../content/library'
import { AREAS, VEHICLES } from '../lib/config'
import { SERVICES, quotePaise, rupees, type Service } from '../lib/domain'

const SCENES = [
  { id: 'book', label: 'Book' }, { id: 'rider', label: 'Choose a rider' }, { id: 'road', label: 'On the road' },
  { id: 'handover', label: 'Hand over' }, { id: 'delivered', label: 'Delivered' },
]
const GROUP_LEAD: Record<(typeof GROUPS)[number], string> = {
  'Parcel delivery': 'Documents, gifts and shop orders across Chennai, today or tomorrow.',
  'Goods transport': 'Autos, vans and mini trucks for bulkier parcels now, with heavier and longer-distance moves planned.',
  'Business and supply chain': 'Send your daily orders from one account today. Bigger operations tools are on our list.',
  'Add-on services': 'Extras we plan to add. None of these can be booked yet.',
}
const link = 'inline-flex min-h-11 items-center font-bold text-[var(--blue-text)]'
const lowestFare = (area: string) => rupees(Math.min(...Object.keys(AREAS).filter((b) => b !== area).map((b) => quotePaise(AREAS[area], AREAS[b], 1, 'standard'))))

export default function Landing() {
  const nav = useNavigate()
  const [awb, setAwb] = useState('')
  const [error, setError] = useState('')
  const [tool, setTool] = useState<'track' | 'price'>('track')
  useTitle('Same-day delivery in Chennai')
  const track = (e: FormEvent) => {
    e.preventDefault()
    if (!/^KP[0-9]{10}$/i.test(awb.trim())) return setError('A tracking number is KP followed by 10 digits.')
    nav(`/track/${encodeURIComponent(awb.trim().toUpperCase())}`)
  }
  return (
    <>
      <SceneDots scenes={SCENES} />
      <section data-film={0.75} className="flex min-h-[calc(100svh-60px)] flex-col justify-center gap-4 py-5">
        <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr] lg:items-stretch">
          <div className="section-head hero-open flex flex-col justify-center gap-5">
            <p className={eyebrowClass}>Chennai · Parcel delivery</p>
            <h1 className="hero-title text-large">Every parcel arrives. <br className="hidden sm:block" />Even the last one.</h1>
            <p className="text-body">Same-day delivery with riders you can see, live tracking and a <span className="whitespace-nowrap">4-digit</span> code at the door.</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/signup" className={buttonClass('primary')}>Send a parcel</Link>
              <Link to="/riders" className={buttonClass('secondary')}>Ride with us</Link>
              <Link to="/world" className={buttonClass('secondary')}>Explore in 3D</Link>
            </div>
          </div>
          {/* the two things people come for, one click apart, as courier sites do it */}
          <div className={`${panel} flex flex-col justify-center gap-4`}>
            <Segmented label="Quick tools" value={tool} onChange={setTool} options={[{ value: 'track', label: 'Track' }, { value: 'price', label: 'Check price' }]} />
            {tool === 'track' ? (
              <form onSubmit={track} noValidate className="flex flex-col gap-4" aria-label="Track a parcel">
                <h2 className="text-title3">Track a parcel</h2>
                <TextField label="Tracking number" placeholder="KP0000000000" value={awb} error={error} autoCapitalize="characters" onChange={(e) => { setAwb(e.target.value); setError('') }} />
                <Button type="submit" className="w-full">Track</Button>
                <p className="text-subhead text-label-2">No account needed. The number is KP followed by 10 digits.</p>
              </form>
            ) : <Quote compact bare id="hero-quote" />}
          </div>
        </div>
        <ul className="grid gap-4 sm:grid-cols-3" aria-label="Delivery speeds">
          {(Object.keys(SERVICES) as Service[]).map((s) => (
            <li key={s} className={panel}>
              <p className="text-headline">{SERVICES[s].label}</p>
              <p className="tnum text-title3 text-[var(--orange-text)]">from {rupees(SERVICES[s].base)}</p>
              <p className="text-subhead text-label-2">{SERVICES[s].eta}</p>
            </li>
          ))}
        </ul>
      </section>

      <Chapter n={1} total={SCENES.length} id="book" film={4} label="Book" title="Tell us where it is going."
        text="Pick two areas, a weight and a speed. The fare is fixed before you confirm, and you get a tracking number."
        actions={<><Link to="/signup" className={buttonClass('primary')}>Send a parcel</Link></>}>
        <Quote compact />
      </Chapter>

      <Walk>
        <Block id="price" eyebrow="Pricing" title="Fares across the city" lead="Sample 1 kg fares. The total you see when booking is the total you pay, in person.">
          <FareTable from="T. Nagar" />
          <Link to="/pricing" className={`${buttonClass('secondary')} glass`}>Full rate card</Link>
        </Block>
      </Walk>

      <Walk>
        <Block id="home-parcel-delivery" eyebrow="Services" title="Parcel delivery" lead={GROUP_LEAD['Parcel delivery']}>
          <OfferingGrid items={OFFERINGS.filter((s) => s.group === 'Parcel delivery')} />
        </Block>
      </Walk>

      <Walk>
        <Block id="send" eyebrow="Before you book" title="What you can and cannot send">
          <div className="grid gap-3 lg:grid-cols-2">
            <div className={panel}>
              <h3 className="text-headline text-[var(--green-text)]">Usually fine</h3>
              <ul className="mt-2 space-y-2">{CAN_SEND.map((c) => <li key={c}>✓ {c}</li>)}</ul>
            </div>
            <div className={panel}>
              <h3 className="text-headline text-[var(--red-text)]">Not accepted</h3>
              <ul className="mt-2 space-y-2">{CANNOT_SEND.map((c) => <li key={c.group}>✕ {c.group}</li>)}</ul>
              <Link to="/prohibited-items" className={link}>Full list →</Link>
            </div>
          </div>
        </Block>
      </Walk>

      <Walk>
        <Block id="packing" eyebrow="Guide" title={GUIDES[0].title} lead={GUIDES[0].summary}>
          <Cards items={GUIDES[0].sections.map((s) => ({ title: s.heading, text: s.body }))} />
        </Block>
      </Walk>

      <Chapter n={2} total={SCENES.length} id="rider" film={10} label="Choose a rider" title="Pick who carries it."
        text="Riders on duty appear on a live map. Filter by vehicle, area or speciality, then send a pickup request."
        actions={<><Link to="/services" className={buttonClass('primary')}>See all services</Link></>}>
        <VehiclePanel />
      </Chapter>

      <Walk>
        <Block id="home-goods-transport" eyebrow="Services" title="Goods transport" lead={GROUP_LEAD['Goods transport']}>
          <OfferingGrid items={OFFERINGS.filter((s) => s.group === 'Goods transport')} />
        </Block>
      </Walk>

      <Walk>
        <Block id="why" eyebrow="Why us" title="Why Kadaisi Parcel"><Cards items={FEATURES} /></Block>
      </Walk>

      <Walk>
        <Block id="glance" eyebrow="The service" title="At a glance">
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {[[String(Object.keys(AREAS).length), 'areas in Chennai'], [String(Object.keys(SERVICES).length), 'delivery speeds'], [String(VEHICLES.length), 'vehicle types'], ['30 kg', 'per booking'], [rupees(SERVICES.standard.base), 'lowest base fare']].map(([n, label]) => (
              <div key={label} className={`${panel} flex flex-col-reverse text-center`}><dt className="text-subhead text-label-2">{label}</dt><dd className="tnum text-title1">{n}</dd></div>
            ))}
          </dl>
        </Block>
      </Walk>

      <Chapter n={3} total={SCENES.length} id="road" film={20} label="On the road" title="Follow every turn of the night."
        text="Anyone with the tracking number can follow along. Names, phones and addresses stay hidden."
        actions={<><Link to="/track" className={buttonClass('primary')}>Track a parcel</Link></>}>
        <TrackingPanel />
      </Chapter>

      <Walk>
        <Block id="areas" eyebrow="Coverage" title="Areas we serve" lead="Standard fares from each area to its nearest neighbour, for 1 kg.">
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
            {Object.keys(AREAS).map((a) => (
              <li key={a}><Link to={`/areas/${slugify(a)}`} className={`${panel} press block h-full`}><span className="block text-headline">{a}</span><span className="tnum text-subhead text-label-2">from {lowestFare(a)}</span></Link></li>
            ))}
          </ul>
        </Block>
      </Walk>

      <Walk>
        <Block id="safety" eyebrow="Stay safe" title="Delivery scams are common" lead="Here is what we will never do, and what to do if something feels wrong.">
          <Cards columns="md:grid-cols-2" items={SAFETY.map((s) => ({ title: s.heading, text: s.body }))} />
        </Block>
      </Walk>

      <Walk>
        <Block id="home-add-on-services" eyebrow="Services" title="Add-on services" lead={GROUP_LEAD['Add-on services']}>
          <OfferingGrid items={OFFERINGS.filter((s) => s.group === 'Add-on services')} />
        </Block>
      </Walk>

      <Chapter n={4} total={SCENES.length} id="handover" film={43.4} label="Hand over" title="Four digits close the delivery."
        text="The receiver gives the rider your code at the door. Without it, nothing is marked delivered."
        actions={<><Link to="/guides/first-booking" className={buttonClass('secondary')}>How a booking works</Link></>}>
        <CodePanel />
      </Chapter>

      <Walk>
        <Block id="home-business-and-supply-chain" eyebrow="Services" title="Business and supply chain" lead={GROUP_LEAD['Business and supply chain']}>
          <OfferingGrid items={OFFERINGS.filter((s) => s.group === 'Business and supply chain')} />
        </Block>
      </Walk>

      <Walk>
        <Block id="industries" eyebrow="Business" title="Industries we suit"><Cards items={INDUSTRIES} columns="sm:grid-cols-2 lg:grid-cols-4" /></Block>
      </Walk>

      <Walk>
        <Block id="who" eyebrow="Solutions" title="Who it is for">
          <Cards items={SOLUTIONS.map((s) => ({ title: s.title, text: s.text, extra: <Link to={s.cta[0]} className={link}>{s.cta[1]} →</Link> }))} />
        </Block>
      </Walk>

      <Chapter n={5} total={SCENES.length} id="delivered" film={49} label="Delivered" title="Right on time, every last parcel."
        text="The job closes, the connection ends and your details go back to being private."
        actions={<><Link to="/signup" className={buttonClass('primary')}>Send your parcel</Link><Link to="/riders" className={buttonClass('secondary')}>Ride with us</Link></>}>
        <DeliveredPanel />
      </Chapter>

      <Walk>
        <Block id="ride" eyebrow="Riders" title="Own a bike, auto, van or mini truck?" lead="Choose your hours, see the fare before you accept, and share your location only while on duty.">
          <Steps steps={RIDE_STEPS} />
          <Link to="/riders" className={buttonClass()}>Learn about riding</Link>
        </Block>
      </Walk>

      <Walk>
        <Block id="partners" eyebrow="Grow with us" title="Partner with us">
          <Cards columns="md:grid-cols-2" items={PARTNERS.map((p) => ({ title: p.title, text: p.text, extra: <><p className="mt-2"><Badge status={p.status} /></p><Link to={p.to} className={link}>{p.cta} →</Link></> }))} />
        </Block>
      </Walk>

      <Walk>
        <Block id="guides" eyebrow="Learn" title="Guides">
          <Cards items={GUIDES.map((g) => ({ title: g.title, text: g.summary, extra: <Link to={`/guides/${g.slug}`} className={link}>Read →</Link> }))} />
        </Block>
      </Walk>

      <Walk>
        <Block id="faq" eyebrow="Help" title="Common questions">
          <FaqList items={[...FAQ_SEND, ...FAQ_MORE]} />
          <Link to="/support" className={`${buttonClass('secondary')} glass`}>Support centre</Link>
        </Block>
      </Walk>

      <Walk>
        <Block id="talk" eyebrow="Contact" title="Talk to us" lead="Sending for a business, or need something we do not offer yet? Tell us what you move and how often.">
          <EnquiryForm topic="Business delivery" />
        </Block>
      </Walk>

      {/* text above and below, so the film's title card closes the page in the middle */}
      <section data-film={56} aria-label="Get started" className="flex min-h-[calc(100svh-60px)] flex-col justify-between gap-4 pt-4">
        <div className={`${panel} hug mx-auto text-center`}>
          <p className="text-title2">Ready when you are.</p>
          <p className="text-body text-label-2">Book in a few taps and follow it to the door.</p>
        </div>
        <div className={`${panel} hug mx-auto flex flex-wrap justify-center gap-3`}>
          <Link to="/signup" className={buttonClass()}>Send your parcel</Link>
          <Link to="/services" className={buttonClass('secondary')}>All services</Link>
          <Link to="/contact" className={buttonClass('secondary')}>Contact us</Link>
        </div>
      </section>
    </>
  )
}
