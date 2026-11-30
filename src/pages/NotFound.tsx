import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Hero } from '../components/site-blocks'
import { buttonClass } from '../components/ui'

export default function NotFound() {
  useEffect(() => {
    const m = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' })
    document.head.append(m)
    return () => m.remove()
  }, [])
  return (
    <Hero title="Page not found" lead="The address may be mistyped, or the page has moved.">
      <Link to="/" className={buttonClass('primary')}>Go home</Link>
      <Link to="/track" className={buttonClass('secondary')}>Track a parcel</Link>
    </Hero>
  )
}
