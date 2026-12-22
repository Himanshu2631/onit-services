import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Info, X } from 'lucide-react'
import { serviceCatalog } from '../../../data/catalog'
import { validateCustomerDraft } from '../../../utils/corporateDirectory'
import CoverageIndicator from './CoverageIndicator'

function emptyDraft() {
  return { name: '', phone: '', email: '', city: '', pincode: '', address: '', siteId: '' }
}

export default function CustomerFormDrawer({
  open,
  mode = 'add',
  initialCustomer = null,
  activeSites = [],
  pincodeCoverage = [],
  onClose,
  onSave,
}) {
  const titleId = useId()
  const nameRef = useRef(null)
  const [draft, setDraft] = useState(emptyDraft)
  const [errors, setErrors] = useState({})
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const next =
      mode === 'edit' && initialCustomer
        ? {
            name: initialCustomer.name || '',
            phone: initialCustomer.phone || '',
            email: initialCustomer.email || '',
            city: initialCustomer.city || '',
            pincode: initialCustomer.pincode || '',
            address: initialCustomer.address || '',
            siteId: initialCustomer.siteId || '',
          }
        : emptyDraft()
    setDraft(next)
    setErrors({})
    setConfirmDiscard(false)

    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => nameRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') attemptClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, mode, initialCustomer?.id])

  if (!open) return null

  const base =
    mode === 'edit' && initialCustomer
      ? {
          name: initialCustomer.name || '',
          phone: initialCustomer.phone || '',
          email: initialCustomer.email || '',
          city: initialCustomer.city || '',
          pincode: initialCustomer.pincode || '',
          address: initialCustomer.address || '',
          siteId: initialCustomer.siteId || '',
        }
      : emptyDraft()

  const isDirty = Object.keys(base).some((k) => draft[k].trim() !== base[k].trim())
  const validationErrors = validateCustomerDraft(draft)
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
    const nextErrs = validateCustomerDraft(draft)
    if (Object.keys(nextErrs).length > 0) {
      setErrors(nextErrs)
      return
    }
    onSave(draft)
  }

  return (
    <div className="cd-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="cd-drawer-backdrop" aria-label="Close customer form" onClick={attemptClose} />
      <aside className="cd-drawer-panel">
        <header className="cd-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} className="cd-drawer-title">
              {mode === 'edit' ? 'Edit customer' : 'Add customer'}
            </h2>
            <p className="cd-drawer-sub">
              Maintain customer details and service addresses for requests raised on their behalf.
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
              <span className="cd-field-label">Customer name</span>
              <input
                ref={nameRef}
                type="text"
                className={'cd-input' + (errors.name ? ' is-invalid' : '')}
                placeholder="Full name"
                maxLength={80}
                value={draft.name}
                onChange={(e) => setField('name', e.target.value)}
              />
              {errors.name && <small className="cd-field-error">{errors.name}</small>}
            </label>

            <div className="cd-field-grid">
              <label className="cd-field">
                <span className="cd-field-label">Contact number</span>
                <input
                  type="tel"
                  className={'cd-input tabular-nums' + (errors.phone ? ' is-invalid' : '')}
                  placeholder="+91 98XXX XXXXX"
                  maxLength={20}
                  value={draft.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                />
                {errors.phone && <small className="cd-field-error">{errors.phone}</small>}
              </label>

              <label className="cd-field">
                <span className="cd-field-label">Email (optional)</span>
                <input
                  type="email"
                  className={'cd-input' + (errors.email ? ' is-invalid' : '')}
                  placeholder="name@example.com"
                  maxLength={120}
                  value={draft.email}
                  onChange={(e) => setField('email', e.target.value)}
                />
                {errors.email && <small className="cd-field-error">{errors.email}</small>}
              </label>
            </div>

            <div className="cd-field-grid">
              <label className="cd-field">
                <span className="cd-field-label">City</span>
                <input
                  type="text"
                  className={'cd-input' + (errors.city ? ' is-invalid' : '')}
                  placeholder="e.g. Ghaziabad"
                  maxLength={60}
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
              <span className="cd-field-label">Service address</span>
              <input
                type="text"
                className={'cd-input' + (errors.address ? ' is-invalid' : '')}
                placeholder="House/Flat, building and locality"
                maxLength={220}
                value={draft.address}
                onChange={(e) => setField('address', e.target.value)}
              />
              {errors.address && <small className="cd-field-error">{errors.address}</small>}
            </label>

            <label className="cd-field">
              <span className="cd-field-label">Associated business site (optional)</span>
              <select
                className="cd-input"
                value={draft.siteId}
                onChange={(e) => setField('siteId', e.target.value)}
              >
                <option value="">No associated site</option>
                {activeSites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.pincode})
                  </option>
                ))}
              </select>
            </label>

            <div className="cd-proto-note">
              <Info size={14} aria-hidden="true" />
              <span>Prototype note: saved locally in this browser. Use fictional sample details only.</span>
            </div>
          </div>

          <footer className="cd-drawer-foot">
            <button type="button" className="cd-btn-outline" onClick={attemptClose}>
              Cancel
            </button>
            <button type="submit" className="cd-btn-primary" disabled={!canSubmit}>
              <span>{mode === 'edit' ? 'Save changes' : 'Add customer'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </footer>
        </form>
      </aside>
    </div>
  )
}
