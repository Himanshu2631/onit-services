import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Eye } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import { computeProviderReviews, computeProviderSummary } from '../../../utils/providerAnalytics'
import {
  buildCustomerPreviewData,
  computeProviderProfileCompleteness,
  extractProfileDraft,
  getProviderKycStatus,
  getProviderLocationLabel,
  getProviderSpecialisation,
  isProviderProfileDirty,
  validateProviderProfileDraft,
} from '../../../utils/providerProfile'
import ProfileBanner from './ProfileBanner'
import PersonalInfoCard from './PersonalInfoCard'
import ProfileCompletenessCard from './ProfileCompletenessCard'
import ProfessionalSettingsCard from './ProfessionalSettingsCard'
import CustomerPreviewDrawer from './CustomerPreviewDrawer'
import './providerProfile.css'

export default function ProviderProfilePage({ provider, onDirtyChange }) {
  const { state, actions } = usePlatform()
  const navigate = useNavigate()
  const toastTimerRef = useRef(null)

  const saved = useMemo(() => extractProfileDraft(provider), [provider])
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState(saved)
  const [focusBioTrigger, setFocusBioTrigger] = useState(0)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [pendingAction, setPendingAction] = useState(null)

  useEffect(() => {
    setDraft(saved)
    setIsEditing(false)
  }, [saved, provider?.id])

  const isDirty = isEditing && isProviderProfileDirty(draft, saved)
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
  const specialisation = useMemo(() => getProviderSpecialisation(provider), [provider])
  const locationLabel = useMemo(
    () => getProviderLocationLabel(provider, state.pincodeCoverage),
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
        reviewStats,
        totalCompleted: summary.totalCompleted,
      }),
    [provider, kycRecord, reviewStats, summary.totalCompleted],
  )

  function handleStartEdit(focusBio = false) {
    setDraft(saved)
    setIsEditing(true)
    if (focusBio) setFocusBioTrigger((n) => n + 1)
  }

  function handleFieldChange(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }))
  }

  function handleSave() {
    if (!isDirty || !validation.valid) return
    actions.updateProviderProfile({
      providerId: provider.id,
      name: validation.normalized.name,
      phone: validation.normalized.phone,
      email: validation.normalized.email,
      bio: validation.normalized.bio,
    })
    setIsEditing(false)
    setToast('Profile updated successfully.')
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function discardAndReset() {
    setDraft(saved)
    setIsEditing(false)
  }

  function handleCancelClick() {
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
      {/* Page Header */}
      <header className="ppr-page-head">
        <div className="min-w-0">
          <h1>My Profile</h1>
          <p>Manage your personal details, professional identity and service preferences.</p>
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

      {/* Dark Teal Profile Banner */}
      <ProfileBanner
        provider={provider}
        specialisation={specialisation}
        locationLabel={locationLabel}
        kycStatus={kycStatus}
        reviewStats={reviewStats}
        totalCompleted={summary.totalCompleted}
      />

      {/* Responsive 65/35 Two-Column Layout */}
      <div className="ppr-grid">
        <div className="ppr-col-main">
          <PersonalInfoCard
            saved={saved}
            draft={draft}
            isEditing={isEditing}
            focusBioTrigger={focusBioTrigger}
            isDirty={isDirty}
            validation={validation}
            onStartEdit={handleStartEdit}
            onFieldChange={handleFieldChange}
            onCancel={handleCancelClick}
            onSave={handleSave}
          />
        </div>

        <div className="ppr-col-side">
          <ProfileCompletenessCard
            completeness={completeness}
            onEditAction={(focusBio) => handleStartEdit(focusBio)}
            onNavigate={handleSafeNavigate}
          />

          <ProfessionalSettingsCard
            skillCount={Array.isArray(provider?.skills) ? provider.skills.length : 0}
            areaCount={Array.isArray(provider?.pincodes) ? provider.pincodes.length : 0}
            kycSummaryLabel={kycStatus.summaryLabel}
            reviewStats={reviewStats}
            onNavigate={handleSafeNavigate}
          />
        </div>
      </div>

      {/* Customer-Facing Profile Preview Drawer */}
      <CustomerPreviewDrawer
        open={previewOpen}
        preview={previewData}
        onClose={() => setPreviewOpen(false)}
      />

      {/* Unsaved Changes Confirmation Dialog */}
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
            <p>You have unsaved updates to your profile. Leaving now will restore your saved details.</p>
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
