import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, Moon, ShieldAlert, Sun, X } from 'lucide-react'
import FilmBackground from './FilmBackground'
import { buttonClass } from './ui'
import { Block, Cards } from './site-blocks'
import { ALERT, FOOTER, NAV } from '../content/site'
import { APP_NAME } from '../lib/config'
import { getTheme, setTheme } from '../lib/theme'

const EXPLORE = [
  ['/services', 'Services', 'Everything available now and what is planned.'],
  ['/pricing', 'Pricing', 'Instant quote and sample fares.'],
  ['/areas', 'Areas', 'The ten areas you can send between.'],
  ['/guides', 'Guides', 'Packing, vehicles and avoiding scams.'],
  ['/riders', 'Riding', 'Earn with your own vehicle.'],
  ['/contact', 'Contact', 'Ask a question or register interest.'],
]

export default function SiteLayout() {
  const [watching, setWatching] = useState(() => new URLSearchParams(window.location.search).has('watch'))
  const [menu, setMenu] = useState(false)
  // the website is dark unless the visitor chooses light; the choice is shared with the app
  const [light, setLight] = useState(() => getTheme() === 'light')
  const switchTheme = () => { setTheme(light ? 'dark' : 'light'); setLight(!light) }
  const { pathname } = useLocation()
  useEffect(() => { setMenu(false); window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    document.body.style.background = light ? '#F2F2F7' : '#000'
    return () => { document.body.style.background = '' }
  }, [light])
  const link = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-11 items-center px-3 text-subhead ${isActive ? 'font-semibold text-label underline underline-offset-8' : 'text-label-2'}`

  return (
    <div className={`${light ? 'force-light' : 'force-dark'} site min-h-screen`}>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-btn focus:bg-surface focus:p-3">Skip to content</a>
      <FilmBackground watching={watching} setWatching={setWatching} />
      <div className={`transition-opacity duration-300 ${watching ? 'invisible opacity-0' : 'opacity-100'}`}>
        <header className="glass sticky top-0 z-30 border-b-[.5px] border-separator pt-[env(safe-area-inset-top)]">
          <div className="gutter mx-auto flex h-[60px] max-w-[1040px] items-center gap-2">
            <Link to="/" className="mr-auto inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-headline text-label"><img src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-lg ring-1 ring-white/15" />{APP_NAME}</Link>
            <nav aria-label="Site" className="hidden lg:flex">{NAV.map((n) => <NavLink key={n.to} to={n.to} className={link}>{n.label}</NavLink>)}</nav>
            <button type="button" className="press grid h-11 w-11 place-items-center rounded-full text-label hover:bg-fill" onClick={switchTheme} aria-pressed={light} aria-label="Light theme" title={light ? 'Switch to dark' : 'Switch to light'}>
              {light ? <Moon size={20} strokeWidth={1.75} aria-hidden /> : <Sun size={20} strokeWidth={1.75} aria-hidden />}
            </button>
            <Link to="/login" className="press inline-flex h-11 items-center whitespace-nowrap px-3 text-subhead font-semibold text-label">Log in</Link>
            <Link to="/signup" className={`${buttonClass('primary', true)} !h-11 whitespace-nowrap max-[379px]:!hidden`}>Sign up</Link>
            <button type="button" className="grid h-11 w-11 place-items-center text-label lg:hidden" aria-expanded={menu} aria-controls="menu" aria-label="Menu" onClick={() => setMenu(!menu)}>
              {menu ? <X strokeWidth={1.75} /> : <Menu strokeWidth={1.75} />}
            </button>
          </div>
          {menu && (
            <nav id="menu" aria-label="Site menu" className="gutter flex flex-col bg-surface pb-3 lg:hidden">
              {NAV.map((n) => <NavLink key={n.to} to={n.to} className={link}>{n.label}</NavLink>)}
              <NavLink to="/signup" className={(s) => `${link(s)} min-[380px]:hidden`}>Sign up</NavLink>
            </nav>
          )}
        </header>

        <main id="content" className="gutter mx-auto min-h-screen max-w-[1040px] space-y-8 pb-8 lg:space-y-20 lg:pb-20">
          <Outlet />
        </main>

        {pathname !== '/' && (
          <aside aria-label="Explore" className="gutter mx-auto max-w-[1040px] pb-8 lg:pb-20">
            <Block id="explore" title="Keep exploring" lead="More about what we deliver, what it costs and how to reach us.">
              <Cards items={EXPLORE.map(([to, title, text]) => ({ title, text, extra: <Link to={to} className="inline-flex min-h-11 items-center font-bold text-[var(--blue-text)]">Open {title.toLowerCase()} →</Link> }))} />
            </Block>
          </aside>
        )}

        <footer className="glass border-t-[.5px] border-separator pb-24">
          <div className="gutter mx-auto max-w-[1040px] py-8">
            <p className="mb-6 flex gap-2 text-footnote text-label-2"><ShieldAlert size={18} strokeWidth={1.75} className="shrink-0 text-[var(--orange-text)]" aria-hidden />{ALERT}</p>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {FOOTER.map((c) => (
                <nav key={c.title} aria-label={c.title}>
                  <h2 className="text-headline">{c.title}</h2>
                  <ul>{c.links.map(([to, label]) => <li key={label}><Link to={to} className="inline-flex min-h-11 items-center text-subhead text-label-2">{label}</Link></li>)}</ul>
                </nav>
              ))}
            </div>
            <p className="mt-6 text-footnote text-label-2">© {new Date().getFullYear()} {APP_NAME} · Chennai</p>
          </div>
        </footer>
      </div>
    </div>
  )
}
