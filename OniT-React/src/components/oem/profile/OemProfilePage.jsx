import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  buildOemCategoryRows,
  computeOemProfileGlance,
  normalizeOemProfilePayload,
} from '../../../utils/oemProfile'
import OemIdentityBanner from './OemIdentityBanner'
import OemInfoCard from './OemInfoCard'
import OemPrimaryContactCard from './OemPrimaryContactCard'
import OemCategoriesCard from './OemCategoriesCard'
import OemOperationalSummary from './OemOperationalSummary'
import OemProfileEditDrawer from './OemProfileEditDrawer'
import './oemProfile.css'

export default function OemProfilePage({
  oem,
  products = [],
  jobs = [],
  selectedCategory = 'all',
}) {
  const { state, actions } = usePlatform()
  const [editOpen, setEditOpen] = useState(false)
  const [focusTarget, setFocusTarget] = useState('company')
  const [toast, setToast] = useState('')
  const lastTriggerRef = useRef(null)
  const toastTimerRef = useRef(null)

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const categoryRows = useMemo(
    () => buildOemCategoryRows(oem, products),
    [oem, products],
  )
  const glance = useMemo(
    () =>
      computeOemProfileGlance({
        oem,
        products,
        jobs,
        pincodeCoverage: state.pincodeCoverage,
        selectedCategory,
      }),
    [oem, products, jobs, state.pincodeCoverage, selectedCategory],
  )

  function handleOpenEdit(target = 'company') {
    lastTriggerRef.current = document.activeElement
    setFocusTarget(target)
    setEditOpen(true)
  }

  function handleCloseEdit() {
    setEditOpen(false)
    window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
  }

  function handleSave(draft) {
    if (!oem?.id) return
    actions.updateOemProfile(normalizeOemProfilePayload(oem.id, draft))
    setEditOpen(false)
    setToast('Manufacturer profile updated and saved locally.')
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
    window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
  }

  return (
    <div className="oem-profile">
      {/* 1. Page Header */}
      <header className="omp-page-head">
        <div>
          <h1 className="omp-page-title">Company Profile</h1>
          <p className="omp-page-subtitle">
            Manage your manufacturer details, business contacts and product portfolio.
          </p>
        </div>

        {toast && (
          <div className="omp-toast" role="status" aria-live="polite">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{toast}</span>
          </div>
        )}
      </header>

      {/* 2. Dark Teal Manufacturer Identity Banner */}
      <OemIdentityBanner
        oem={oem}
        categoryCount={categoryRows.length}
        onEdit={handleOpenEdit}
      />

      {/* 3. Responsive Two-Column Layout (60% / 40%) */}
      <div className="omp-layout-grid">
        <div className="omp-col-main">
          <OemInfoCard
            oem={oem}
            categoryCount={categoryRows.length}
            onEdit={handleOpenEdit}
          />
          <OemOperationalSummary glance={glance} />
        </div>

        <aside className="omp-col-side" aria-label="Primary contact and product categories">
          <OemPrimaryContactCard oem={oem} onEditContact={handleOpenEdit} />
          <OemCategoriesCard categories={categoryRows} />
        </aside>
      </div>

      {/* 8. Right-Side Profile Editing Drawer */}
      <OemProfileEditDrawer
        open={editOpen}
        oem={oem}
        focusTarget={focusTarget}
        onClose={handleCloseEdit}
        onSave={handleSave}
      />
    </div>
  )
}
