import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { MapPin } from 'lucide-react'
import { PlatformProvider, useApp } from './context/AppContext'
import { PwaProvider } from './context/PwaContext'
import PwaInstallBanner from './components/pwa/PwaInstallBanner'
import PwaStatusOverlays from './components/pwa/PwaStatusOverlays'
import PublicLayout from './components/layout/PublicLayout'
import HashLegacyRedirect from './components/layout/HashLegacyRedirect'
import ScrollManager from './components/layout/ScrollManager'
import './components/layout/phase1Fixes.css'
import { ErrorBoundary, LoadingState } from './components/common/DashboardUI'
import Home from './pages/Home'
import { RateVisit } from './components/Feedback'
import UnifiedBookingModal from './components/booking/UnifiedBookingModal'
import ServiceCategoryModal from './components/services/ServiceCategoryModal'
import AssistantWidget from './components/assistant/AssistantWidget'
import { Assign } from './pages/Requests'
import { Dialog, Option } from './components/UI'
import { areas, getServiceById, pins, samples } from './data/catalog'
import { mergeBookingDraftOnTaskChange } from './utils/serviceDetails'
import { ROLE_IDS } from './data/roles'
import './style.css'

// Route-level code splitting — keeps homepage bundle lean and avoids loading
// portal/chart/dashboard code until a user navigates to those routes.
const About = lazy(() => import('./pages/About'))
const ServicesPage = lazy(() => import('./pages/public/Services'))
const ServiceCategoryPage = lazy(() => import('./pages/public/ServiceCategoryPage'))
const ReviewsPage = lazy(() => import('./pages/public/Reviews'))
const VlogsPage = lazy(() => import('./pages/public/Vlogs'))
const ContactPage = lazy(() => import('./pages/public/Contact'))
const LoginHub = lazy(() => import('./pages/auth/LoginHub'))
const RoleLogin = lazy(() => import('./pages/auth/RoleLogin'))
const CustomerPortal = lazy(() => import('./pages/customer/CustomerPortal'))
const ClientPortal = lazy(() => import('./pages/client/ClientPortal'))
const OemPortal = lazy(() => import('./pages/oem/OemPortal'))
const ProviderPortal = lazy(() => import('./pages/provider/ProviderPortal'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminPortal = lazy(() => import('./pages/admin/AdminPortal'))
const RequestsPage = lazy(() =>
  import('./pages/Requests').then((mod) => ({ default: mod.Requests })),
)

function RouteFallback() {
  return (
    <div className="frame py-12">
      <LoadingState label="Loading view…" />
    </div>
  )
}

function Overlay() {
  const { modal, close, area, setArea, clearArea, reset, update, open, state } = useApp()
  switch (modal?.kind) {
    case 'category': {
      const svc = getServiceById(modal.serviceId)
      if (!svc) return null
      const modalPin =
        modal.pin || (Number.isInteger(area) ? state.pincodeCoverage[area]?.pincode || '' : '')
      return (
        <ServiceCategoryModal
          service={svc}
          selectedTaskId={modal.taskId || ''}
          pincode={modalPin}
          pinCoverage={state.pincodeCoverage}
          providers={state.serviceProviders}
          jobs={state.jobs}
          onSelectTask={(selectedSvc, selectedTask, taskIdx) => {
            open(
              'booking',
              mergeBookingDraftOnTaskChange(modal.draft, {
                service: selectedSvc,
                task: selectedTask,
                taskIndex: taskIdx,
                pin: modalPin,
                areaIndex: Number.isInteger(modal.location) ? modal.location : area,
              }),
            )
          }}
          onClose={close}
        />
      )
    }
    case 'booking':
      return <UnifiedBookingModal />
    case 'assign':
      return <Assign />
    case 'rate':
      return <RateVisit />
    case 'location':
      return (
        <Dialog title="Choose your area">
          <small>Available service areas in this demo</small>
          {areas.map((name, k) => (
            <Option
              key={name}
              title={name}
              note={pins[k]}
              icon={<MapPin />}
              onClick={() => setArea(k)}
              selected={area === k}
            />
          ))}
          {Number.isInteger(area) && (
            <button
              type="button"
              className="outline-btn w-full"
              onClick={() => {
                clearArea()
                close()
              }}
            >
              Clear selected location
            </button>
          )}
        </Dialog>
      )
    case 'cancel':
      return (
        <Dialog title="Withdraw this request?">
          <p>This closes case #{modal.job.id}. Any simulated advance will be reversed.</p>
          <button
            className="btn"
            onClick={() => {
              update(modal.job.id, { done: true, cancel: true })
              close()
            }}
          >
            Withdraw request
          </button>
          <button className="outline-btn" onClick={close}>
            Keep request
          </button>
        </Dialog>
      )
    case 'reset':
      return (
        <Dialog title="Reset the demo?">
          <p>
            Clear sample requests, role sessions and feedback on this device and restore the initial
            demo data.
          </p>
          <button className="btn" onClick={reset}>
            Clear demo data
          </button>
          <button className="outline-btn" onClick={close}>
            Keep requests
          </button>
        </Dialog>
      )
    case 'help':
      return (
        <Dialog title="Try the service demo">
          <p>
            Explore a sample household in Indirapuram or open one of the four demo role portals from
            Demo login. Fees, technicians, addresses and bookings are fictional.
          </p>
          <div className="info">
            <b>Try a repeat repair</b>
            <ol className="list-decimal pl-5 grid gap-1 mt-2">
              <li>Request a warranty review for a past AC repair.</li>
              <li>Open the internal support desk and review the case.</li>
              <li>Approve an inspection, assign a technician and check My bookings.</li>
            </ol>
          </div>
          <details>
            <summary>How does the search work?</summary>
            <p>
              A local nearest-neighbour classifier uses TF-IDF weights and cosine similarity to
              compare words and word fragments with labelled examples. Rules flag repeat issues.
              Support confirms the follow-up.
            </p>
          </details>
          <small>
            Only use sample details. Nothing is sent to OniT. Demo data stays in this browser.
          </small>
          <button
            className="btn"
            onClick={() => {
              setArea(0)
              open('booking', { location: 0, q: samples[0] })
            }}
          >
            Try the AC example
          </button>
        </Dialog>
      )
    default:
      return null
  }
}

function AppRoutes() {
  return (
    <>
      <HashLegacyRedirect />
      <Suspense fallback={<RouteFallback />}>
        <ScrollManager />
        <Routes>
          {/* Role portals (separate dashboard layout shell, lazy-loaded) */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/*" element={<AdminPortal />} />
          <Route path="/customer/*" element={<CustomerPortal />} />
          <Route path="/client/*" element={<ClientPortal />} />
          <Route path="/oem/*" element={<OemPortal />} />
          <Route path="/provider/*" element={<ProviderPortal />} />

          {/* Public & auth routes */}
          <Route
            path="/"
            element={
              <PublicLayout flush>
                <Home />
              </PublicLayout>
            }
          />
          <Route
            path="/about"
            element={
              <PublicLayout flush>
                <About />
              </PublicLayout>
            }
          />
          <Route
            path="/services"
            element={
              <PublicLayout>
                <ServicesPage />
              </PublicLayout>
            }
          />
          <Route
            path="/services/:categoryId"
            element={
              <PublicLayout>
                <ServiceCategoryPage />
              </PublicLayout>
            }
          />
          <Route
            path="/reviews"
            element={
              <PublicLayout flush>
                <ReviewsPage />
              </PublicLayout>
            }
          />
          <Route
            path="/vlogs"
            element={
              <PublicLayout>
                <VlogsPage />
              </PublicLayout>
            }
          />
          <Route
            path="/contact"
            element={
              <PublicLayout flush>
                <ContactPage />
              </PublicLayout>
            }
          />
          <Route
            path="/login"
            element={
              <PublicLayout>
                <LoginHub />
              </PublicLayout>
            }
          />
          <Route
            path="/login/customer"
            element={
              <PublicLayout>
                <RoleLogin role={ROLE_IDS.CUSTOMER} />
              </PublicLayout>
            }
          />
          <Route
            path="/login/client"
            element={
              <PublicLayout>
                <RoleLogin role={ROLE_IDS.CLIENT} />
              </PublicLayout>
            }
          />
          <Route
            path="/login/oem"
            element={
              <PublicLayout>
                <RoleLogin role={ROLE_IDS.OEM} />
              </PublicLayout>
            }
          />
          <Route
            path="/login/provider"
            element={
              <PublicLayout>
                <RoleLogin role={ROLE_IDS.PROVIDER} />
              </PublicLayout>
            }
          />

          {/* Preserved legacy bookings & internal support desk */}
          <Route
            path="/bookings"
            element={
              <PublicLayout>
                <RequestsPage key="bookings" staff={false} />
              </PublicLayout>
            }
          />
          <Route
            path="/desk"
            element={
              <PublicLayout>
                <RequestsPage key="desk" staff={true} />
              </PublicLayout>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Overlay />
      <AssistantWidget />
      <PwaInstallBanner />
      <PwaStatusOverlays />
    </>
  )
}

createRoot(document.getElementById('root')).render(
  <ErrorBoundary>
    <BrowserRouter>
      <PwaProvider>
        <PlatformProvider>
          <AppRoutes />
        </PlatformProvider>
      </PwaProvider>
      <Analytics />
    </BrowserRouter>
  </ErrorBoundary>,
)
