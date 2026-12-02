import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { buttonClass } from '../../components/ui'
import { Block, Cards, Checklist, CtaBand, FaqList, FareTable, Hero, Steps, panel } from '../../components/site-blocks'
import { Badge, OfferingGrid } from '../../components/offerings'
import EnquiryForm, { TOPICS } from '../../components/EnquiryForm'
import { AudiencePicker, SectionNav, ServiceFinder, VehiclePicker } from '../../components/interactive'
import { GROUPS, OFFERINGS, offering, slugify } from '../../content/services'
import { GUIDES, INDUSTRIES, PARTNERS } from '../../content/library'
import { FAQ_RIDE, FEATURES, RIDE_STEPS, SEND_STEPS } from '../../content/site'
import { AREAS, SUPPORT } from '../../lib/config'
import { SERVICES, quotePaise, rupees } from '../../lib/domain'
import { SpeedGuide } from './Extra'

const primary = (to: string, label: string) => <Link to={to} className={buttonClass()}>{label}</Link>
const secondary = (to: string, label: string) => <Link to={to} className={buttonClass('secondary')}>{label}</Link>
const more = (to: string, label: string) => <Link to={to} className="inline-flex min-h-11 items-center text-subhead font-semibold text-[var(--blue-text)]">{label} →</Link>

const live = OFFERINGS.filter((s) => s.status === 'live'), planned = OFFERINGS.filter((s) => s.status === 'planned')
const fare = (k: keyof typeof SERVICES) => rupees(SERVICES[k].base)

export function Services() {
  return (
    <>
      <Hero title="Services" headline="Parcel delivery across Chennai, booked from your phone"
        lead="Choose the vehicle and the speed that suit the parcel. Every booking has a fixed fare, a tracking number anyone can follow, and a 4-digit code that proves the handover."
        facts={[[String(live.length), 'Services you can book today'], ['3', 'Delivery speeds'], ['2 h', 'Fastest target, with Rush'], ['30 kg', 'Maximum per booking']]}>
        {primary('/signup', 'Send a parcel')}{secondary('/pricing', 'See pricing')}
      </Hero>
      <SectionNav items={[['finder', 'Find a service'], ['included', 'Included'], ['parcel-delivery', 'Parcel delivery'], ['goods-transport', 'Goods transport'], ['business-and-supply-chain', 'Business'], ['speeds', 'Speeds'], ['coming-soon', 'Coming soon']]} />
      <Block id="finder" eyebrow="Service finder" title="The right service in two taps" lead="Tell us what you are sending and when it should arrive. We will suggest the service, vehicle and speed, with the starting fare.">
        <ServiceFinder />
      </Block>
      <Block id="included" eyebrow="With every booking" title="Included, whichever service you choose" lead="No add-ons to buy for the basics. These come with every parcel.">
        <Cards items={FEATURES} />
      </Block>
      {GROUPS.map((g) => {
        const items = live.filter((s) => s.group === g)
        return items.length > 0 && <Block key={g} id={slugify(g)} eyebrow="Available now" title={g} lead={GROUP_LEAD[g]}><OfferingGrid items={items} /></Block>
      })}
      <SpeedGuide />
      <Block id="coming-soon" eyebrow="Planned" title="Coming soon" lead="Not available to book and not priced yet. Register interest on any of them and we will tell you when it opens.">
        <div className="space-y-6">
          {GROUPS.map((g) => {
            const items = planned.filter((s) => s.group === g)
            return items.length > 0 && <div key={g} className="space-y-3"><h3 className="px-1 text-headline text-label-2">{g}</h3><OfferingGrid items={items} /></div>
          })}
        </div>
      </Block>
      <CtaBand title="Not sure which service fits?" text={`Standard starts at ${fare('standard')}, Express at ${fare('express')} and Rush at ${fare('same_day')}, plus distance. Get the exact fare before you book.`}>
        {primary('/pricing', 'Get a quote')}{secondary('/contact', 'Ask us')}
      </CtaBand>
    </>
  )
}

const GROUP_LEAD: Record<string, string> = {
  'Parcel delivery': 'Same-day, next-day, documents and personal parcels, by bike or larger vehicle.',
  'Goods transport': 'More space for bulky cartons, within the same 30 kg limit.',
  'Business and supply chain': 'One account for a shop or office, with every order tracked.',
  'Add-on services': 'Extras on top of delivery.',
}

export function ServiceDetail() {
  const s = offering(useParams().slug ?? '')
  if (!s) return <Navigate to="/services" replace />
  const live = s.status === 'live'
  const related = OFFERINGS.filter((x) => x.group === s.group && x.slug !== s.slug).slice(0, 3)
  return (
    <div key={s.slug} className="space-y-8">
      <Hero eyebrow={s.group} title={s.name} lead={s.intro} facts={live ? [[`From ${fare('standard')}`, 'Base fare, plus distance'], ['30 kg', 'Maximum per booking'], ['2 h', 'Fastest target, with Rush'], ['4-digit', 'Code at the handover']] : undefined}>
        <p className="w-full"><Badge status={s.status} />{!live && <span className="ml-2 text-subhead text-label-2">Not available to book yet.</span>}</p>
        {live ? <>{primary('/signup', 'Book now')}{secondary('/pricing', 'Check the fare')}</> : <a href="#interest" className={buttonClass()}>Register interest</a>}
      </Hero>
      <Block id="features" title={live ? 'What you get' : 'What we plan to offer'}>
        <Checklist items={s.features} />
      </Block>
      <Block id="good" title="Good for"><ul className={`${panel} narrow flex flex-wrap gap-2`}>{s.goodFor.map((f) => <li key={f} className="rounded-full bg-fill px-3 py-1 text-subhead">{f}</li>)}</ul></Block>
      {live && <Block id="how" title="How to book"><Steps steps={SEND_STEPS} /></Block>}
      {s.faqs.length > 0 && <Block id="faq" title="Questions"><FaqList items={s.faqs} /></Block>}
      {!live && <div id="interest" className="scroll-mt-20"><EnquiryForm topic={s.name} title="Register interest" /></div>}
      <Block id="related" title="Related services"><OfferingGrid items={related} /></Block>
    </div>
  )
}

export function Solutions() {
  return (
    <>
      <Hero title="Solutions" headline="Delivery that fits the way you send"
        lead="Whether you are sending one gift across town or a counter full of orders every day, the booking, the tracking and the code-checked handover work the same way."
        facts={[['1', 'Account for all of a shop’s orders'], ['20', 'Bookings an hour on one account'], ['4-digit', 'Code closes every delivery'], [String(Object.keys(AREAS).length), 'Chennai areas served']]}>
        {primary('/signup', 'Get started')}{secondary('/contact?topic=Business%20delivery', 'Talk to us')}
      </Hero>
      <SectionNav items={[['who', 'Who you are'], ['industries', 'Industries'], ['how', 'How it works'], ['scale', 'As you grow'], ['honest', 'Not yet offered']]} />
      <Block id="who" eyebrow="By customer" title="What fits you" lead="Choose the one that describes you. The panel shows what you get and the services that suit you.">
        <AudiencePicker />
      </Block>
      <Block id="industries" eyebrow="By industry" title="What local businesses send" lead="Examples of everyday use. The prohibited items list applies to every industry.">
        <Cards items={INDUSTRIES} columns="sm:grid-cols-2 lg:grid-cols-4" />
      </Block>
      <Block id="how" eyebrow="How it works" title="From booking to handover"><Steps steps={SEND_STEPS} /></Block>
      <Block id="scale" eyebrow="As you grow" title="Tools for higher volume" lead="Business parcels is available today. The rest are planned, and you can register interest on each.">
        <OfferingGrid items={['business-parcels', 'ecommerce', 'enterprise', 'warehousing', 'returns', 'api'].map((slug) => offering(slug)!)} />
      </Block>
      <Block id="honest" eyebrow="Plainly" title="What a business account does not do yet">
        <Checklist items={['API integration', 'Invoicing and monthly statements', 'Prepaid wallet', 'Several users on one account', 'Cash on delivery', 'Online payment']} columns={3} />
      </Block>
      <CtaBand title="Sending every day?" text="Tell us your areas and how many parcels you send. We will tell you plainly what works today and what is planned.">
        {primary('/contact?topic=Business%20delivery', 'Talk to us')}{secondary('/business', 'Business use')}
      </CtaBand>
    </>
  )
}

export function Partners() {
  return (
    <>
      <Hero title="Partner with us" lead="Earn with your vehicle today, and tell us if one of the other programmes interests you.">{primary('/signup?role=rider', 'Sign up as a rider')}</Hero>
      <Block id="terms" title="What every partner agrees to">
        <Cards items={[
          { title: 'The community standards', text: 'The same rules apply to everyone who uses the service.', extra: more('/standards', 'Read them') },
          { title: 'Fixed fares, shown first', text: 'Every request shows its fare before it is accepted.', extra: more('/pricing', 'How fares work') },
          { title: 'Privacy by default', text: 'Contact details are shared only for a job in progress.', extra: more('/privacy', 'Privacy') },
        ]} />
      </Block>
      <Block id="programmes" title="Programmes">
        <Cards columns="sm:grid-cols-2" items={PARTNERS.map((p) => ({ title: p.title, text: p.text, extra: <><p className="mt-2"><Badge status={p.status} /></p>{more(p.to, p.cta)}</> }))} />
      </Block>
    </>
  )
}

export function Contact() {
  const [params] = useSearchParams()
  return (
    <>
      <Hero title="Contact us" lead="Ask a question, tell us about your business or register interest in a planned service.">{secondary('/support', 'Read the FAQ')}</Hero>
      <EnquiryForm key={params.get('topic') ?? ''} topic={params.get('topic') ?? undefined} />
      <Block id="include" title="What to include" lead="A few details let us answer in one message.">
        <ul className={`${panel} narrow list-disc space-y-1 pl-8 text-subhead`}>
          <li>The tracking number, if it is about a parcel (KP followed by 10 digits)</li>
          <li>The areas you are sending between, and the speed you chose</li>
          <li>What happened, and when</li>
          <li>Never your password or a delivery code: we will not ask for them</li>
        </ul>
      </Block>
      <Block id="other" title="Other ways">
        <Cards columns="md:grid-cols-3" items={[
          { title: 'A parcel in progress', text: 'Open it from your dashboard to see the rider’s contact details once accepted.', extra: more('/login', 'Log in') },
          { title: 'Report a person', text: 'Use Report on the rider card or parcel page.', extra: more('/standards', 'Community standards') },
          { title: 'Phone and email', text: [SUPPORT.phone, SUPPORT.email].filter(Boolean).join(' · ') || 'Not set up yet. Please use the form.' },
        ]} />
      </Block>
    </>
  )
}

export function Careers() {
  return (
    <>
      <Hero title="Careers" lead="No openings are listed at the moment. If you would like to work with us, leave your details and the kind of work you are after." >{secondary('/riders', 'Looking to deliver? See riding')}</Hero>
      <Block id="areas-of-work" title="Kinds of work">
        <Cards items={[
          { title: 'Operations', text: 'Keeping riders and parcels moving.' },
          { title: 'Customer support', text: 'Answering senders, receivers and riders in Tamil and English.' },
          { title: 'Product and engineering', text: 'Building the website, app and tools.' },
        ]} />
      </Block>
      <EnquiryForm topic="Careers" title="Leave your details" />
    </>
  )
}

export function Guides() {
  return (
    <>
      <Hero title="Guides" lead="Short, practical advice for senders and riders." />
      <Block id="all" title="All guides"><Cards items={GUIDES.map((g) => ({ title: g.title, text: g.summary, extra: more(`/guides/${g.slug}`, 'Read') }))} /></Block>
    </>
  )
}

export function Guide() {
  const { slug } = useParams()
  const g = GUIDES.find((x) => x.slug === slug)
  if (!g) return <Navigate to="/guides" replace />
  return (
    <>
      <Hero title={g.title} lead={g.summary}>{secondary('/guides', 'All guides')}</Hero>
      <article className={`${panel} narrow space-y-5`}>
        {g.sections.map((s) => <section key={s.heading}><h2 className="text-title3">{s.heading}</h2><p className="mt-1 text-body text-label-2">{s.body}</p></section>)}
      </article>
    </>
  )
}

export function Areas() {
  return (
    <>
      <Hero title="Areas we serve" lead="Pickup and drop must both be in Chennai. These are the areas you can choose when booking.">{primary('/signup', 'Send a parcel')}</Hero>
      <Block id="rules" title="How the service area works">
        <Cards items={[
          { title: 'Both ends in Chennai', text: 'Pickup and drop must each be one of the areas below.' },
          { title: 'Fares by area', text: 'The fare comes from the distance between area centres, so it is known before you book.', extra: more('/pricing', 'See pricing') },
          { title: 'Outside Chennai', text: 'Not available yet. Outstation delivery is planned.', extra: more('/services#coming-soon', 'Coming soon') },
        ]} />
      </Block>
      <Block id="list" title="Choose an area">
        <Cards columns="sm:grid-cols-2 lg:grid-cols-3" items={Object.keys(AREAS).map((a) => ({
          title: a,
          text: `Express fares from ${rupees(Math.min(...Object.keys(AREAS).filter((b) => b !== a).map((b) => quotePaise(AREAS[a], AREAS[b], 1, 'express'))))} to a nearby area.`,
          extra: more(`/areas/${slugify(a)}`, `Fares from ${a}`),
        }))} />
      </Block>
    </>
  )
}

export function AreaDetail() {
  const { slug } = useParams()
  const area = Object.keys(AREAS).find((a) => slugify(a) === slug)
  if (!area) return <Navigate to="/areas" replace />
  return (
    <>
      <Hero title={`Parcel delivery from ${area}`} lead={`Send from ${area} to anywhere else on our list. Fares below are for a 1 kg parcel and are fixed when you book.`}>{primary('/signup', 'Send a parcel')}{secondary('/areas', 'All areas')}</Hero>
      <Block id="fares" title={`Fares from ${area}`}><FareTable from={area} /></Block>
      <Block id="services-here" title="What you can book"><OfferingGrid items={OFFERINGS.filter((s) => s.status === 'live' && s.group === 'Parcel delivery')} /></Block>
    </>
  )
}
