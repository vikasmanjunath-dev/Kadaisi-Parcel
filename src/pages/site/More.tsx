import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { buttonClass } from '../../components/ui'
import { Block, Cards, Checklist, CtaBand, FaqList, FareTable, Hero, Steps, panel } from '../../components/site-blocks'
import { Badge, OfferingGrid } from '../../components/offerings'
import EnquiryForm, { TOPICS } from '../../components/EnquiryForm'
import { AudiencePicker, SectionNav, ServiceFinder, VehiclePicker } from '../../components/interactive'
import { GROUPS, OFFERINGS, offering, slugify } from '../../content/services'
import { GUIDES, INDUSTRIES, PARTNERS } from '../../content/library'
import { FAQ_RIDE, FEATURES, RIDE_STEPS, SEND_STEPS } from '../../content/site'
import { AREAS, SUPPORT, VEHICLES } from '../../lib/config'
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
        facts={[[String(live.length), 'Services you can book today'], [String(Object.keys(SERVICES).length), 'Delivery speeds'], ['2 h', 'Fastest target, with Rush'], ['30 kg', 'Maximum per booking']]}>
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
      {related.length > 0 && <Block id="related" title="Related services"><OfferingGrid items={related} /></Block>}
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
      <Hero title="Partners" headline="Earn with your vehicle, on your own hours"
        lead="Riding is open today for bikes, autos, vans and mini trucks. Fleet owners, pickup points and franchise partners can register interest for the programmes we plan next."
        facts={[[String(VEHICLES.length), 'Vehicle types accepted'], ['You', 'Decide when you are on duty'], ['Fixed', 'Fare shown before you accept'], [String(PARTNERS.length), 'Partner programmes']]}>
        {primary('/signup?role=rider', 'Sign up as a rider')}{secondary('/riders', 'Rider details')}
      </Hero>
      <Block id="programmes" eyebrow="Programmes" title="Ways to partner with us">
        <Cards columns="md:grid-cols-2" items={PARTNERS.map((p) => ({ title: p.title, text: p.text, extra: <div className="mt-3 flex items-center justify-between gap-3"><Badge status={p.status} />{more(p.to, p.cta)}</div> }))} />
      </Block>
      <Block id="vehicles" eyebrow="Your vehicle" title="See what you would carry" lead="Pick your vehicle to see what it suits and how a request looks before you accept it.">
        <VehiclePicker />
      </Block>
      <Block id="ride-how" eyebrow="Riding" title="How riding works"><Steps steps={RIDE_STEPS} /></Block>
      <div className="pair grid gap-6 lg:grid-cols-2">
        <Block id="need" eyebrow="Before you sign up" title="What you need" lead="Have these ready before you sign up.">
          <Checklist columns={1} items={['A bike, auto, van or mini truck with its registration number', 'A valid driving licence and the papers your vehicle requires', 'A smartphone with location turned on', 'An Indian mobile number']} />
        </Block>
        <Block id="terms" eyebrow="For everyone" title="What every partner agrees to" lead="The same rules for riders, senders and receivers.">
          <Checklist columns={1} items={[
            <>The same <Link className="underline" to="/standards">community standards</Link> apply to everyone</>,
            <>Every request shows its <Link className="underline" to="/pricing">fixed fare</Link> before it is accepted</>,
            <>Contact details are shared only for a job in progress (<Link className="underline" to="/privacy">privacy</Link>)</>,
            'The receiver’s code is entered at the door to finish a delivery',
          ]} />
        </Block>
      </div>
      <Block id="ride-faq" eyebrow="Questions" title="Rider questions"><FaqList items={FAQ_RIDE} /></Block>
      <p className={`${panel} text-subhead`}><strong className="text-[var(--orange-text)]">Beware of franchise scams.</strong> <span className="text-label-2">We never ask for money by phone or message to reserve a franchise, a territory or a rider account.</span></p>
      <CtaBand title="Ready to ride?" text="Sign up with your vehicle details, go on duty when it suits you, and accept only the requests you want.">
        {primary('/signup?role=rider', 'Sign up as a rider')}{secondary('/contact?topic=Fleet%20owner', 'Fleet owners')}
      </CtaBand>
    </>
  )
}

export function Contact() {
  const [params] = useSearchParams()
  const contact = [SUPPORT.phone && <a key="p" className="underline" href={`tel:${SUPPORT.phone}`}>{SUPPORT.phone}</a>, SUPPORT.email && <a key="e" className="underline" href={`mailto:${SUPPORT.email}`}>{SUPPORT.email}</a>].filter(Boolean)
  return (
    <>
      <Hero title="Contact" headline="Talk to us" lead="Ask a question, tell us about your business, or register interest in a planned service. The form is the quickest way to reach us.">
        {secondary('/support', 'Read the answers first')}{secondary('/track', 'Track a parcel')}
      </Hero>
      <nav aria-label="Common topics" className="space-y-3">
        <p className="text-[15px] font-medium">What is it about?</p>
        <ul className="flex flex-wrap gap-2">
          {['General question', 'Business delivery', 'Fleet owner', 'Pickup point', 'Franchise', 'Careers'].filter((t) => TOPICS.includes(t)).map((t) => {
            const on = (params.get('topic') ?? TOPICS[0]) === t
            return <li key={t}><Link to={`/contact?topic=${encodeURIComponent(t)}`} replace preventScrollReset aria-current={on ? 'true' : undefined}
              className={`press inline-flex min-h-11 items-center rounded-full px-4 text-[15px] font-medium ${on ? 'bg-[var(--blue-solid)] text-[var(--on-accent)]' : 'bg-fill text-label'}`}>{t}</Link></li>
          })}
        </ul>
      </nav>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <EnquiryForm topic={params.get('topic') ?? undefined} />
        <aside className="space-y-4" aria-label="Before you write">
          <Checklist title="What to include" columns={1} items={[
            'The tracking number, if it is about a parcel (KP followed by 10 digits)',
            'The areas you are sending between, and the speed you chose',
            'What happened, and when',
          ]} />
          <div className={`${panel} space-y-1 text-subhead`}>
            <h3 className="text-headline">Never share these</h3>
            <p className="text-label-2">Your password or a delivery code. We will never ask for them, and we never send payment links by SMS.</p>
          </div>
          <div className={`${panel} space-y-1 text-subhead`}>
            <h3 className="text-headline">Other ways</h3>
            <ul className="rows">
              <li className="py-2"><p className="font-semibold">A parcel in progress</p><p className="text-label-2">Open it from your dashboard to see the rider’s contact details once accepted.</p>{more('/login', 'Log in')}</li>
              <li className="py-2"><p className="font-semibold">Report a person</p><p className="text-label-2">Use Report on the rider card or the parcel page.</p>{more('/standards', 'Community standards')}</li>
              <li className="pt-2"><p className="font-semibold">Phone and email</p><p className="text-label-2">{contact.length ? contact.flatMap((x, i) => (i ? [' · ', x] : [x])) : 'Not set up yet. Please use the form.'}</p></li>
            </ul>
          </div>
        </aside>
      </div>
    </>
  )
}

export function Careers() {
  return (
    <>
      <Hero title="Careers" headline="Help build delivery people can trust" lead="No openings are listed at the moment. If you would like to work with us, leave your details and the kind of work you are after." >{secondary('/riders', 'Looking to deliver? See riding')}</Hero>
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
      <Hero title="Guides" headline="Practical advice for senders and riders" lead="Packing, choosing a vehicle, and spotting delivery scams. Short reads you can finish in a few minutes." />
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
      <article className={`${panel} space-y-5 [&>section]:max-w-3xl`}>
        {g.sections.map((s) => <section key={s.heading}><h2 className="text-title3">{s.heading}</h2><p className="mt-1 text-body text-label-2">{s.body}</p></section>)}
      </article>
    </>
  )
}

export function Areas() {
  return (
    <>
      <Hero title="Areas we serve" headline="Across Chennai, area to area" facts={[[String(Object.keys(AREAS).length), 'Areas you can choose'], ['Both ends', 'Pickup and drop inside Chennai'], ['Fixed', 'Fare known before you book'], ['Planned', 'Outstation delivery']]} lead="Pickup and drop must both be in Chennai. These are the areas you can choose when booking.">{primary('/signup', 'Send a parcel')}</Hero>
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
      <CtaBand title="Your area is on the list?" text="Book in a few taps. The fare is fixed before you confirm.">{primary('/signup', 'Send a parcel')}{secondary('/pricing', 'Check a fare')}</CtaBand>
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
