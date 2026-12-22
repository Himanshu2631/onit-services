import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Info, X } from 'lucide-react'
import {
  createOemProfileDraft,
  isOemProfileDirty,
  validateOemProfile,
} from '../../../utils/oemProfile'

export default function OemProfileEditDrawer({
  open,
  oem,
  focusTarget = 'company',
  onClose,
  onSave,
}) {
  const titleId = useId()
  const panelRef = useRef(null)
  const companyRef = useRef(null)
  const contactRef = useRef(null)

  const [draft, setDraft] = useState(() => createOemProfileDraft(oem))
  const [errors, setErrors] = useState({})
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const savedSnapshot = createOemProfileDraft(oem)

  useEffect(() => {
    if (!open) return undefined
    setDraft(createOemProfileDraft(oem))
    setErrors({})
    setConfirmDiscard(false)
    setSubmitting(false)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => {
      if (focusTarget === 'contact') contactRef.current?.focus()
      else companyRef.current?.focus()
    }, 25)

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        attemptClose()
        return
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (!focusable.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, focusTarget, oem?.id])

  if (!open) return null

  const dirty = isOemProfileDirty(draft, savedSnapshot)
  const validationErrors = validateOemProfile(draft)
  const canSave = dirty && Object.keys(validationErrors).length === 0 && !submitting

  function attemptClose() {
    if (dirty) {
      setConfirmDiscard(true)
      return
    }
    onClose()
  }

  function setField(field, val) {
    setDraft((prev) => ({ ...prev, [field]: val }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!dirty || submitting) return
    const nextErrors = validateOemProfile(draft)
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    setSubmitting(true)
    onSave(draft)
    setSubmitting(false)
  }

  return (
    <div className="omp-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="omp-drawer-backdrop"
        aria-label="Close edit profile drawer"
        onClick={attemptClose}
      />
      <aside className="omp-drawer-panel" ref={panelRef}>
        <header className="omp-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} className="omp-drawer-title">
              Edit company profile
            </h2>
            <p className="omp-drawer-sub">
              Update your manufacturer and business contact information.
            </p>
          </div>
          <button
            type="button"
            className="omp-drawer-close"
            aria-label="Close"
            onClick={attemptClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <form className="omp-form-flex" onSubmit={handleSubmit} noValidate>
          <div className="omp-drawer-body">
            {confirmDiscard && (
              <div className="omp-discard-bar" role="alertdialog" aria-label="Unsaved changes">
                <span>You have unsaved changes. Discard them and close?</span>
                <div className="omp-discard-actions">
                  <button
                    type="button"
                    className="omp-btn-outline is-sm"
                    onClick={() => setConfirmDiscard(false)}
                  >
                    Keep editing
                  </button>
                  <button type="button" className="omp-btn-danger is-sm" onClick={onClose}>
                    Discard
                  </button>
                </div>
              </div>
            )}

            {/* Group 1: Manufacturer Details */}
            <fieldset className="omp-fieldset">
              <legend>Manufacturer details</legend>

              <label className="omp-field">
                <span className="omp-field-label">Manufacturer name</span>
                <input
                  ref={companyRef}
                  type="text"
                  className={'omp-input' + (errors.companyName ? ' is-invalid' : '')}
                  maxLength={100}
                  autoComplete="organization"
                  aria-invalid={Boolean(errors.companyName)}
                  value={draft.companyName}
                  onChange={(e) => setField('companyName', e.target.value)}
                />
                {errors.companyName && (
                  <small className="omp-field-error" role="alert">
                    {errors.companyName}
                  </small>
                )}
              </label>

              <label className="omp-field">
                <span className="omp-field-label">Business address</span>
                <input
                  type="text"
                  className={'omp-input' + (errors.address ? ' is-invalid' : '')}
                  maxLength={240}
                  autoComplete="street-address"
                  aria-invalid={Boolean(errors.address)}
                  value={draft.address}
                  onChange={(e) => setField('address', e.target.value)}
                />
                {errors.address && (
                  <small className="omp-field-error" role="alert">
                    {errors.address}
                  </small>
                )}
              </label>
            </fieldset>

            {/* Group 2: Primary Contact */}
            <fieldset className="omp-fieldset">
              <legend>Primary contact</legend>

              <label className="omp-field">
                <span className="omp-field-label">Contact person</span>
                <input
                  ref={contactRef}
                  type="text"
                  className={'omp-input' + (errors.contactName ? ' is-invalid' : '')}
                  maxLength={80}
                  autoComplete="name"
                  aria-invalid={Boolean(errors.contactName)}
                  value={draft.contactName}
                  onChange={(e) => setField('contactName', e.target.value)}
                />
                {errors.contactName && (
                  <small className="omp-field-error" role="alert">
                    {errors.contactName}
                  </small>
                )}
              </label>

              <label className="omp-field">
                <span className="omp-field-label">Business email</span>
                <input
                  type="email"
                  className={'omp-input' + (errors.email ? ' is-invalid' : '')}
                  maxLength={120}
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                  value={draft.email}
                  onChange={(e) => setField('email', e.target.value)}
                />
                {errors.email && (
                  <small className="omp-field-error" role="alert">
                    {errors.email}
                  </small>
                )}
              </label>

              <label className="omp-field">
                <span className="omp-field-label">Contact number</span>
                <input
                  type="tel"
                  className={'omp-input tabular-nums' + (errors.phone ? ' is-invalid' : '')}
                  maxLength={20}
                  autoComplete="tel"
                  aria-invalid={Boolean(errors.phone)}
                  value={draft.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                />
                {errors.phone && (
                  <small className="omp-field-error" role="alert">
                    {errors.phone}
                  </small>
                )}
              </label>
            </fieldset>

            <div className="omp-proto-note" role="note">
              <Info size={14} aria-hidden="true" />
              <span>Prototype notice: changes are saved locally in this browser. Use sample details only.</span>
            </div>
          </div>

          <footer className="omp-drawer-foot">
            <button type="button" className="omp-btn-outline" onClick={attemptClose}>
              Cancel
            </button>
            <button type="submit" className="omp-btn-primary" disabled={!canSave}>
              <span>Save changes</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </footer>
        </form>
      </aside>
    </div>
  )
}
