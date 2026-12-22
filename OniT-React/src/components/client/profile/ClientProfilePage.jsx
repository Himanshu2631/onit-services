import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, Info } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  createProfileDraft,
  isProfileDirty,
  normalizeProfilePayload,
  resolveDefaultSite,
  validateClientProfile,
} from '../../../utils/clientProfile'
import CompanyIdentityBanner from './CompanyIdentityBanner'
import CompanyInfoCard from './CompanyInfoCard'
import PrimaryContactCard from './PrimaryContactCard'
import BusinessSitesCard from './BusinessSitesCard'
import './companyProfile.css'

export default function ClientProfilePage({ client, sites = [] }) {
  const { actions } = usePlatform()
  const navigate = useNavigate()

  const activeSites = useMemo(
    () => (Array.isArray(sites) ? sites.filter((s) => !s.archived) : []),
    [sites],
  )
  const defaultSite = useMemo(
    () => resolveDefaultSite(client, activeSites),
    [client, activeSites],
  )
  const savedSnapshot = useMemo(
    () => createProfileDraft(client, activeSites),
    [client, activeSites],
  )

  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(savedSnapshot)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')
  const [pendingNavHref, setPendingNavHref] = useState('')

  const companyNameInputRef = useRef(null)
  const contactNameInputRef = useRef(null)
  const toastTimerRef = useRef(null)

  // Keep local draft synced with upstream client changes when not actively editing
  useEffect(() => {
    if (!editing) {
      setDraft(savedSnapshot)
    }
  }, [editing, savedSnapshot])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const dirty = editing && isProfileDirty(draft, savedSnapshot)

  // Browser tab close/refresh guard when unsaved changes exist
  useEffect(() => {
    if (!dirty) return undefined
    const onBeforeUnload = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  // BrowserRouter-safe in-app link guard for unsaved edits
  useEffect(() => {
    if (!dirty) return undefined
    const onDocClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return
      }
      const anchor = e.target?.closest?.('a[href]')
      if (!anchor) return
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const href = anchor.getAttribute('href') || ''
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) {
        return
      }
      try {
        const dest = new URL(href, window.location.origin)
        if (dest.origin !== window.location.origin) return
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) return
        e.preventDefault()
        e.stopPropagation()
        setPendingNavHref(dest.pathname + dest.search + dest.hash)
      } catch {
        // Ignore malformed URLs
      }
    }
    document.addEventListener('click', onDocClick, true)
    return () => document.removeEventListener('click', onDocClick, true)
  }, [dirty])

  function handleStartEdit(focusTarget = 'company') {
    setDraft(savedSnapshot)
    setErrors({})
    setEditing(true)
    window.requestAnimationFrame(() => {
      if (focusTarget === 'contact') {
        contactNameInputRef.current?.focus()
      } else {
        companyNameInputRef.current?.focus()
      }
    })
  }

  function handleFieldChange(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
  }

  function handleCancel() {
    setDraft(savedSnapshot)
    setErrors({})
    setEditing(false)
    setPendingNavHref('')
  }

  function handleSave(e) {
    e.preventDefault()
    if (!dirty || saving || !client?.id) return
    const nextErrors = validateClientProfile(draft, activeSites)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    setSaving(true)
    const payload = normalizeProfilePayload(client.id, draft)
    actions.updateClientProfile(payload)
    if (payload.defaultSiteId && payload.defaultSiteId !== defaultSite?.id) {
      actions.setDefaultClientSite(payload.defaultSiteId, client.id)
    }
    setErrors({})
    setEditing(false)
    setSaving(false)
    setPendingNavHref('')
    setToast('Company profile updated and saved locally.')
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleConfirmDiscard() {
    const dest = pendingNavHref
    setPendingNavHref('')
    setEditing(false)
    setDraft(savedSnapshot)
    setErrors({})
    if (dest) navigate(dest)
  }

  const displayedName = editing ? draft.companyName : client?.companyName

  return (
    <div className="corp-profile">
      {/* 1. Page Header */}
      <header className="cp-page-head">
        <div>
          <h1 className="cp-page-title">Company Profile</h1>
          <p className="cp-page-subtitle">
            Manage your organisation details, business contacts and registered locations.
          </p>
        </div>
        {toast && (
          <div className="cp-toast" role="status" aria-live="polite">
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>{toast}</span>
          </div>
        )}
      </header>

      {/* Unsaved Navigation Discard Confirmation */}
      {pendingNavHref && (
        <div className="cp-discard-bar" role="alertdialog" aria-label="Unsaved changes">
          <span>You have unsaved profile changes. Discard them and leave this page?</span>
          <div className="cp-discard-actions">
            <button
              type="button"
              className="cp-btn-cancel is-sm"
              onClick={() => setPendingNavHref('')}
            >
              Keep editing
            </button>
            <button
              type="button"
              className="cp-btn-discard is-sm"
              onClick={handleConfirmDiscard}
            >
              Discard changes
            </button>
          </div>
        </div>
      )}

      {/* 2. Full-Width Dark Teal Company Identity Banner */}
      <CompanyIdentityBanner
        companyName={displayedName}
        client={client}
        defaultSite={defaultSite}
        activeSiteCount={activeSites.length}
        editing={editing}
        onEdit={handleStartEdit}
      />

      {/* 3. Full-Width Two-Column Layout (62% / 38%) */}
      <div className="cp-layout-grid">
        <div className="cp-col-main">
          <CompanyInfoCard
            client={client}
            activeSites={activeSites}
            defaultSite={defaultSite}
            editing={editing}
            draft={draft}
            errors={errors}
            dirty={dirty}
            saving={saving}
            companyNameInputRef={companyNameInputRef}
            contactNameInputRef={contactNameInputRef}
            onStartEdit={handleStartEdit}
            onFieldChange={handleFieldChange}
            onCancel={handleCancel}
            onSave={handleSave}
          />
        </div>

        <aside className="cp-col-side" aria-label="Primary contact and business sites">
          <PrimaryContactCard client={client} onEditContact={handleStartEdit} />
          <BusinessSitesCard
            activeSites={activeSites}
            defaultSiteId={defaultSite?.id}
          />
          <div className="cp-storage-note" role="note">
            <Info size={15} className="cp-note-icon" aria-hidden="true" />
            <p>
              Prototype notice: company profile changes are saved locally in this browser.
              Use fictional demonstration details only.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
