import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { LazyMotion, MotionConfig } from 'framer-motion'
import { watchErrors } from './lib/report'
import { startTracking } from './lib/publicApi'
// If that file does not arrive (weak signal, or the page is being left), data-still shows everything that would have
// faded in: without the engine it would otherwise stay invisible (see [data-appear] in index.css)
const motionFeatures = () => import('./lib/motion-features').then((r) => r.default)
  .catch(() => { document.documentElement.dataset.still = ''; return new Promise<never>(() => {}) })
import './index.css'
import { followOtherTabs, applyTheme } from './lib/theme'
import { ToastProvider } from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import SiteLayout from './components/SiteLayout'
import { TopOnArrival } from './components/TopOnArrival'
import Landing from './pages/Landing'

const page = (name: keyof typeof import('./pages/site/Pages')) => lazy(() => import('./pages/site/Pages').then((m) => ({ default: m[name] })))
const SITE = Object.entries({
  services: 'Services', 'services/:slug': 'ServiceDetail', solutions: 'Solutions', pricing: 'Pricing', areas: 'Areas', 'areas/:slug': 'AreaDetail',
  riders: 'Riders', partners: 'Partners', business: 'Business', about: 'About', careers: 'Careers', guides: 'Guides', 'guides/:slug': 'Guide',
  support: 'Support', contact: 'Contact', 'prohibited-items': 'Prohibited', privacy: 'Privacy', terms: 'Terms', safety: 'Safety',
  'how-it-works': 'HowItWorks', sitemap: 'Sitemap', cancellation: 'Cancellation', cookies: 'Cookies', standards: 'Standards',
} as const).map(([path, name]) => [path, page(name)] as const)

const NotFound = lazy(() => import('./pages/NotFound'))
const Track = lazy(() => import('./pages/Track'))
const Auth = lazy(() => import('./pages/Auth'))
const AppShell = lazy(() => import('./pages/AppShell'))
const Design = lazy(() => import('./pages/Design'))
const World = lazy(() => import('./pages/World'))

// A new version of the site, once installed, takes over this page too, so no one is left on an older one (whose
// lazily loaded files no longer exist after a deploy): at once while the page is new or out of sight, otherwise at
// the visitor's next move to another page, so nothing half-typed is lost. Coming back to the tab checks for one.
if ('serviceWorker' in navigator) {
  const sw = navigator.serviceWorker, born = performance.now()
  let stale = false
  if (sw.controller) sw.addEventListener('controllerchange', () => { if (document.hidden || performance.now() - born < 20_000) location.reload(); else stale = true }, { once: true })
  const push = history.pushState.bind(history)
  history.pushState = (state, title, url) => { if (stale && url) location.assign(url); else push(state, title, url) }
  addEventListener('visibilitychange', () => { if (!document.hidden) sw.getRegistration().then((r) => r?.update()).catch(() => undefined) })
}
// a file of an older version that a newer deploy no longer has: load the page afresh, once a minute at most, and only
// when the site really has a newer version (a file that failed because the visitor clicked away must not reload anything)
addEventListener('vite:preloadError', async () => {
  const last = Number(sessionStorage.getItem('kp-fresh') ?? 0)
  if (Date.now() - last < 60_000) return
  try {
    // a page being left aborts its preloads and never gets past this wait; a really stale deploy still reloads, 1 s later
    await new Promise((r) => setTimeout(r, 1000))
    const mine = [...document.scripts].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s))
    const live = (await (await fetch('/', { cache: 'no-store' })).text()).match(/\/assets\/index-[^"]+\.js/)?.[0]
    if (mine && live && !mine.endsWith(live)) { sessionStorage.setItem('kp-fresh', String(Date.now())); location.reload() }
  } catch { /* offline, or the page is being left: nothing to do */ }
})

applyTheme()
followOtherTabs()
watchErrors()
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme())

// the other pages are fetched while the visitor reads, so a click on them feels instant
// Log-in and tracking carry the 230 KB database client: a phone fetches them only when a finger or pointer heads for
// one of their links, so the home page scrolls without that much script being parsed under it
const account = () => { import('./pages/Auth').catch(() => undefined); import('./pages/Track').catch(() => undefined) }
const lean = matchMedia('(pointer: coarse)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
const warmPages = () => { import('./pages/site/Pages').catch(() => undefined); if (!lean) account() }
// ... but not while the first screen is still arriving: on a slow link they would share its bandwidth
addEventListener('load', () => setTimeout(() => (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 0)))(warmPages), 3000), { once: true })
if (lean) {
  const intent = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a[href]')
    if (a && /^\/(login|signup|forgot|track|app)\b/.test(a.getAttribute('href') ?? '')) { account(); for (const n of ['touchstart', 'pointerover', 'focusin']) removeEventListener(n, intent) }
  }
  for (const n of ['touchstart', 'pointerover', 'focusin']) addEventListener(n, intent, { passive: true })
}

const tracked = /^\/track\/([A-Za-z0-9]+)\/?$/.exec(location.pathname)
if (tracked) startTracking(tracked[1])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LazyMotion features={motionFeatures} strict>
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <BrowserRouter>
          <TopOnArrival />
          <ErrorBoundary>
          <Suspense fallback={<div className="p-6" role="status"><span className="skeleton block h-40" /><span className="sr-only">Loading…</span></div>}>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route path="/" element={<Landing />} />
                {SITE.map(([path, Component]) => <Route key={path} path={path} element={<Suspense fallback={<div className="py-10" role="status"><span className="skeleton block h-64" /><span className="sr-only">Loading…</span></div>}><Component /></Suspense>} />)}
              </Route>
              <Route path="/track" element={<Track />} />
              <Route path="/track/:awb" element={<Track />} />
              <Route path="/login" element={<Auth mode="login" />} />
              <Route path="/signup" element={<Auth mode="signup" />} />
              <Route path="/forgot" element={<Auth mode="forgot" />} />
              <Route path="/reset" element={<Auth mode="reset" />} />
              <Route path="/design" element={<Design />} />
              <Route path="/world" element={<World />} />
              <Route path="/app/*" element={<AppShell />} />
              <Route element={<SiteLayout />}><Route path="*" element={<Suspense fallback={null}><NotFound /></Suspense>} /></Route>
            </Routes>
          </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </ToastProvider>
    </MotionConfig>
    </LazyMotion>
  </StrictMode>,
)
