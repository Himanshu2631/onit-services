import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Info, MapPin, X } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import { computeProviderOverviewBundle } from '../../../utils/providerOverview'
import { AcceptJobModal, DeclineJobModal, RequestDetailsDrawer } from '../requests/RequestModalsAndDrawer'
import '../requests/providerRequests.css'
import '../jobs/providerJobs.css'
import OverviewHeaderAndSummary from './OverviewHeaderAndSummary'
import OverviewFeaturedCard from './OverviewFeaturedCard'
import OverviewWalletCard from './OverviewWalletCard'
import {
  OverviewAttentionCard,
  OverviewIncomingRequests,
  OverviewProfileReadiness,
  OverviewRecentJobs,
  OverviewTodaysSchedule,
} from './OverviewSideAndBottom'
import './providerOverview.css'

export default function ProviderOverviewPage({
  provider,
  jobs = [],
  earnings = [],
  reviews = [],
  onOpenDetail,
  onExecute,
}) {
  const { state, actions } = usePlatform()
  const toastTimerRef = useRef(null)

  const [hideAmounts, setHideAmounts] = useState(false)
  const [detailReqId, setDetailReqId] = useState('')
  const [acceptTarget, setAcceptTarget] = useState(null)
  const [declineTarget, setDeclineTarget] = useState(null)
  const [directionsJob, setDirectionsJob] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    setDetailReqId('')
    setAcceptTarget(null)
    setDeclineTarget(null)
    setDirectionsJob(null)
  }, [provider?.id])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const bundle = useMemo(
    () =>
      computeProviderOverviewBundle({
        provider,
        jobs,
        earnings,
        reviews,
        providerKyc: state.providerKyc,
        providerSupport: state.providerSupport,
        pincodeCoverage: state.pincodeCoverage,
      }),
    [provider, jobs, earnings, reviews, state.providerKyc, state.providerSupport, state.pincodeCoverage],
  )

  const activeReq = detailReqId
    ? bundle.incomingTop3.find((r) => r.id === detailReqId) || null
    : null

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleConfirmAccept(req) {
    actions.acceptJob(req.id, provider.id)
    setAcceptTarget(null)
    showToast('Job accepted and added to your schedule.')
  }

  function handleConfirmDecline(req, reason) {
    actions.rejectJob(req.id, provider.id, reason || '')
    setDeclineTarget(null)
    showToast(`Request #${req.ref} declined and returned to queue.`)
  }

  return (
    <div className="prov-overview-page">
      {/* 1. Open Greeting & Compact Soft Mint Summary Strip */}
      <OverviewHeaderAndSummary
        providerName={provider?.name}
        summarySentence={bundle.summarySentence}
        todayLabel={bundle.todayLabel}
        kpis={bundle.kpis}
      />

      {toast && (
        <div className="pov-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Responsive 65/35 Dashboard Grid with independent vertical stacks */}
      <div className="pov-layout">
        <div className="pov-col-main">
          <div className="pov-area-featured">
            <OverviewFeaturedCard
              job={bundle.featuredJob}
              dashState={bundle.dashState}
              completedTodayCount={bundle.kpis.completedToday}
              todayEarnings={bundle.earningsSnapshot.today}
              hideAmounts={hideAmounts}
              onStartOrContinue={(j) => onExecute(j)}
              onViewDetails={(j) => onOpenDetail(j)}
              onDirections={setDirectionsJob}
              onGoOnline={() => actions.setProviderAvailability(provider.id, 'available')}
              onReviewTopRequest={() =>
                bundle.incomingTop3[0] && setDetailReqId(bundle.incomingTop3[0].id)
              }
            />
          </div>

          {bundle.incomingTotal > 0 && (
            <div className="pov-area-requests">
              <OverviewIncomingRequests
                requests={bundle.incomingTop3}
                total={bundle.incomingTotal}
                hideAmounts={hideAmounts}
                onReviewRequest={(req) => setDetailReqId(req.id)}
              />
            </div>
          )}

          {bundle.recentJobs.length > 0 && (
            <div className="pov-area-recent">
              <OverviewRecentJobs
                jobs={bundle.recentJobs}
                hideAmounts={hideAmounts}
                onOpenJob={(j) => onOpenDetail(j)}
              />
            </div>
          )}
        </div>

        <div className="pov-col-side">
          <div className="pov-area-wallet">
            <OverviewWalletCard
              earningsSnapshot={bundle.earningsSnapshot}
              pendingAmount={bundle.pendingAmount}
              hideAmounts={hideAmounts}
              onTogglePrivacy={() => setHideAmounts((v) => !v)}
            />
          </div>

          <div className="pov-area-schedule">
            <OverviewTodaysSchedule
              schedule={bundle.todaysSchedule}
              featuredJobId={bundle.featuredJob?.id || ''}
            />
          </div>

          <div className="pov-area-attention">
            <OverviewAttentionCard
              items={bundle.attentionItems}
              hideAmounts={hideAmounts}
            />
          </div>

          {bundle.showProfileCard && (
            <div className="pov-area-profile">
              <OverviewProfileReadiness completeness={bundle.completeness} />
            </div>
          )}
        </div>
      </div>

      {/* Reused Request Details Drawer & Confirmation Modals */}
      <RequestDetailsDrawer
        request={activeReq}
        onClose={() => setDetailReqId('')}
        onAcceptPrompt={setAcceptTarget}
        onDeclinePrompt={setDeclineTarget}
      />
      <AcceptJobModal
        request={acceptTarget}
        onBack={() => setAcceptTarget(null)}
        onConfirm={handleConfirmAccept}
      />
      <DeclineJobModal
        request={declineTarget}
        onKeep={() => setDeclineTarget(null)}
        onConfirm={handleConfirmDecline}
      />

      {/* Honest Area-Level Directions Preview */}
      {directionsJob && (
        <div className="pjb-modal-layer" role="dialog" aria-modal="true" aria-label="Service area preview">
          <button
            type="button"
            className="pjb-backdrop"
            aria-label="Close"
            onClick={() => setDirectionsJob(null)}
          />
          <div className="pjb-modal-card">
            <div className="pjb-modal-head">
              <h2>Service area preview</h2>
              <button type="button" className="pjb-modal-close" aria-label="Close" onClick={() => setDirectionsJob(null)}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="pjb-dir-box">
              <MapPin size={18} aria-hidden="true" />
              <div>
                <strong>{directionsJob.areaName || 'Service area'}</strong>
                <span className="tabular-nums">PIN {directionsJob.pincode}</span>
                {directionsJob.acceptedOrLater && <small>{directionsJob.locationText}</small>}
              </div>
            </div>
            <div className="pjb-dir-note" role="note">
              <Info size={15} aria-hidden="true" />
              <span>
                Demo addresses are fictional and are never sent to external mapping services. Exact
                GPS coordinates and travel ETA are not connected in this prototype.
              </span>
            </div>
            <div className="pjb-modal-actions">
              <button type="button" className="pjb-btn-primary" onClick={() => setDirectionsJob(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
