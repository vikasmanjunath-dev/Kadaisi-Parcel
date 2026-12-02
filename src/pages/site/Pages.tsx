import { Link } from 'react-router-dom'
import { buttonClass } from '../../components/ui'
import { Block, Cards, FaqList, FareTable, Hero, Quote, Steps, panel } from '../../components/site-blocks'
import * as c from '../../content/site'
import { APP_NAME, SUPPORT } from '../../lib/config'
import { SERVICES, rupees, type Service } from '../../lib/domain'
import { CANCELLATION, COOKIES, STANDARDS } from '../../content/library'
import { OfferingGrid } from '../../components/offerings'
import { OFFERINGS } from '../../content/services'
import { HelpSearch, WorkedExample } from './Extra'

const primary = (to: string, label: string) => <Link to={to} className={buttonClass()}>{label}</Link>
const secondary = (to: string, label: string) => <Link to={to} className={buttonClass('secondary')}>{label}</Link>

export function Pricing() {
  return (
    <>
      <Hero title="Pricing" lead="Base fare for the speed, plus distance, plus ₹15 for each kilogram after the first. The fare is fixed when you book and paid in person." />
      <Quote />
      <Block id="rates" title="Rate card">
        <Cards items={(Object.keys(SERVICES) as Service[]).map((k) => ({ title: SERVICES[k].label, text: `${rupees(SERVICES[k].base)} base + ${rupees(SERVICES[k].perKm)} per km + ₹15 per extra kg. Target: ${SERVICES[k].eta.toLowerCase()}.` }))} />
      </Block>
      <WorkedExample />
      <Block id="table" title="Sample 1 kg fares from T. Nagar"><FareTable from="T. Nagar" /></Block>
      <Block id="price-faq" title="Pricing questions"><FaqList items={c.FAQ_SEND.filter((f) => /price|pay|heavy|insured/i.test(f.q))} /></Block>
      <Block id="notes" title="Good to know">
        <ul className={`${panel} narrow list-disc space-y-1 pl-8`}>
          <li>Distance is estimated between area centres, with an allowance for roads.</li>
          <li>No online payment, surge pricing or booking fee.</li>
          <li>Planned services have no price yet.</li>
        </ul>
      </Block>
    </>
  )
}

export function Riders() {
  return (
    <>
      <Hero title="Ride with us" lead="Deliver parcels around Chennai on your own bike, auto, van or mini truck. You decide when you are on duty and which requests to take.">{primary('/signup?role=rider', 'Sign up as a rider')}{secondary('/login', 'Rider log in')}</Hero>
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
        <ul className={`${panel} narrow list-disc space-y-1 pl-8`}>
          <li>A bike, auto, van or mini truck with its registration number</li>
          <li>A valid driving licence and the papers your vehicle requires</li>
          <li>A smartphone with location turned on and an Indian mobile number</li>
        </ul>
      </Block>
      <Block id="ride-faq" title="Rider questions"><FaqList items={c.FAQ_RIDE} /></Block>
    </>
  )
}

export function Business() {
  return (
    <>
      <Hero title="For business" lead="Use one account to send your shop’s or office’s same-city orders. Each parcel has its own tracking number and delivery code. You can book up to 20 an hour.">{primary('/signup', 'Create an account')}</Hero>
      <Block id="uses" title="How businesses can use it"><Cards items={c.BUSINESS_USE.map(([title, text]) => ({ title, text }))} /></Block>
      <Block id="biz" title="What you get">
        <Cards items={[
          { title: 'One list of orders', text: 'See every booking and its status on your dashboard.' },
          { title: 'Fewer “where is it?” calls', text: 'Send your customer the tracking number.' },
          { title: 'Proof of handover', text: 'The receiver’s code closes each delivery.' },
        ]} />
        <p className={`${panel} narrow mt-3 text-subhead text-label-2`}>Not offered yet: API integration, invoicing, prepaid wallets and multiple users on one account.</p>
      </Block>
    </>
  )
}

export function About() {
  return (
    <>
      <Hero title="About us" lead={`${APP_NAME} is a Chennai parcel delivery service. The name means “the last parcel”: the idea that the final one of the night matters as much as the first.`}>{secondary('/', 'Watch our film on the home page')}</Hero>
      <Block id="values" title="What we hold to">
        <Cards items={[
          { title: 'Say the price first', text: 'No surprises at the door.' },
          { title: 'Prove the handover', text: 'A delivery is finished when the receiver confirms it.' },
          { title: 'Keep people’s details private', text: 'Share only what the job needs, only while it needs it.' },
        ]} />
      </Block>
      <Block id="today" title="What we do today"><OfferingGrid items={OFFERINGS.filter((x) => x.status === 'live')} /></Block>
      <Block id="next" title="What we plan next"><OfferingGrid items={OFFERINGS.filter((x) => x.status === 'planned')} /></Block>
    </>
  )
}

export function Support() {
  return (
    <>
      <Hero title="Support" lead="Find a parcel, read the answers, or report a problem.">{primary('/track', 'Track a parcel')}{secondary('/contact', 'Contact us')}{secondary('/safety', 'Fraud and safety')}</Hero>
      <HelpSearch />
      <Block id="contact" title="Get help">
        <div className={`${panel} narrow space-y-1 text-subhead`}>
          <p>Problem with a rider or customer? Open the parcel and use <strong>Report</strong>.</p>
          {SUPPORT.phone && <p><a className="inline-flex min-h-11 items-center underline" href={`tel:${SUPPORT.phone}`}>Call {SUPPORT.phone}</a></p>}
          {SUPPORT.email && <p><a className="inline-flex min-h-11 items-center underline" href={`mailto:${SUPPORT.email}`}>{SUPPORT.email}</a></p>}
          {!SUPPORT.phone && !SUPPORT.email && <p className="text-label-2">Phone and email support are not set up yet.</p>}
        </div>
      </Block>
      <Block id="faq-send" title="Sending parcels"><FaqList items={c.FAQ_SEND} /></Block>
      <Block id="faq-account" title="Bookings and accounts"><FaqList items={c.FAQ_MORE} /></Block>
      <Block id="faq-ride" title="Riding"><FaqList items={c.FAQ_RIDE} /></Block>
    </>
  )
}

export function Prohibited() {
  return (
    <>
      <Hero title="What you cannot send" lead="Riders may refuse any parcel they believe contains these. If you are unsure, do not send it." />
      <Block id="banned" title="Not accepted"><Cards columns="md:grid-cols-2" items={c.CANNOT_SEND.map((x) => ({ title: x.group, text: x.items }))} /></Block>
      <Block id="ok" title="Usually fine"><ul className={`${panel} narrow grid gap-2 sm:grid-cols-2`}>{c.CAN_SEND.map((x) => <li key={x}>✓ {x}</li>)}</ul></Block>
    </>
  )
}

function Document({ title, lead, doc, draft }: { title: string; lead: string; doc: c.Doc; draft?: boolean }) {
  return (
    <>
      <Hero title={title} lead={lead}>{draft && <p className="text-footnote text-[var(--orange-text)]">Draft. Have it reviewed by a lawyer before launch.</p>}</Hero>
      <article className={`${panel} narrow space-y-5`}>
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
