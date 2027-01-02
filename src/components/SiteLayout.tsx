import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { Menu, Monitor, Moon, Search, ShieldAlert, Sun, X } from 'lucide-react'
import FilmBackground from './FilmBackground'
import { buttonClass } from './ui'
import { Block, Cards } from './site-blocks'
import { ALERT, FOOTER, NAV } from '../content/site'
import { APP_NAME } from '../lib/config'
import { THEME_KEY, applyTheme, getTheme, setTheme, type Theme } from '../lib/theme'

const SearchPalette = lazy(() => import('./SearchPalette'))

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
  const [finding, setFinding] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      // closing the menu from inside it would otherwise drop the keyboard back to the top of the page
      if (e.key === 'Escape') { if (document.getElementById('menu')?.contains(document.activeElement)) menuButton.current?.focus(); setMenu(false) }
      const typing = e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey)) { e.preventDefault(); setFinding(true) }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  // System, Light or Dark; the choice is shared with the app
  const [theme, choose] = useState<Theme>(getTheme)
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)')
    const changed = () => { setSystemDark(query.matches); applyTheme() }
    const otherTab = (e: StorageEvent) => { if (e.key === THEME_KEY) { choose(getTheme()); applyTheme() } }
    query.addEventListener('change', changed)
    addEventListener('storage', otherTab)
    return () => { query.removeEventListener('change', changed); removeEventListener('storage', otherTab) }
  }, [])
  const [road, setRoad] = useState(false) // the 3D home is a night film: dark whatever the theme
  const light = !road && (theme === 'light' || (theme === 'system' && !systemDark))
  const NEXT: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' }
  const NAMES: Record<Theme, string> = { system: 'System', light: 'Light', dark: 'Dark' }
  const ThemeIcon = { system: Monitor, light: Sun, dark: Moon }[theme]
  const switchTheme = () => { setTheme(NEXT[theme]); choose(NEXT[theme]) }
  const { pathname, hash } = useLocation()
  const back = useRef(false)
  back.current = useNavigationType() === 'POP'
  useEffect(() => {
    // one address per page for search engines, whatever query or trailing slash it was reached with
    const link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]') ?? document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'canonical' }))
    link.href = `https://kadaisi-parcel.vercel.app${pathname.replace(/(.)\/+$/, '$1')}`
    return () => link.remove()
  }, [pathname])
  // before the new page is painted, so it never shows for a moment at the old scroll position; going back or forward
  // is left to the browser, which returns the reader to the place they left
  useLayoutEffect(() => { setMenu(false); if (!back.current) window.scrollTo(0, 0) }, [pathname])
  useEffect(() => {
    if (!hash) return
    // the section may arrive a moment later, with its lazily loaded page
    let tries = 0
    const find = setInterval(() => {
      const target = document.getElementById(hash.slice(1))
      if (target) target.closest('section')?.scrollIntoView()
      if (target || ++tries > 40) clearInterval(find)
    }, 50)
    return () => clearInterval(find)
  }, [pathname, hash])
  useEffect(() => {
    document.body.style.background = light ? '#F2F2F7' : '#000'
    return () => { document.body.style.background = '' }
  }, [light])
  const link = ({ isActive }: { isActive: boolean }) => `inline-flex min-h-11 items-center px-3 text-subhead ${isActive ? 'font-semibold text-label underline underline-offset-8' : 'text-label-2'}`

  // the two entries that follow this page in the list, so a page never points back at itself
  const here = EXPLORE.findIndex(([to]) => pathname.startsWith(to))
  const related = [1, 2].map((i) => EXPLORE[(here + i) % EXPLORE.length])

  return (
    <div className={`${light ? 'force-light' : 'force-dark'} site ${pathname === '/' ? '' : 'page'} min-h-screen`} data-watching={watching || undefined}>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-btn focus:bg-surface focus:p-3">Skip to content</a>
      <FilmBackground watching={watching} setWatching={setWatching} pin={pathname === '/'} light={light} onRoad={setRoad} />
      {pathname !== '/' && !watching && <div aria-hidden className="page-canvas" />}{/* inner pages read on a calm canvas, not over the film */}
      <div className={`transition-opacity duration-300 ${watching ? 'invisible opacity-0' : 'opacity-100'}`}>
        <header className="glass sticky top-0 z-30 border-b-[.5px] border-separator pt-[env(safe-area-inset-top)]">
          <div className="gutter mx-auto flex h-[60px] max-w-[1180px] items-center gap-2 max-[439px]:gap-1">
            <Link to="/" className="mr-auto inline-flex min-h-11 min-w-0 items-center gap-2 whitespace-nowrap text-headline text-label max-[439px]:!text-subhead"><img src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-lg max-[359px]:hidden ring-1 ring-white/15" /><span className="truncate">{APP_NAME}</span></Link>
            <nav aria-label="Site" className="hidden lg:flex">{NAV.map((n) => <NavLink key={n.to} to={n.to} className={link}>{n.label}</NavLink>)}</nav>
            <button type="button" className="press grid h-11 w-11 shrink-0 place-items-center rounded-full text-label hover:bg-fill max-[379px]:hidden" onClick={() => setFinding(true)} aria-label="Search the site" aria-haspopup="dialog" title="Search (Ctrl K or /)"><Search size={20} strokeWidth={1.75} aria-hidden /></button>
            <button type="button" className="press grid h-11 w-11 shrink-0 place-items-center rounded-full text-label hover:bg-fill" onClick={switchTheme} aria-label={`Theme: ${NAMES[theme]}`} title={`Theme: ${NAMES[theme]}. Change to ${NAMES[NEXT[theme]]}`}>
              <ThemeIcon size={20} strokeWidth={1.75} aria-hidden />
            </button>
            <Link to="/login" className="press inline-flex h-11 min-w-11 shrink-0 items-center justify-center whitespace-nowrap px-3 text-subhead font-semibold text-label max-[439px]:px-2">Log in</Link>
            <Link to="/signup" className={`${buttonClass('primary', true)} !h-11 whitespace-nowrap max-[511px]:!hidden`}>Sign up</Link>
            <button ref={menuButton} type="button" className="grid h-11 w-11 shrink-0 place-items-center text-label lg:hidden" aria-expanded={menu} aria-controls="menu" aria-label="Menu" onClick={() => setMenu(!menu)}>
              {menu ? <X strokeWidth={1.75} /> : <Menu strokeWidth={1.75} />}
            </button>
          </div>
          {menu && (
            <nav id="menu" aria-label="Site menu" className="gutter flex flex-col bg-surface pb-3 lg:hidden" onClick={(e) => { if ((e.target as HTMLElement).closest('a')) setMenu(false) }}>
              {NAV.map((n) => <NavLink key={n.to} to={n.to} className={link}>{n.label}</NavLink>)}
              <NavLink to="/signup" className={(s) => `${link(s)} min-[512px]:hidden`}>Sign up</NavLink>
              <button type="button" className={`${link({ isActive: false })} min-[380px]:hidden`} aria-haspopup="dialog" onClick={() => { setMenu(false); setFinding(true) }}>Search the site</button>
            </nav>
          )}
        </header>
        {finding && <Suspense fallback={null}><SearchPalette onClose={() => setFinding(false)} /></Suspense>}

        <main id="content" key={pathname} tabIndex={-1} className={`outline-none gutter mx-auto min-h-screen ${pathname === '/' ? '' : 'page-in'} ${pathname === '/' ? '' : 'max-w-[1180px] space-y-16 pb-16 lg:space-y-28 lg:pb-28'}`}>
          <Outlet />
        </main>

        {pathname !== '/' && (
          <aside aria-label="Explore" className="gutter mx-auto max-w-[1180px] pb-16 lg:pb-28">
            <Block id="explore" title="Keep exploring" lead="More about what we deliver, what it costs and how to reach us.">
              <Cards columns="md:grid-cols-2" items={related.map(([to, title, text]) => ({ title, text, extra: <Link to={to} className="inline-flex min-h-11 items-center font-bold text-[var(--blue-text)]">Open {title.toLowerCase()} →</Link> }))} />
            </Block>
          </aside>
        )}

        <footer className="glass border-t-[.5px] border-separator pb-24">
          <div className="gutter mx-auto max-w-[1180px] py-8">
            <p className="mb-6 flex gap-2 text-footnote text-label-2"><ShieldAlert size={18} strokeWidth={1.75} className="shrink-0 text-[var(--orange-text)]" aria-hidden />{ALERT}</p>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {FOOTER.map((c) => (
                <nav key={c.title} aria-label={c.title}>
                  <h2 className="text-headline">{c.title}</h2>
                  <ul>{c.links.map(([to, label]) => <li key={label}><Link to={to} className="inline-flex min-h-11 min-w-11 items-center text-subhead text-label-2">{label}</Link></li>)}</ul>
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
