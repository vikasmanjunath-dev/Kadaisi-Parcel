import { useEffect, useRef, useState, lazy, Suspense } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { m } from 'framer-motion'
import { LayoutDashboard, Map as MapIcon, Search, User, WifiOff } from 'lucide-react'
import { AppProvider, useApp, useAuth } from '../lib/session'
import { signOut } from '../lib/signOut'
import { configured } from '../lib/api'
import { Button, Empty, Loading, Roll, springSnappy } from '../components/ui'
import Dashboard from './Dashboard'
import Find from './Find'
import Profile from './Profile'
import Book from './Book'
import ShipmentDetail from './ShipmentDetail'

const MapPage = lazy(() => import('./MapPage'))
const TABS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/find', label: 'Find', icon: Search },
  { to: '/app/map', label: 'Map', icon: MapIcon },
  { to: '/app/profile', label: 'Profile', icon: User },
]

/** A bar along the bottom on a phone; a top bar with the brand on a desktop. */
function TabBar() {
  const { data, userId } = useApp()
  const pending = data?.requests.filter((r) => r.status === 'pending' && r.rider_id === userId).length ?? 0
  const path = useLocation().pathname.replace(/\/$/, '')
  useEffect(() => {
    const badge = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> }
    void (pending ? badge.setAppBadge?.(pending) : badge.clearAppBadge?.())?.catch(() => {})
  }, [pending])
  // signed out, nothing is waiting: the number must not stay on the icon
  useEffect(() => () => { void (navigator as Navigator & { clearAppBadge?: () => Promise<void> }).clearAppBadge?.()?.catch(() => {}) }, [])
  return (
    // the bar is fixed: measure its underline against the bar (layoutRoot), and only when the tab changes (layoutDependency),
    // or content arriving above a scrolled page sends the underline flying
    <m.nav layoutRoot aria-label="Main" className="glass fixed inset-x-0 bottom-0 z-[900] border-t-[.5px] border-separator pb-[env(safe-area-inset-bottom)] lg:bottom-auto lg:top-0 lg:flex lg:items-center lg:border-b-[.5px] lg:border-t-0 lg:px-5 lg:pb-0">
      <Link to="/" className="mr-auto hidden min-h-11 items-center gap-2 text-headline lg:inline-flex"><img src="/icons/icon-192.png" alt="" width={28} height={28} className="rounded-lg" />Kadaisi Parcel</Link>
      <ul className="mx-auto flex h-[49px] max-w-[680px] lg:mx-0 lg:h-[60px] lg:gap-2">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active = path === to
          return (
            <li key={to} className="flex-1 lg:flex-none">
              <NavLink to={to} end className={`press relative flex h-[49px] flex-col items-center justify-center gap-0.5 text-tab font-medium lg:h-[60px] lg:flex-row lg:gap-2 lg:px-4 lg:text-subhead ${active ? 'text-[var(--blue-text)]' : 'text-label-2'}`}>
                {active && <m.span layoutId="tab" layoutDependency={path} transition={springSnappy} className="absolute top-0 h-0.5 w-8 rounded-full bg-blue lg:bottom-0 lg:top-auto" />}
                <Icon className="lg:h-[18px] lg:w-[18px]" size={24} strokeWidth={1.75} fill={active ? 'currentColor' : 'none'} fillOpacity={0.25} aria-hidden />
                {label}
                {to === '/app' && pending > 0 && (
                  <span data-testid="badge" className="absolute left-1/2 top-0.5 ml-2 grid lg:static lg:ml-0 h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--red-solid)] px-1 text-size-caption font-semibold text-white">
                    <Roll value={pending} /><span className="sr-only"> pending requests</span>
                  </span>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </m.nav>
  )
}

/** The browser's own word on whether there is a network at all. */
function useOnline() {
  const [online, set] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => set(true), off = () => set(false)
    addEventListener('online', on); addEventListener('offline', off)
    return () => { removeEventListener('online', on); removeEventListener('offline', off) }
  }, [])
  return online
}

function Screens() {
  const online = useOnline()
  const location = useLocation()
  const type = useNavigationType()
  const arrived = useRef(false)
  useEffect(() => {
    if (!arrived.current) { arrived.current = true; return }
    let tries = 0
    const find = setInterval(() => {
      if (document.activeElement !== document.body || ++tries > 20) return clearInterval(find)
      const heading = document.querySelector<HTMLElement>('main h1')
      if (!heading) return
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
      clearInterval(find)
    }, 50)
    return () => clearInterval(find)
  }, [location.pathname])
  const tab = TABS.some((t) => t.to === location.pathname.replace(/\/$/, ''))
  return (
    <>
      {!online && <p role="status" className="glass fixed inset-x-0 top-[env(safe-area-inset-top)] z-[950] px-4 py-1.5 text-center text-footnote font-semibold lg:top-[60px]">You are offline. This may be out of date.</p>}
      <m.div key={location.pathname} className="lg:pt-[60px]" initial={{ opacity: 0, x: tab ? 0 : type === 'POP' ? -24 : 24 }} animate={{ opacity: 1, x: 0 }}
        transition={tab ? { duration: 0.18 } : { duration: 0.32, ease: [0.32, 0.72, 0, 1] }}>
        <Suspense fallback={<div className="p-5"><Loading /></div>}>
          <Routes location={location}>
            <Route index element={<Dashboard />} />
            <Route path="find" element={<Find />} />
            <Route path="map" element={<MapPage />} />
            <Route path="profile" element={<Profile />} />
            <Route path="book" element={<Book />} />
            <Route path="shipment/:id" element={<ShipmentDetail />} />
            <Route path="*" element={<Navigate to="/app" replace />} />
          </Routes>
        </Suspense>
      </m.div>
      <TabBar />
    </>
  )
}

export default function AppShell() {
  const session = useAuth()
  const { pathname } = useLocation()
  if (!configured) return <div className="p-6"><Empty icon={WifiOff} title="Server not configured" text="Add the Supabase URL and key to .env.local, then restart." /></div>
  if (session === undefined) return <div className="p-5"><Loading /></div>
  if (!session) return <Navigate to="/login" replace state={{ from: pathname }} />
  return (
    <AppProvider userId={session.user.id} fallback={(error, retry) => (
      <div className="p-5">{error
        ? <Empty icon={WifiOff} title="Can't connect" text={error} action={<div className="flex gap-2"><Button onClick={retry}>Try again</Button><Button variant="secondary" onClick={signOut}>Sign out</Button></div>} />
        : <Loading />}</div>
    )}>
      <Screens />
    </AppProvider>
  )
}
