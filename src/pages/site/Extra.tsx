import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonClass } from '../../components/ui'
import { Block, Cards, Checklist, CtaBand, FaqList, Hero, Steps, panel } from '../../components/site-blocks'
import * as c from '../../content/site'
import { StatusTimeline } from '../../components/interactive'
import { GUIDES } from '../../content/library'
import { OFFERINGS, slugify } from '../../content/services'
import { AREAS } from '../../lib/config'
import { EXTRA_KG_PAISE, SERVICES, distanceKm, quotePaise, rupees, type Service } from '../../lib/domain'

const primary = (to: string, label: string) => <Link to={to} className={buttonClass()}>{label}</Link>
const secondary = (to: string, label: string) => <Link to={to} className={buttonClass('secondary')}>{label}</Link>


export function HowItWorks() {
  return (
    <>
      <Hero title="How it works" headline="From booking to the receiver’s door" facts={[[String(c.SEND_STEPS.length), 'Steps from booking to delivery'], ['4-digit', 'Code proves the handover'], ['5', 'Wrong tries lock the code'], ['30 kg', 'Maximum per booking']]} lead="What happens at each step, what you see on the tracking page, and who can see what.">{primary('/signup', 'Send a parcel')}{secondary('/pricing', 'See pricing')}</Hero>
      <Block id="send" title="Sending a parcel"><Steps steps={c.SEND_STEPS} /></Block>
      <Block id="status" title="What you see at each step" lead="The same steps appear on the tracking page, which anyone with the tracking number can open.">
        <StatusTimeline />
      </Block>
      <Block id="handover" title="The handover code">
        <div className={`${panel} max-w-none space-y-3 text-callout leading-relaxed text-label-2`}>
          <p>Every parcel has a 4-digit code on the sender’s parcel page. Give it to the receiver, not to anyone else.</p>
          <p>The rider enters the code at the door. The parcel is marked delivered only then. Five wrong tries lock it.</p>
          <p>You can cancel any time before the rider picks the parcel up. <Link className="underline" to="/cancellation">Read the cancellation policy</Link>.</p>
        </div>
      </Block>
      <Block id="privacy" title="Who sees what">
        <Cards items={[
          { title: 'Anyone with the tracking number', text: 'The status only. Names, phones and addresses stay hidden.' },
          { title: 'Sender and assigned rider', text: 'Addresses, receiver details and phone numbers, from acceptance until delivery.' },
          { title: 'Nobody else', text: 'A rider’s vehicle number is stored privately. A rider’s pin shows only while on duty.' },
        ]} />
      </Block>
      <Block id="ride" title="Delivering as a rider"><Steps steps={c.RIDE_STEPS} /></Block>
      <Block id="prepare" title="Before you book">
        <Checklist columns={1} items={[
          <>Parcels up to 30 kg, pickup and drop both inside <Link className="underline" to="/areas">our Chennai areas</Link>.</>,
          <>Check <Link className="underline" to="/prohibited-items">what you cannot send</Link> and <Link className="underline" to="/guides/pack-a-parcel">how to pack</Link>.</>,
          'Payment is in person. The fare is fixed when you book.',
        ]} />
      </Block>
      <Block id="more" title="Questions"><FaqList items={c.FAQ_SEND.slice(0, 5)} /></Block>
      <CtaBand title="Ready to send?" text="Book, choose a rider, and follow the parcel to the door.">{primary('/signup', 'Send a parcel')}{secondary('/pricing', 'See pricing')}</CtaBand>
    </>
  )
}

export function Sitemap() {
  return (
    <>
      <Hero title="Sitemap" lead="Every public page of the site in one place." />
      {c.FOOTER.map((group) => (
        <Block key={group.title} id={`map-${slugify(group.title)}`} title={group.title}>
          <ul className={`${panel} narrow grid gap-1 sm:grid-cols-2`}>
            {group.links.map(([to, label]) => <li key={to}><Link className="inline-flex min-h-11 items-center underline" to={to}>{label}</Link></li>)}
          </ul>
        </Block>
      ))}
      <Block id="map-all-services" title="All services">
        <ul className={`${panel} narrow grid gap-1 sm:grid-cols-2`}>
          {OFFERINGS.map((o) => <li key={o.slug}><Link className="inline-flex min-h-11 items-center underline" to={`/services/${o.slug}`}>{o.name}</Link></li>)}
        </ul>
      </Block>
      <Block id="map-areas" title="Areas">
        <ul className={`${panel} narrow grid gap-1 sm:grid-cols-2`}>
          {Object.keys(AREAS).map((a) => <li key={a}><Link className="inline-flex min-h-11 items-center underline" to={`/areas/${slugify(a)}`}>Parcels from {a}</Link></li>)}
        </ul>
      </Block>
      <Block id="map-guides" title="Guides">
        <ul className={`${panel} narrow grid gap-1 sm:grid-cols-2`}>
          {GUIDES.map((g) => <li key={g.slug}><Link className="inline-flex min-h-11 items-center underline" to={`/guides/${g.slug}`}>{g.title}</Link></li>)}
        </ul>
      </Block>
    </>
  )
}

/** Search across every answer on the support page; shows nothing until the visitor types. */
const all = [...c.FAQ_SEND, ...c.FAQ_MORE, ...c.FAQ_RIDE]
export function HelpSearch() {
  const [q, setQ] = useState('')
  const words = q.toLowerCase().split(/[\s.,?!]+/).filter(Boolean)
  // the same answers, described for search engines
  useEffect(() => {
    const tag = Object.assign(document.createElement('script'), { type: 'application/ld+json' })
    tag.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: all.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) })
    document.head.append(tag)
    return () => tag.remove()
  }, [])
  const hits = words.length ? all.filter((f) => words.every((w) => `${f.q} ${f.a}`.toLowerCase().includes(w))) : []
  return (
    <Block id="search" title="Search the answers">
      <div className={`${panel} narrow space-y-3`}>
        <label className="block text-subhead text-label-2" htmlFor="help-search">What do you need to know?</label>
        <input id="help-search" type="search" className="field" placeholder="For example: cancel, code, weight" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap items-center gap-2" aria-label="Popular searches" role="group">
          <span className="text-footnote text-label-2">Popular:</span>
          {['cancel', 'code', 'weight', 'pay', 'rider', 'insured'].map((w) => (
            <button key={w} type="button" aria-pressed={q === w} onClick={() => setQ(q === w ? '' : w)}
              className={`press inline-flex min-h-11 items-center rounded-full px-3 text-subhead font-medium ${q === w ? 'bg-[var(--blue-solid)] text-[var(--on-accent)]' : 'bg-fill text-label'}`}>{w}</button>
          ))}
        </div>
        <p className="text-footnote text-label-2" role="status" aria-live="polite">{words.length ? `${hits.length} ${hits.length === 1 ? 'answer' : 'answers'} found` : ''}</p>
      </div>
      {hits.length > 0 && <FaqList items={hits} />}
      {words.length > 0 && hits.length === 0 && <p className={`${panel} narrow text-subhead`}>Nothing matches. Try one word, or <Link className="underline" to="/contact">contact us</Link>.</p>}
    </Block>
  )
}

/** One fare worked out line by line with the same function the booking uses, so it cannot drift from the real price. */
export function WorkedExample() {
  const from = AREAS['T. Nagar'], to = AREAS['Velachery'], kg = 5, s = SERVICES.express
  const km = distanceKm(from, to) * 1.3
  const lines: [string, string][] = [
    [`Express base fare`, rupees(s.base)],
    [`Distance, about ${km.toFixed(1)} km at ${rupees(s.perKm)} a km`, rupees(Math.round(km * s.perKm))],
    [`${kg - 1} extra kg at ${rupees(EXTRA_KG_PAISE)}`, rupees((kg - 1) * EXTRA_KG_PAISE)],
  ]
  return (
    <Block id="example" eyebrow="Example" title="A fare, worked out" lead={`${kg} kg from T. Nagar to Velachery, Express.`}>
      <div className={`${panel} narrow space-y-2 text-subhead`}>
        {lines.map(([k, v]) => <p key={k} className="flex justify-between gap-4"><span className="text-label-2">{k}</span><span className="tnum">{v}</span></p>)}
        <p className="flex justify-between gap-4 border-t-[.5px] border-separator pt-2 text-headline"><span>Fare, to the nearest rupee, GST included</span><span className="tnum">{rupees(quotePaise(from, to, kg, 'express'))}</span></p>
      </div>
    </Block>
  )
}

/** Speeds side by side, from the same rate card the booking uses. */
export function SpeedGuide() {
  const rows: [Service, string][] = [['standard', 'Not urgent: the next day is fine.'], ['express', 'Needed the same day.'], ['same_day', 'Needed urgently.']]
  return (
    <Block id="speeds" title="Choose a speed" lead="Every service is booked in the same way. The speed sets the fare and the target time.">
      <Cards items={rows.map(([k, text]) => ({ title: `${SERVICES[k].label}: ${SERVICES[k].eta}`, text: `${text} From ${rupees(SERVICES[k].base)} plus ${rupees(SERVICES[k].perKm)} a km.` }))} />
      <p className="mt-3 text-footnote text-label-2">Times are targets, not guarantees. See <Link className="underline" to="/terms">the terms</Link>.</p>
    </Block>
  )
}
