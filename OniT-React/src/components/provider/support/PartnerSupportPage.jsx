import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  computeSupportCounts,
  enrichProviderSupportRequests,
  filterSupportRequests,
  SUPPORT_CATEGORIES,
} from '../../../utils/providerSupport'
import SupportHeroBanner from './SupportHeroBanner'
import QuickAssistanceGrid from './QuickAssistanceGrid'
import SupportRequestsSection from './SupportRequestsSection'
import SupportFaqAccordion from './SupportFaqAccordion'
import SupportRequestDrawer from './SupportRequestDrawer'
import SupportDetailDrawer from './SupportDetailDrawer'
import './providerSupport.css'

export default function PartnerSupportPage({ provider, jobs = [] }) {
  const { state, actions } = usePlatform()
  const toastTimerRef = useRef(null)
  const pendingSaveRef = useRef(null)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerCategory, setDrawerCategory] = useState(SUPPORT_CATEGORIES[0].value)
  const [selectedRequestId, setSelectedRequestId] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [toast, setToast] = useState('')

  // Reset UI state when switching demo technicians
  useEffect(() => {
    setDrawerOpen(false)
    setSelectedRequestId('')
    setStatusFilter('all')
    setSearch('')
  }, [provider?.id])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const enrichedAll = useMemo(
    () =>
      enrichProviderSupportRequests({
        requests: state.providerSupport,
        jobs,
        providerId: provider?.id,
      }),
    [state.providerSupport, jobs, provider?.id],
  )

  // Surface the actual generated request ID from state after RAISE_PROVIDER_SUPPORT commits
  useEffect(() => {
    if (!pendingSaveRef.current) return
    const prevIds = pendingSaveRef.current
    const created = (state.providerSupport || []).find(
      (r) => r.providerId === provider?.id && !prevIds.has(r.id),
    )
    if (created) {
      pendingSaveRef.current = null
      setToast(`Support request saved (#${created.id}).`)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = window.setTimeout(() => setToast(''), 4000)
    }
  }, [state.providerSupport, provider?.id])

  const counts = useMemo(() => computeSupportCounts(enrichedAll), [enrichedAll])

  const filteredRequests = useMemo(
    () => filterSupportRequests(enrichedAll, { statusFilter, search }),
    [enrichedAll, statusFilter, search],
  )

  const selectedRequest = selectedRequestId
    ? enrichedAll.find((r) => r.id === selectedRequestId) || null
    : null

  function openDrawerWithCategory(categoryValue) {
    setDrawerCategory(categoryValue || SUPPORT_CATEGORIES[0].value)
    setDrawerOpen(true)
  }

  function handleSubmitRequest({ category, jobId, description }) {
    pendingSaveRef.current = new Set(
      (state.providerSupport || [])
        .filter((r) => r.providerId === provider?.id)
        .map((r) => r.id),
    )
    actions.raiseProviderSupport({
      providerId: provider.id,
      jobId: jobId || null,
      category,
      description,
    })
    setDrawerOpen(false)
    setStatusFilter('all')
    setSearch('')
  }

  function scrollToRequests() {
    document.getElementById('psp-my-requests')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="partner-support-page">
      {/* 1. Support Hero Banner */}
      <SupportHeroBanner
        providerName={provider?.name}
        onRaiseRequest={() => openDrawerWithCategory(SUPPORT_CATEGORIES[0].value)}
        onScrollToRequests={scrollToRequests}
      />

      {toast && (
        <div className="psp-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Quick Assistance Category Cards */}
      <QuickAssistanceGrid onSelectCategory={openDrawerWithCategory} />

      {/* 3. Two-Column Layout: My Support Requests (65%) + FAQs (35%) */}
      <div className="psp-main-grid">
        <SupportRequestsSection
          totalCount={enrichedAll.length}
          counts={counts}
          filteredRequests={filteredRequests}
          statusFilter={statusFilter}
          search={search}
          onStatusChange={setStatusFilter}
          onSearchChange={setSearch}
          onClearFilters={() => {
            setStatusFilter('all')
            setSearch('')
          }}
          onRaiseRequest={() => openDrawerWithCategory(SUPPORT_CATEGORIES[0].value)}
          onSelectRequest={(req) => setSelectedRequestId(req.id)}
        />

        <SupportFaqAccordion />
      </div>

      {/* 4. Raise Support Request Drawer */}
      <SupportRequestDrawer
        open={drawerOpen}
        initialCategory={drawerCategory}
        jobs={jobs}
        providerId={provider?.id}
        onClose={() => setDrawerOpen(false)}
        onSubmit={handleSubmitRequest}
      />

      {/* 5. Read-Only Request Details Drawer */}
      <SupportDetailDrawer
        request={selectedRequest}
        onClose={() => setSelectedRequestId('')}
      />
    </div>
  )
}
