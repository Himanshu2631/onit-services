import { useMemo, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import ProviderLayout from '../../components/layout/ProviderLayout'
import ProviderJobDetailDrawer from '../../components/provider/ProviderJobDetailDrawer'
import JobExecutionModal from '../../components/provider/JobExecutionModal'
import ProviderProfilePage from '../../components/provider/profile/ProviderProfilePage'
import PartnerSupportPage from '../../components/provider/support/PartnerSupportPage'
import ProviderNotificationsPage from '../../components/provider/notifications/ProviderNotificationsPage'
import ProviderKycPage from '../../components/provider/kyc/ProviderKycPage'
import ProviderAreasPage from '../../components/provider/areas/ProviderAreasPage'
import ProviderSkillsPage from '../../components/provider/skills/ProviderSkillsPage'
import ProviderReviewsPage from '../../components/provider/reviews/ProviderReviewsPage'
import ProviderEarningsPage from '../../components/provider/earnings/ProviderEarningsPage'
import ProviderJobsPage from '../../components/provider/jobs/ProviderJobsPage'
import ProviderRequestsPage from '../../components/provider/requests/ProviderRequestsPage'
import ProviderOverviewPage from '../../components/provider/overview/ProviderOverviewPage'
import { ErrorNotice, RoleGuard } from '../../components/dashboard/PortalShared'
import { usePlatform } from '../../context/AppContext'
import { ROLE_IDS } from '../../data/roles'

export default function ProviderPortal() {
  const { session, state } = usePlatform()
  const [detailJobId, setDetailJobId] = useState('')
  const [execJobId, setExecJobId] = useState('')
  const [profileDirty, setProfileDirty] = useState(false)

  const isProviderSession = session?.role === ROLE_IDS.PROVIDER
  const providerId = isProviderSession ? session.userId : state.serviceProviders[0].id
  const provider =
    state.serviceProviders.find((p) => p.id === providerId) || state.serviceProviders[0]

  const pendingCount = useMemo(
    () =>
      state.jobs.filter(
        (j) => j.assignedProviderId === provider.id && j.status === 'assigned',
      ).length,
    [state.jobs, provider.id],
  )

  const detailJob = state.jobs.find((j) => j.id === detailJobId) || null

  return (
    <RoleGuard role={ROLE_IDS.PROVIDER}>
      <ProviderLayout
        provider={provider}
        pendingCount={pendingCount}
        confirmBeforeSwitch={() =>
          !profileDirty ||
          window.confirm('You have unsaved profile changes. Discard them and switch technicians?')
        }
      >
        <ErrorNotice />
        <Routes>
          <Route
            index
            element={
              <ProviderOverviewPage
                key={provider.id}
                provider={provider}
                jobs={state.jobs}
                earnings={state.earnings}
                reviews={state.reviews}
                onOpenDetail={(j) => setDetailJobId(j.id)}
                onExecute={(j) => setExecJobId(j.id)}
              />
            }
          />
          <Route
            path="requests"
            element={
              <ProviderRequestsPage
                key={provider.id}
                provider={provider}
                jobs={state.jobs}
              />
            }
          />
          <Route
            path="jobs"
            element={
              <ProviderJobsPage
                key={provider.id}
                provider={provider}
                jobs={state.jobs}
                earnings={state.earnings}
                onOpenDetail={(j) => setDetailJobId(j.id)}
                onExecute={(j) => setExecJobId(j.id)}
              />
            }
          />
          <Route
            path="earnings"
            element={
              <ProviderEarningsPage
                key={provider.id}
                provider={provider}
                jobs={state.jobs}
                earnings={state.earnings}
                onOpenJobDetail={(jobId) => setDetailJobId(jobId)}
              />
            }
          />
          <Route
            path="reviews"
            element={
              <ProviderReviewsPage
                key={provider.id}
                provider={provider}
                jobs={state.jobs}
                reviews={state.reviews}
                onOpenJobDetail={(jobId) => setDetailJobId(jobId)}
              />
            }
          />
          <Route path="skills" element={<ProviderSkillsPage key={provider.id} provider={provider} />} />
          <Route path="areas" element={<ProviderAreasPage key={provider.id} provider={provider} />} />
          <Route path="kyc" element={<ProviderKycPage key={provider.id} provider={provider} />} />
          <Route
            path="support"
            element={
              <PartnerSupportPage
                key={provider.id}
                provider={provider}
                jobs={state.jobs}
              />
            }
          />
          <Route
            path="profile"
            element={
              <ProviderProfilePage
                key={provider.id}
                provider={provider}
                onDirtyChange={setProfileDirty}
              />
            }
          />
          <Route
            path="notifications"
            element={
              <ProviderNotificationsPage
                key={provider.id}
                provider={provider}
                jobs={state.jobs}
                onOpenJobDetail={(jobId) => setDetailJobId(jobId)}
              />
            }
          />
          <Route
            path="*"
            element={
              <ProviderOverviewPage
                key={provider.id}
                provider={provider}
                jobs={state.jobs}
                earnings={state.earnings}
                reviews={state.reviews}
                onOpenDetail={(j) => setDetailJobId(j.id)}
                onExecute={(j) => setExecJobId(j.id)}
              />
            }
          />
        </Routes>

        <ProviderJobDetailDrawer
          job={detailJob}
          providerId={provider.id}
          provider={provider}
          earnings={state.earnings}
          onClose={() => setDetailJobId('')}
          onStartExecution={(j) => setExecJobId(j.id)}
        />

        {execJobId && (
          <JobExecutionModal
            jobId={execJobId}
            providerId={provider.id}
            onClose={() => setExecJobId('')}
          />
        )}
      </ProviderLayout>
    </RoleGuard>
  )
}
