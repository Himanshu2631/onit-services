import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getServiceById, warrantyDays } from '../../../data/catalog'
import { usePlatform } from '../../../context/AppContext'
import { buildAttentionItems, selectOverviewSections } from '../../../utils/customerOverview'
import {
  loadReviewDrafts,
  reconcileTagsForRating,
  saveReviewDrafts,
} from '../../../utils/customerReviews'
import BookingDetailsDrawer from '../BookingDetailsDrawer'
import OverviewGreeting from './OverviewGreeting'
import OverviewStats from './OverviewStats'
import ActiveServiceCard from './ActiveServiceCard'
import WeeklySchedule from './WeeklySchedule'
import AttentionPanel from './AttentionPanel'
import RecentBookingsTable from './RecentBookingsTable'
import './customerOverview.css'

const getServiceName = (id) => getServiceById(id)?.name || id

export default function CustomerOverview() {
  const { session, state, selectors, open } = usePlatform()
  const navigate = useNavigate()
  const [drawerState, setDrawerState] = useState({ jobId: '', initialPanel: '' })

  const metrics = selectors.metricsForSession(session)
  const jobs = useMemo(
    () => selectors.jobsForSession(session),
    [selectors, session],
  )
  const { primary, excludedIds } = useMemo(
    () => selectOverviewSections({ jobs }),
    [jobs],
  )
  const pendingReviewJobs = selectors.pendingReviewsForCustomer(session.userId)
  const pendingReviewIds = useMemo(
    () => new Set(pendingReviewJobs.map((j) => j.id)),
    [pendingReviewJobs],
  )
  const openComplaints = useMemo(
    () =>
      selectors
        .complaintsForSession(session)
        .filter((c) => c.status !== 'resolved')
        .map((c) => {
          const linked = jobs.find((j) => j.id === c.jobId)
          const svcName = linked ? getServiceName(linked.serviceId) : ''
          return {
            ...c,
            jobRef: c.jobRef || linked?.ref || '',
            displayTitle: svcName ? `${svcName} complaint` : c.category || 'Open complaint',
          }
        }),
    [selectors, session, jobs],
  )

  const repeatEligibleJob = useMemo(
    () =>
      jobs.find(
        (j) =>
          j.status === 'completed' &&
          typeof j.completedAt === 'number' &&
          Math.max(0, warrantyDays - Math.floor((Date.now() - j.completedAt) / 86400000)) > 0,
      ) || null,
    [jobs],
  )

  const attentionItems = useMemo(
    () =>
      buildAttentionItems({
        openComplaints,
        pendingReviewJobs,
        repeatEligibleJob,
        getServiceName,
        warrantyDays,
      }),
    [openComplaints, pendingReviewJobs, repeatEligibleJob],
  )

  const drawerJob = drawerState.jobId
    ? jobs.find((j) => j.id === drawerState.jobId) || null
    : null

  function handleOpenDetails(job, initialPanel = '') {
    if (!job?.id) return
    setDrawerState({ jobId: job.id, initialPanel })
  }

  function handleInlineReviewRating(job, stars) {
    if (!job?.id || !session?.userId) return
    const existing = loadReviewDrafts(session.userId)
    const cur = existing[job.id] || { stars: 0, tags: [], comment: '' }
    saveReviewDrafts(session.userId, {
      ...existing,
      [job.id]: {
        ...cur,
        stars,
        tags: reconcileTagsForRating(cur.tags, stars),
      },
    })
    navigate(`/customer/reviews?jobId=${encodeURIComponent(job.id)}`)
  }

  return (
    <div className="customer-overview">
      {/* 1. Personalised Contextual Greeting */}
      <OverviewGreeting
        fullName={session?.name}
        jobs={jobs}
        pendingReviewCount={pendingReviewJobs.length}
        getServiceName={getServiceName}
      />

      {/* 2. Four Individual Interactive Summary Cards */}
      <OverviewStats metrics={metrics} />

      {/* 3. Two-Column Dashboard Content (62% Main / 38% Secondary) */}
      <div className="co-main-grid">
        <div className="co-col-main">
          <ActiveServiceCard
            job={primary}
            providers={state.serviceProviders}
            onOpenDetails={handleOpenDetails}
          />
          <RecentBookingsTable
            jobs={jobs}
            excludeIds={excludedIds}
            pendingReviewIds={pendingReviewIds}
            onRebook={(job) => open('booking', { rebookJob: job })}
            onSelectJob={(job) => handleOpenDetails(job)}
          />
        </div>

        <aside className="co-col-side" aria-label="Schedule and attention items">
          <WeeklySchedule
            jobs={jobs}
            primaryJob={primary}
            onSelectJob={(job) => handleOpenDetails(job)}
          />
          <AttentionPanel
            items={attentionItems}
            onFollowUp={(job) =>
              open('booking', {
                previous: job,
                q: 'Same issue after my last visit',
              })
            }
            onSelectReviewRating={handleInlineReviewRating}
          />
        </aside>
      </div>

      {/* Existing Booking Details Drawer — inspect appointments/history without leaving Overview */}
      <BookingDetailsDrawer
        job={drawerJob}
        pendingReviewIds={pendingReviewIds}
        initialPanel={drawerState.initialPanel}
        onClose={() => setDrawerState({ jobId: '', initialPanel: '' })}
      />
    </div>
  )
}
