import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import './index.css'
import { applyTheme } from './lib/theme'
import { ToastProvider } from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import SiteLayout from './components/SiteLayout'
import Landing from './pages/Landing'

const page = (name: keyof typeof import('./pages/site/Pages')) => lazy(() => import('./pages/site/Pages').then((m) => ({ default: m[name] })))
const SITE = Object.entries({
  services: 'Services', 'services/:slug': 'ServiceDetail', solutions: 'Solutions', pricing: 'Pricing', areas: 'Areas', 'areas/:slug': 'AreaDetail',
  riders: 'Riders', partners: 'Partners', business: 'Business', about: 'About', careers: 'Careers', guides: 'Guides', 'guides/:slug': 'Guide',
  support: 'Support', contact: 'Contact', 'prohibited-items': 'Prohibited', privacy: 'Privacy', terms: 'Terms', safety: 'Safety',
  cancellation: 'Cancellation', cookies: 'Cookies', standards: 'Standards',
} as const).map(([path, name]) => [path, page(name)] as const)

const NotFound = lazy(() => import('./pages/NotFound'))
const Track = lazy(() => import('./pages/Track'))
const Auth = lazy(() => import('./pages/Auth'))
const AppShell = lazy(() => import('./pages/AppShell'))
const Design = lazy(() => import('./pages/Design'))
const World = lazy(() => import('./pages/World'))

applyTheme()
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <ErrorBoundary>
          <Suspense fallback={<div className="p-6" role="status">Loading…</div>}>
            <Routes>
              <Route element={<SiteLayout />}>
                <Route path="/" element={<Landing />} />
                {SITE.map(([path, Component]) => <Route key={path} path={path} element={<Suspense fallback={<p className="py-10" role="status">Loading…</p>}><Component /></Suspense>} />)}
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
  </StrictMode>,
)
