import { Link } from 'react-router-dom'
import { buttonClass } from '../../components/ui'
import { Ban, MessageSquare, Search, ShieldAlert, Users, XCircle } from 'lucide-react'
import { Block, Cards, Checklist, CtaBand, FaqList, FareTable, Hero, Quote, Steps, Tiles, eyebrowClass, panel, type Tile } from '../../components/site-blocks'
import * as c from '../../content/site'
import { APP_NAME, AREAS, SUPPORT, VEHICLES } from '../../lib/config'
import { EXTRA_KG_PAISE, GST_NOTE, SERVICES, rupees, type Service } from '../../lib/domain'
import { CANCELLATION, COOKIES, STANDARDS } from '../../content/library'
import { OfferingGrid, PlannedList } from '../../components/offerings'
import { OFFERINGS } from '../../content/services'
import { HelpSearch, WorkedExample } from './Extra'
import { FareExplorer, SectionNav, StatusTimeline, TrackBox } from '../../components/interactive'

const primary = (to: string, label: string) => <Link to={to} className={buttonClass()}>{label}</Link>
const secondary = (to: string, label: string) => <Link to={to} className={buttonClass('secondary')}>{label}</Link>

const SPEEDS = Object.keys(SERVICES) as Service[]
const WHEN: Record<Service, string> = { standard: 'When the next day is fine.', express: 'When it is needed the same day.', same_day: 'When it cannot wait.' }

/** The three speeds side by side, straight from the rate card the booking uses. */
function RateCards() {
  return (
    <ul className="grid gap-3 lg:grid-cols-3">
      {SPEEDS.map((k) => {
        const s = SERVICES[k]
        const lines: [string, string][] = [['Per kilometre', rupees(s.perKm)], ['Each kg after the first', rupees(EXTRA_KG_PAISE)], ['Maximum weight', '30 kg'], ['Tracking and delivery code', 'Included']]
        return (
          <li key={k} className={`${panel} flex flex-col gap-4`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-title3">{s.label}</h3>
              <span className="rounded-full bg-fill px-2.5 py-0.5 text-caption font-semibold">{s.eta}</span>
            </div>
            <div>
              <p><span className="tnum text-large text-[var(--orange-text)]">{rupees(s.base)}</span> <span className="text-subhead text-label-2">base fare</span></p>
              <p className="mt-1 text-subhead text-label-2">{WHEN[k]}</p>
            </div>
            <dl className="rows text-subhead">
              {lines.map(([a, b]) => <div key={a} className="flex justify-between gap-4 py-2"><dt className="text-label-2">{a}</dt><dd className="tnum font-semibold">{b}</dd></div>)}
            </dl>
            <Link to="/signup" className={`${buttonClass('secondary')} mt-auto`}>Book {s.label}</Link>
          </li>
        )
      })}
    </ul>
  )
}

export function Pricing() {
  return (
    <>
      <Hero title="Pricing" headline="Simple fares, fixed before you book"
        lead={`Base fare for the speed, plus distance, plus ${rupees(EXTRA_KG_PAISE)} for each kilogram after the first. You see the whole fare before you confirm, and it does not change after. ${GST_NOTE}`}
        facts={[...SPEEDS.map((k): [string, string] => [rupees(SERVICES[k].base), `${SERVICES[k].label} base, ${SERVICES[k].eta.toLowerCase()}`]), [rupees(EXTRA_KG_PAISE), 'Each kg after the first']]} />
      <SectionNav items={[['fare-explorer', 'Fare explorer'], ['rates', 'Rate card'], ['quote', 'Quote by area'], ['example', 'Worked example'], ['table', 'Sample fares'], ['price-faq', 'Questions']]} />
      <Block id="fare-explorer" eyebrow="Fare explorer" title="See your fare move as you change the trip" lead="Drag the distance and the weight. All three speeds update together; pick one to see how its fare is made.">
        <FareExplorer />
      </Block>
      <Block id="rates" eyebrow="Rate card" title="Three speeds, one formula" lead="The speed sets the base fare, the per-kilometre rate and the target time. Everything else is the same.">
        <RateCards />
      </Block>
      <Quote />
      <div className="pair grid gap-6 lg:grid-cols-2">
        <WorkedExample />
        <Block id="included" eyebrow="Every fare" title="What the fare covers" lead="Nothing is added at the door.">
          <Checklist columns={1} items={['Pickup by the rider you choose', 'A tracking link anyone can open', 'Handover only against the receiver’s 4-digit code', 'Free cancellation until pickup', 'No surge pricing and no booking fee', 'Paid in person: no online payment is taken']} />
        </Block>
      </div>
      <Block id="table" eyebrow="Sample fares" title="1 kg fares from T. Nagar" lead="Worked out with the same formula as the booking. Distances are between area centres, with an allowance for roads."><FareTable from="T. Nagar" /></Block>
      <Block id="price-faq" eyebrow="Questions" title="Pricing questions"><FaqList items={c.FAQ_SEND.filter((f) => /price|pay|heavy|insured/i.test(f.q))} /></Block>
      <CtaBand title="Know your fare? Book it." text="Times are targets, not guarantees. Planned services have no price yet.">
        {primary('/signup', 'Send a parcel')}{secondary('/services', 'All services')}
      </CtaBand>
    </>
  )
}

export function Riders() {
  return (
    <>
      <Hero title="Ride with us" headline="Your vehicle, your hours, the fare shown first" facts={[[String(VEHICLES.length), 'Vehicle types: bike, auto, van, mini truck'], ['Fixed', 'Fare shown before you accept'], ['You', 'Choose when you are on duty'], ['Private', 'Your vehicle number is never shown']]} lead="Deliver parcels around Chennai on your own bike, auto, van or mini truck. You decide when you are on duty and which requests to take.">{primary('/signup?role=rider', 'Sign up as a rider')}{secondary('/login', 'Rider log in')}</Hero>
      <Block id="why-ride" title="Why ride here">
        <Cards items={[
          { title: 'Your hours', text: 'Switch on when you want work and off when you are done.' },
          { title: 'No bargaining', text: 'Every request shows a fixed fare before you accept it.' },
          { title: 'Your privacy', text: 'Customers see your pin only while you are on duty. Your vehicle number is never shown.' },
        ]} />
      </Block>
      <Block id="ride-how" title="Getting started"><Steps steps={c.RIDE_STEPS} /></Block>
      <Block id="vehicles" title="Vehicles we accept"><Cards items={c.VEHICLE_GUIDE} columns="sm:grid-cols-2 lg:grid-cols-4" /></Block>
      <Block id="ride-rules" title="What we expect"><Cards items={STANDARDS.slice(0, 3).map((x) => ({ title: x.heading, text: x.body }))} /></Block>
      <Block id="need" title="What you need">
        <Checklist columns={1} items={['A bike, auto, van or mini truck with its registration number', 'A valid driving licence and the papers your vehicle requires', 'A smartphone with location turned on and an Indian mobile number']} />
      </Block>
      <Block id="ride-faq" title="Rider questions"><FaqList items={c.FAQ_RIDE} /></Block>
      <CtaBand title="Start riding" text="Sign up with your vehicle details, go on duty when it suits you, and accept only the requests you want.">{primary('/signup?role=rider', 'Sign up as a rider')}{secondary('/partners', 'Other partner programmes')}</CtaBand>
    </>
  )
}

export function Business() {
  return (
    <>
      <Hero title="For business" headline="Every order tracked. Every handover proven." facts={[['20', 'Bookings an hour on one account'], ['1', 'Dashboard for every order'], ['4-digit', 'Code closes each delivery'], [String(Object.keys(AREAS).length), 'Chennai areas served']]} lead="Use one account to send your shop’s or office’s same-city orders. Each parcel has its own tracking number and delivery code. You can book up to 20 an hour.">{primary('/signup', 'Create an account')}</Hero>
      <Block id="uses" title="How businesses can use it"><Cards items={c.BUSINESS_USE.map(([title, text]) => ({ title, text }))} /></Block>
      <Block id="biz" title="What you get">
        <Cards items={[
          { title: 'One list of orders', text: 'See every booking and its status on your dashboard.' },
          { title: 'Fewer “where is it?” calls', text: 'Send your customer the tracking number.' },
          { title: 'Proof of handover', text: 'The receiver’s code closes each delivery.' },
        ]} />
        <p className={`${panel} mt-5 text-size-subhead text-label-2`}>Not offered yet: API integration, invoicing, prepaid wallets and multiple users on one account.</p>
      </Block>
      <Block id="biz-how" eyebrow="How it works" title="From your counter to their door"><Steps steps={c.SEND_STEPS} /></Block>
      <CtaBand title="Send your first order today" text="Create an account, book the order and share the tracking number with your customer.">{primary('/signup', 'Create an account')}{secondary('/contact?topic=Business%20delivery', 'Talk to us')}</CtaBand>
    </>
  )
}

export function About() {
  return (
    <>
      <Hero title="About us" headline="The last parcel matters as much as the first" facts={[[String(OFFERINGS.filter((x) => x.status === 'live').length), 'Services available today'], [String(OFFERINGS.filter((x) => x.status === 'planned').length), 'Services planned next'], [String(Object.keys(AREAS).length), 'Chennai areas served'], ['3', 'Delivery speeds']]} lead={`${APP_NAME} is a Chennai parcel delivery service. The name means “the last parcel”: the idea that the final one of the night matters as much as the first.`}>{secondary('/', 'Watch our film on the home page')}</Hero>
      <Block id="values" title="What we hold to">
        <Cards items={[
          { title: 'Say the price first', text: 'No surprises at the door.' },
          { title: 'Prove the handover', text: 'A delivery is finished when the receiver confirms it.' },
          { title: 'Keep people’s details private', text: 'Share only what the job needs, only while it needs it.' },
        ]} />
      </Block>
      <Block id="today" title="What we do today"><OfferingGrid items={OFFERINGS.filter((x) => x.status === 'live')} /></Block>
      <Block id="next" title="What we plan next"><PlannedList items={OFFERINGS.filter((x) => x.status === 'planned')} /></Block>
      <CtaBand title="Send with us" text="Fixed fares, open tracking and a code at every door.">{primary('/signup', 'Send a parcel')}{secondary('/contact', 'Contact us')}</CtaBand>
    </>
  )
}

const HELP: Tile[] = [
  { to: '/track', icon: Search, title: 'Track a parcel', text: 'Enter the tracking number: KP followed by 10 digits.' },
  { to: '/cancellation', icon: XCircle, title: 'Cancel a booking', text: 'When and how a booking can be cancelled.' },
  { to: '/safety', icon: ShieldAlert, title: 'Fraud and safety', text: 'How to spot delivery scams and fake payment links.' },
  { to: '/prohibited-items', icon: Ban, title: 'What you cannot send', text: 'Items riders will refuse, and what is usually fine.' },
  { to: '/standards', icon: Users, title: 'Community standards', text: 'What we expect from senders, receivers and riders.' },
  { to: '/contact', icon: MessageSquare, title: 'Contact us', text: 'Send a message with the details we need to help.' },
]
const TOPICS: [string, string, c.Faq[]][] = [['faq-send', 'Sending parcels', c.FAQ_SEND], ['faq-account', 'Bookings and accounts', c.FAQ_MORE], ['faq-ride', 'Riding', c.FAQ_RIDE]]

export function Support() {
  return (
    <>
      <Hero title="Support" headline="How can we help?" lead="Track a parcel, find an answer, or tell us about a problem. Most questions are answered on this page.">
        <TrackBox />
      </Hero>
      <Block id="quick" eyebrow="Quick help" title="Start here"><Tiles items={HELP} /></Block>
      <Block id="journey" eyebrow="Your parcel’s journey" title="What each status means" lead="The same steps show on the tracking page. Pick a step to see what is happening and who can see what.">
        <StatusTimeline />
      </Block>
      <HelpSearch />
      <div className="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav aria-label="Answer topics" className={`${panel} lg:sticky lg:top-24`}>
          <p className={eyebrowClass}>Topics</p>
          <ul className="mt-2 space-y-1 text-subhead">
            {TOPICS.map(([id, title, items]) => <li key={id}><a href={`#${id}`} className="flex min-h-10 items-center justify-between gap-2 hover:text-[var(--blue-text)]">{title}<span className="tnum text-footnote text-label-2">{items.length}</span></a></li>)}
          </ul>
        </nav>
        <div className="space-y-8">
          {TOPICS.map(([id, title, items]) => <Block key={id} id={id} eyebrow="Answers" title={title}><FaqList items={items} /></Block>)}
        </div>
      </div>
      <CtaBand title="Still need help?" text={`Problem with a rider or customer? Open the parcel and use Report. ${SUPPORT.phone || SUPPORT.email ? '' : 'Phone and email support are not set up yet, so please use the form.'}`}>
        {SUPPORT.phone && <a className={buttonClass('secondary')} href={`tel:${SUPPORT.phone}`}>Call {SUPPORT.phone}</a>}
        {SUPPORT.email && <a className={buttonClass('secondary')} href={`mailto:${SUPPORT.email}`}>Email us</a>}
        {primary('/contact', 'Send a message')}
      </CtaBand>
    </>
  )
}

export function Prohibited() {
  return (
    <>
      <Hero title="What you cannot send" headline="Keep every parcel safe to carry" lead="Riders may refuse any parcel they believe contains these. If you are unsure, do not send it." />
      <Block id="banned" title="Not accepted"><Cards columns="md:grid-cols-2" items={c.CANNOT_SEND.map((x) => ({ title: x.group, text: x.items }))} /></Block>
      <Block id="ok" title="Usually fine"><Checklist columns={3} items={c.CAN_SEND} /></Block>
    </>
  )
}

function Document({ title, lead, doc, draft }: { title: string; lead: string; doc: c.Doc; draft?: boolean }) {
  return (
    <>
      <Hero title={title} lead={lead}>{draft && <p className="text-footnote text-[var(--orange-text)]">Draft. Have it reviewed by a lawyer before launch.</p>}</Hero>
      <article className={`${panel} space-y-5 [&>section]:max-w-3xl`}>
        {doc.map((s) => <section key={s.heading}><h2 className="text-title3">{s.heading}</h2><p className="mt-1 text-body text-label-2">{s.body}</p></section>)}
      </article>
    </>
  )
}
export const Privacy = () => <Document title="Privacy" lead="What we hold about you and who can see it." doc={c.PRIVACY} draft />
export const Terms = () => <Document title="Terms" lead="The rules for using the service." doc={c.TERMS} draft />
export const Safety = () => <Document title="Fraud and safety" lead="Delivery scams are common. Here is how to spot them." doc={c.SAFETY} />
export const Cancellation = () => <Document title="Cancellation" lead="When and how a booking can be cancelled." doc={CANCELLATION} />
export const Cookies = () => <Document title="Cookies and storage" lead="What this site keeps in your browser." doc={COOKIES} />
export const Standards = () => <Document title="Community standards" lead="What we expect from everyone who uses the service." doc={STANDARDS} />
export * from './More'
export * from './Extra'
