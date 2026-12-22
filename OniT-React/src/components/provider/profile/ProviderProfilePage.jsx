import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Eye } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import { computeProviderReviews, computeProviderSummary } from '../../../utils/providerAnalytics'
import { computeKycSummary } from '../../../utils/providerKyc'
import {
  buildCustomerPreviewData,
  computeProviderProfileCompleteness,
  extractProfileDraft,
  getProviderKycStatus,
  getProviderLocationLabel,
  getProviderServiceAreas,
  getProviderSkillNames,
  getProviderSpecialisation,
  isProviderProfileDirty,
  validateProviderProfileDraft,
} from '../../../utils/providerProfile'
import ProfileBanner from './ProfileBanner'
import PersonalInfoCard, { EditProfileDrawer, ProfileBioCard } from './PersonalInfoCard'
import ProfileCompletenessCard from './ProfileCompletenessCard'
import {
  KycStatusCard,
  ServiceAreasCard,
  SkillsExpertiseCard,
} from './ProfileHighlights'
import CustomerPreviewDrawer from './CustomerPreviewDrawer'
import './providerProfile.css'

export default function ProviderProfilePage({ provider, onDirtyChange }) {
  const { state, actions } = usePlatform()
  const navigate = useNavigate()
  const toastTimerRef = useRef(null)

  const saved = useMemo(() => extractProfileDraft(provider), [provider])
  const [editDrawerOpen, setEditDrawerOpen] = useState(false)
  const [draft, setDraft] = useState(saved)
  const [bioEditTrigger, setBioEditTrigger] = useState(0)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [pendingAction, setPendingAction] = useState(null)

  useEffect(() => {
    setDraft(saved)
    setEditDrawerOpen(false)
  }, [saved, provider?.id])

  const isDirty = editDrawerOpen && isProviderProfileDirty(draft, saved)
  const validation = useMemo(() => validateProviderProfileDraft(draft), [draft])

  useEffect(() => {
    onDirtyChange?.(isDirty)
    return () => onDirtyChange?.(false)
  }, [isDirty, onDirtyChange])

  useEffect(() => {
    if (!isDirty) return undefined
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const kycRecord = state.providerKyc?.[provider?.id] || {}
  const kycStatus = useMemo(() => getProviderKycStatus(kycRecord), [kycRecord])
  const kycSummary = useMemo(() => computeKycSummary(kycRecord), [kycRecord])
  const specialisation = useMemo(() => getProviderSpecialisation(provider), [provider])
  const locationLabel = useMemo(
    () => getProviderLocationLabel(provider, state.pincodeCoverage),
    [provider, state.pincodeCoverage],
  )
  const skillItems = useMemo(() => getProviderSkillNames(provider), [provider])
  const areaItems = useMemo(
    () => getProviderServiceAreas(provider, state.pincodeCoverage),
    [provider, state.pincodeCoverage],
  )
  const reviewStats = useMemo(
    () => computeProviderReviews(state.reviews, provider?.id),
    [state.reviews, provider?.id],
  )
  const summary = useMemo(
    () => computeProviderSummary(provider?.id, state.jobs, state.earnings, state.reviews),
    [provider?.id, state.jobs, state.earnings, state.reviews],
  )
  const completeness = useMemo(
    () => computeProviderProfileCompleteness({ provider, kycRecord }),
    [provider, kycRecord],
  )
  const previewData = useMemo(
    () =>
      buildCustomerPreviewData({
        provider,
        kycRecord,
        pincodeCoverage: state.pincodeCoverage,
        reviewStats,
        totalCompleted: summary.totalCompleted,
      }),
    [provider, kycRecord, state.pincodeCoverage, reviewStats, summary.totalCompleted],
  )

  function showToast(message) {
    setToast(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleStartEditDrawer() {
    setDraft(saved)
    setEditDrawerOpen(true)
  }

  function handleFieldChange(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }

  function handleSaveDrawer() {
    if (!isDirty || !validation.valid) return
    actions.updateProviderProfile({
      providerId: provider.id,
      name: validation.normalized.name,
      phone: validation.normalized.phone,
      email: validation.normalized.email,
      bio: validation.normalized.bio,
    })
    setEditDrawerOpen(false)
    showToast('Profile updated successfully.')
  }

  function handleSaveBio(nextBio) {
    actions.updateProviderProfile({
      providerId: provider.id,
      name: saved.name,
      phone: saved.phone,
      email: saved.email,
      bio: nextBio,
    })
    showToast(nextBio ? 'Professional bio saved.' : 'Professional bio cleared.')
  }

  function handleSelectAvatar(avatarId) {
    actions.updateProviderProfile({
      providerId: provider.id,
      name: saved.name,
      phone: saved.phone,
      email: saved.email,
      bio: saved.bio,
      avatarId,
    })
    showToast('Sample avatar updated.')
  }

  function discardAndReset() {
    setDraft(saved)
    setEditDrawerOpen(false)
  }

  function handleCancelDrawer() {
    if (isDirty) {
      setPendingAction({ type: 'cancel' })
      return
    }
    discardAndReset()
  }

  function handleSafeNavigate(to) {
    if (isDirty) {
      setPendingAction({ type: 'navigate', to })
      return
    }
    navigate(to)
  }

  function handleConfirmDiscard() {
    const action = pendingAction
    setPendingAction(null)
    discardAndReset()
    if (action?.type === 'navigate' && action.to) {
      navigate(action.to)
    }
  }

  return (
    <div className="prov-profile-page">
      {/* 1. Page Header */}
      <header className="ppr-page-head">
        <div className="min-w-0">
          <h1>My Profile</h1>
          <p>Manage your personal details, professional identity and verification status.</p>
        </div>
        <button
          type="button"
          className="ppr-btn-outline ppr-preview-btn"
          onClick={() => setPreviewOpen(true)}
        >
          <Eye size={15} aria-hidden="true" />
          <span>Preview profile</span>
        </button>
      </header>

      {toast && (
        <div className="ppr-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Dark Green Profile Banner with Interactive Metrics & Avatar Picker */}
      <ProfileBanner
        provider={provider}
        specialisation={specialisation}
        locationLabel={locationLabel}
        kycStatus={kycStatus}
        reviewStats={reviewStats}
        totalCompleted={summary.totalCompleted}
        onSelectAvatar={handleSelectAvatar}
        onNavigate={handleSafeNavigate}
      />

      {/* 3. Balanced 60:40 Two-Column Grid */}
      <div className="ppr-grid">
        <div className="ppr-col-main">
          <PersonalInfoCard saved={saved} onStartEdit={handleStartEditDrawer} />

          <ProfileBioCard
            bio={saved.bio}
            editRequestKey={bioEditTrigger}
            onSaveBio={handleSaveBio}
          />

          <ServiceAreasCard areas={areaItems} onNavigate={handleSafeNavigate} />
        </div>

        <div className="ppr-col-side">
          <ProfileCompletenessCard
            completeness={completeness}
            onEditAction={(focusBio) => {
              if (focusBio) setBioEditTrigger((n) => n + 1)
              else handleStartEditDrawer()
            }}
            onNavigate={handleSafeNavigate}
          />

          <SkillsExpertiseCard skills={skillItems} onNavigate={handleSafeNavigate} />

          <KycStatusCard
            kycRecord={kycRecord}
            kycSummary={kycSummary}
            onNavigate={handleSafeNavigate}
          />
        </div>
      </div>

      {/* 4. Right-Side Edit Profile Drawer */}
      <EditProfileDrawer
        open={editDrawerOpen}
        draft={draft}
        isDirty={isDirty}
        validation={validation}
        onFieldChange={handleFieldChange}
        onCancel={handleCancelDrawer}
        onSave={handleSaveDrawer}
      />

      {/* 5. Centred Customer-Facing Profile Preview Modal */}
      <CustomerPreviewDrawer
        open={previewOpen}
        preview={previewData}
        onClose={() => setPreviewOpen(false)}
      />

      {/* 6. Unsaved Changes Confirmation Dialog */}
      {pendingAction && (
        <div
          className="ppr-drawer-layer is-center"
          role="dialog"
          aria-modal="true"
          aria-label="Discard unsaved profile changes"
        >
          <button
            type="button"
            className="ppr-drawer-backdrop"
            aria-label="Stay on profile"
            onClick={() => setPendingAction(null)}
          />
          <div className="ppr-confirm-card">
            <h3>Discard unsaved changes?</h3>
            <p>
              You have unsaved updates to your profile. Leaving now will restore your saved details.
            </p>
            <div className="ppr-confirm-actions">
              <button
                type="button"
                className="ppr-btn-outline"
                onClick={() => setPendingAction(null)}
              >
                Keep editing
              </button>
              <button
                type="button"
                className="ppr-btn-danger"
                onClick={handleConfirmDiscard}
              >
                Discard changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
