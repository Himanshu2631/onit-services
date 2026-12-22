import Header from '../Header'
import Footer from '../Footer'
import { useApp } from '../../context/AppContext'

export default function PublicLayout({ children, flush = false }) {
  const { volatile, recovered, migratedFromV1, dismissRecovered, dismissMigrated } = useApp()

  return (
    <>
      <Header />
      <main className={'frame main-shell min-h-[75vh]' + (flush ? ' main-shell-flush' : '')}>
        {volatile && (
          <div role="alert" className="info info-warning mb-4">
            Storage is unavailable. Changes will last only until the next refresh.
          </div>
        )}
        {!volatile && recovered && (
          <div role="alert" className="info info-warning mb-4 flex flex-wrap items-center justify-between gap-3">
            <span>Some saved demo data could not be read and was restored safely.</span>
            <button type="button" className="action" onClick={dismissRecovered}>
              Dismiss
            </button>
          </div>
        )}
        {!volatile && migratedFromV1 && (
          <div role="status" className="info info-info mb-4 flex flex-wrap items-center justify-between gap-3">
            <span>Your earlier OniT demo bookings and reviews were migrated safely.</span>
            <button type="button" className="action" onClick={dismissMigrated}>
              Dismiss
            </button>
          </div>
        )}
        {children}
      </main>
      <Footer />
    </>
  )
}
