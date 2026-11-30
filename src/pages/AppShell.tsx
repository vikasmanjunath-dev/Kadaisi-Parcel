import { lazy, Suspense } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LayoutDashboard, Map as MapIcon, Search, User, WifiOff } from 'lucide-react'
import { AppProvider, useApp, useAuth } from '../lib/session'
import { configured, db } from '../lib/api'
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

function TabBar() {
  const { data, userId } = useApp()
  const pending = data?.requests.filter((r) => r.status === 'pending' && r.rider_id === userId).length ?? 0
  const path = useLocation().pathname.replace(/\/$/, '')
  return (
    <nav aria-label="Main" className="glass fixed inset-x-0 bottom-0 z-[900] border-t-[.5px] border-separator pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex h-[49px] max-w-[680px]">
        {TABS.map(({ to, label, icon: Icon }) => {
          const active = path === to
          return (
            <li key={to} className="flex-1">
              <NavLink to={to} end className={`press relative flex h-[49px] flex-col items-center justify-center gap-0.5 text-tab font-medium ${active ? 'text-[var(--blue-text)]' : 'text-label-2'}`}>
                {active && <motion.span layoutId="tab" transition={springSnappy} className="absolute top-0 h-0.5 w-8 rounded-full bg-blue" />}
                <Icon size={24} strokeWidth={1.75} fill={active ? 'currentColor' : 'none'} fillOpacity={0.25} aria-hidden />
                {label}
                {to === '/app' && pending > 0 && (
                  <span data-testid="badge" className="absolute left-1/2 top-0.5 ml-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[var(--red-solid)] px-1 text-[11px] font-semibold text-white">
                    <Roll value={pending} /><span className="sr-only"> pending requests</span>
                  </span>
                )}
              </NavLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

function Screens() {
  const location = useLocation()
  const type = useNavigationType()
  const tab = TABS.some((t) => t.to === location.pathname.replace(/\/$/, ''))
  return (
    <>
      <motion.div key={location.pathname} initial={{ opacity: 0, x: tab ? 0 : type === 'POP' ? -24 : 24 }} animate={{ opacity: 1, x: 0 }}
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
      </motion.div>
      <TabBar />
    </>
  )
}

export default function AppShell() {
  const session = useAuth()
  if (!configured) return <div className="p-6"><Empty icon={WifiOff} title="Server not configured" text="Add the Supabase URL and key to .env.local, then restart." /></div>
  if (session === undefined) return <div className="p-5"><Loading /></div>
  if (!session) return <Navigate to="/login" replace />
  return (
    <AppProvider userId={session.user.id} fallback={(error, retry) => (
      <div className="p-5">{error
        ? <Empty icon={WifiOff} title="Can't connect" text={error} action={<div className="flex gap-2"><Button onClick={retry}>Try again</Button><Button variant="secondary" onClick={() => db.auth.signOut()}>Sign out</Button></div>} />
        : <Loading />}</div>
    )}>
      <Screens />
    </AppProvider>
  )
}
