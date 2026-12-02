import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Block, Hero, panel } from '../components/site-blocks'
import { buttonClass } from '../components/ui'

export default function NotFound() {
  useEffect(() => {
    const m = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' })
    document.head.append(m)
    return () => m.remove()
  }, [])
  return (
    <>
      <Hero title="Page not found" lead="The address may be mistyped, or the page has moved.">
        <Link to="/" className={buttonClass('primary')}>Go home</Link>
        <Link to="/track" className={buttonClass('secondary')}>Track a parcel</Link>
      </Hero>
      <Block id="popular" title="Pages people look for">
        <ul className={`${panel} narrow grid gap-1 sm:grid-cols-2`}>
          {[['/services', 'Services'], ['/pricing', 'Pricing'], ['/how-it-works', 'How it works'], ['/areas', 'Areas we serve'], ['/support', 'Support and FAQ'], ['/sitemap', 'Sitemap']].map(([to, label]) => (
            <li key={to}><Link className="inline-flex min-h-11 items-center underline" to={to}>{label}</Link></li>
          ))}
        </ul>
      </Block>
    </>
  )
}
