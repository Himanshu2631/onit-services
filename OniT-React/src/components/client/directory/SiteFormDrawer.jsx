import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Info, X } from 'lucide-react'
import { serviceCatalog } from '../../../data/catalog'
import { validateSiteDraft } from '../../../utils/corporateDirectory'
import CoverageIndicator from './CoverageIndicator'

function makeEmpty() {
  return { name: '', city: '', pincode: '', address: '', contactName: '', contactPhone: '' }
}

export default function SiteFormDrawer({
  open,
  mode = 'add',
  initialSite = null,
  existingSites = [],
  pincodeCoverage = [],
  onClose,
  onSave,
}) {
  const titleId = useId()
  const nameRef = useRef(null)
  const [draft, setDraft] = useState(makeEmpty)
  const [errors, setErrors] = useState({})
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const next =
      mode === 'edit' && initialSite
        ? {
            name: initialSite.name || '',
            city: initialSite.city || '',
            pincode: initialSite.pincode || '',
            address: initialSite.address || '',
            contactName: initialSite.contactName || '',
            contactPhone: initialSite.contactPhone || '',
          }
        : makeEmpty()
    setDraft(next)
    setErrors({})
    setConfirmDiscard(false)

    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => nameRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') attemptClose(next)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, initialSite?.id])

  if (!open) return null

  const base =
    mode === 'edit' && initialSite
      ? {
          name: initialSite.name || '',
          city: initialSite.city || '',
          pincode: initialSite.pincode || '',
          address: initialSite.address || '',
          contactName: initialSite.contactName || '',
          contactPhone: initialSite.contactPhone || '',
        }
      : makeEmpty()

  const isDirty = Object.keys(base).some((k) => draft[k].trim() !== base[k].trim())
  const validationErrors = validateSiteDraft(draft, existingSites, mode === 'edit' ? initialSite?.id : '')
  const canSubmit = Object.keys(validationErrors).length === 0 && (mode === 'add' || isDirty)

  function attemptClose() {
    if (isDirty) {
      setConfirmDiscard(true)
      return
    }
    onClose()
  }

  function setField(key, val) {
    setDraft((prev) => ({ ...prev, [key]: val }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    const nextErrs = validateSiteDraft(draft, existingSites, mode === 'edit' ? initialSite?.id : '')
    if (Object.keys(nextErrs).length > 0) {
      setErrors(nextErrs)
      return
    }
    onSave(draft)
  }

  return (
    <div className="cd-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="cd-drawer-backdrop" aria-label="Close site form" onClick={attemptClose} />
      <aside className="cd-drawer-panel">
        <header className="cd-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} className="cd-drawer-title">
              {mode === 'edit' ? 'Edit business site' : 'Add business site'}
            </h2>
            <p className="cd-drawer-sub">
              {mode === 'edit'
                ? 'Updates apply to future requests. Historical booking snapshots stay unchanged.'
                : 'Add a location to manage service requests for your business.'}
            </p>
          </div>
          <button type="button" className="cd-drawer-close" aria-label="Close" onClick={attemptClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <form className="cd-form-flex" onSubmit={handleSubmit} noValidate>
          <div className="cd-drawer-body">
            {confirmDiscard && (
              <div className="cd-discard-bar" role="alertdialog" aria-label="Discard changes">
                <span>You have unsaved changes. Discard them?</span>
                <div className="cd-discard-actions">
                  <button type="button" className="cd-btn-outline is-sm" onClick={() => setConfirmDiscard(false)}>
                    Keep editing
                  </button>
                  <button type="button" className="cd-btn-danger is-sm" onClick={onClose}>
                    Discard
                  </button>
                </div>
              </div>
            )}

            <label className="cd-field">
              <span className="cd-field-label">Site name</span>
              <input
                ref={nameRef}
                type="text"
                className={'cd-input' + (errors.name ? ' is-invalid' : '')}
                placeholder="e.g. Sector 62 Regional Office"
                maxLength={80}
                value={draft.name}
                onChange={(e) => setField('name', e.target.value)}
              />
              {errors.name && <small className="cd-field-error">{errors.name}</small>}
            </label>

            <div className="cd-field-grid">
              <label className="cd-field">
                <span className="cd-field-label">City</span>
                <input
                  type="text"
                  className={'cd-input' + (errors.city ? ' is-invalid' : '')}
                  placeholder="e.g. Noida"
                  maxLength={50}
                  value={draft.city}
                  onChange={(e) => setField('city', e.target.value)}
                />
                {errors.city && <small className="cd-field-error">{errors.city}</small>}
              </label>

              <label className="cd-field">
                <span className="cd-field-label">PIN code</span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className={'cd-input tabular-nums' + (errors.pincode ? ' is-invalid' : '')}
                  placeholder="6-digit PIN"
                  value={draft.pincode}
                  onChange={(e) => setField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                {errors.pincode && <small className="cd-field-error">{errors.pincode}</small>}
              </label>
            </div>

            {draft.pincode.length === 6 && (
              <CoverageIndicator
                pincode={draft.pincode}
                pincodeCoverage={pincodeCoverage}
                serviceCatalog={serviceCatalog}
                onNavigate={onClose}
              />
            )}

            <label className="cd-field">
              <span className="cd-field-label">Complete address</span>
              <input
                type="text"
                className={'cd-input' + (errors.address ? ' is-invalid' : '')}
                placeholder="Building, floor, street and locality"
                maxLength={220}
                value={draft.address}
                onChange={(e) => setField('address', e.target.value)}
              />
              {errors.address && <small className="cd-field-error">{errors.address}</small>}
            </label>

            <div className="cd-field-grid">
              <label className="cd-field">
                <span className="cd-field-label">Site contact</span>
                <input
                  type="text"
                  className="cd-input"
                  placeholder="Full name"
                  maxLength={80}
                  value={draft.contactName}
                  onChange={(e) => setField('contactName', e.target.value)}
                />
              </label>

              <label className="cd-field">
                <span className="cd-field-label">Contact number</span>
                <input
                  type="tel"
                  className="cd-input tabular-nums"
                  placeholder="+91 98XXX XXXXX"
                  maxLength={20}
                  value={draft.contactPhone}
                  onChange={(e) => setField('contactPhone', e.target.value)}
                />
              </label>
            </div>

            <div className="cd-proto-note">
              <Info size={14} aria-hidden="true" />
              <span>Prototype note: saved locally in this browser. Use sample information only.</span>
            </div>
          </div>

          <footer className="cd-drawer-foot">
            <button type="button" className="cd-btn-outline" onClick={attemptClose}>
              Cancel
            </button>
            <button type="submit" className="cd-btn-primary" disabled={!canSubmit}>
              <span>{mode === 'edit' ? 'Save changes' : 'Add site'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </footer>
        </form>
      </aside>
    </div>
  )
}
