import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Building2, CheckCircle2, Clock, House, Info, MapPin, X } from 'lucide-react'
import {
  ADDRESS_LABELS,
  cleanPinInput,
  createEmptyAddressDraft,
  draftFromAddress,
  isAddressDraftDirty,
  resolveAddressCoverage,
  validateAddressDraft,
} from '../../../utils/customerAddresses'

const TYPE_ICONS = {
  Home: House,
  Work: Building2,
  Other: MapPin,
}

export default function AddressDrawer({
  open,
  editingAddress = null,
  pinCoverage = [],
  onSave,
  onClose,
}) {
  const titleId = useId()
  const pinRef = useRef(null)
  const submitLockRef = useRef(false)
  const isEditing = Boolean(editingAddress)

  const [initialDraft, setInitialDraft] = useState(() => createEmptyAddressDraft())
  const [draft, setDraft] = useState(() => createEmptyAddressDraft())
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  useEffect(() => {
    if (!open) return
    const seeded = editingAddress
      ? draftFromAddress(editingAddress, pinCoverage)
      : createEmptyAddressDraft()
    setInitialDraft(seeded)
    setDraft(seeded)
    setTouched({})
    setSubmitted(false)
    setConfirmDiscard(false)
    submitLockRef.current = false
  }, [open, editingAddress, pinCoverage])

  const dirty = useMemo(() => isAddressDraftDirty(draft, initialDraft), [draft, initialDraft])
  const validation = useMemo(() => validateAddressDraft(draft), [draft])
  const pinCoverageInfo = useMemo(
    () => resolveAddressCoverage(draft.pincode, pinCoverage),
    [draft.pincode, pinCoverage],
  )

  function attemptClose() {
    if (dirty && !confirmDiscard) {
      setConfirmDiscard(true)
      return
    }
    onClose()
  }

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        attemptClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    window.setTimeout(() => pinRef.current?.focus(), 20)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dirty, confirmDiscard])

  if (!open) return null

  function updateField(field, value) {
    setConfirmDiscard(false)
    setDraft((prev) => ({ ...prev, [field]: value }))
  }

  function markTouched(field) {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  function fieldError(field) {
    return touched[field] || submitted ? validation.errors[field] || '' : ''
  }

  function handleSubmit(e) {
    e.preventDefault()
    setSubmitted(true)
    if (!validation.valid || submitLockRef.current) return
    submitLockRef.current = true
    onSave(draft, editingAddress)
  }

  const CoverageIcon =
    pinCoverageInfo.status === 'available'
      ? CheckCircle2
      : pinCoverageInfo.status === 'pending'
        ? Clock
        : Info

  const localityText = [pinCoverageInfo.areaName, pinCoverageInfo.city]
    .filter(Boolean)
    .filter((v, idx, arr) => idx === 0 || v.toLowerCase() !== arr[0].toLowerCase())
    .join(', ')

  return (
    <div className="addr-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="addr-drawer-backdrop"
        aria-label="Close address form"
        onClick={attemptClose}
      />
      <form className="addr-drawer-panel" onSubmit={handleSubmit} noValidate>
        <header className="addr-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId}>{isEditing ? 'Edit address' : 'Add a new address'}</h2>
            <p>
              {isEditing
                ? 'Update this saved location for future bookings.'
                : 'Save a location for your future service bookings.'}
            </p>
          </div>
          <button
            type="button"
            className="close"
            aria-label="Close"
            onClick={attemptClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="addr-drawer-body">
          {/* SECTION A — ADDRESS TYPE */}
          <section className="addr-section" aria-label="Address type">
            <h3 className="addr-section-title">Address type</h3>
            <div className="addr-type-grid" role="radiogroup" aria-label="Choose address type">
              {ADDRESS_LABELS.map((label) => {
                const Icon = TYPE_ICONS[label] || MapPin
                const selected = draft.label === label
                return (
                  <button
                    key={label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={'addr-type-option' + (selected ? ' is-selected' : '')}
                    onClick={() => updateField('label', label)}
                  >
                    <Icon size={17} strokeWidth={2} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* SECTION B — LOCATION INFORMATION */}
          <section className="addr-section" aria-label="Location information">
            <h3 className="addr-section-title">Location information</h3>
            <label className="addr-field">
              <span className="addr-field-label">PIN code</span>
              <input
                ref={pinRef}
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter 6-digit PIN code"
                className={'addr-input tabular-nums' + (fieldError('pincode') ? ' is-invalid' : '')}
                aria-invalid={Boolean(fieldError('pincode'))}
                value={draft.pincode}
                onBlur={() => markTouched('pincode')}
                onChange={(e) => updateField('pincode', cleanPinInput(e.target.value))}
              />
              {fieldError('pincode') && (
                <span className="addr-field-error" role="alert">
                  {fieldError('pincode')}
                </span>
              )}
            </label>

            {pinCoverageInfo.status !== 'incomplete' && (
              <div className={'addr-pin-status is-' + pinCoverageInfo.status} role="status">
                <CoverageIcon size={15} strokeWidth={2.1} aria-hidden="true" />
                <span>
                  {localityText ? `${localityText} · ` : ''}
                  {pinCoverageInfo.label}
                </span>
              </div>
            )}
          </section>

          {/* SECTION C — COMPLETE ADDRESS */}
          <section className="addr-section" aria-label="Complete address">
            <h3 className="addr-section-title">Complete address</h3>
            <div className="addr-field-grid">
              <label className="addr-field">
                <span className="addr-field-label">House / Flat number</span>
                <input
                  type="text"
                  maxLength={60}
                  placeholder="e.g. Flat 804, Tower B"
                  className={'addr-input' + (fieldError('unit') ? ' is-invalid' : '')}
                  aria-invalid={Boolean(fieldError('unit'))}
                  value={draft.unit}
                  onBlur={() => markTouched('unit')}
                  onChange={(e) => updateField('unit', e.target.value)}
                />
                {fieldError('unit') && (
                  <span className="addr-field-error" role="alert">
                    {fieldError('unit')}
                  </span>
                )}
              </label>

              <label className="addr-field">
                <span className="addr-field-label">Building / Apartment</span>
                <input
                  type="text"
                  maxLength={80}
                  placeholder="e.g. Sample Residency"
                  className={'addr-input' + (fieldError('building') ? ' is-invalid' : '')}
                  aria-invalid={Boolean(fieldError('building'))}
                  value={draft.building}
                  onBlur={() => markTouched('building')}
                  onChange={(e) => updateField('building', e.target.value)}
                />
                {fieldError('building') && (
                  <span className="addr-field-error" role="alert">
                    {fieldError('building')}
                  </span>
                )}
              </label>
            </div>

            <label className="addr-field">
              <span className="addr-field-label">Street / Locality</span>
              <input
                type="text"
                maxLength={100}
                placeholder="e.g. Vaibhav Khand, Indirapuram"
                className={'addr-input' + (fieldError('street') ? ' is-invalid' : '')}
                aria-invalid={Boolean(fieldError('street'))}
                value={draft.street}
                onBlur={() => markTouched('street')}
                onChange={(e) => updateField('street', e.target.value)}
              />
              {fieldError('street') && (
                <span className="addr-field-error" role="alert">
                  {fieldError('street')}
                </span>
              )}
            </label>

            <label className="addr-field">
              <span className="addr-field-label">
                Landmark <span className="addr-optional">(optional)</span>
              </span>
              <input
                type="text"
                maxLength={80}
                placeholder="e.g. Near central park gate"
                className="addr-input"
                value={draft.landmark}
                onChange={(e) => updateField('landmark', e.target.value)}
              />
            </label>
          </section>

          {/* SECTION D — DEFAULT PREFERENCE */}
          <section className="addr-section" aria-label="Default preference">
            <label className="addr-default-check">
              <input
                type="checkbox"
                checked={Boolean(draft.isDefault)}
                disabled={isEditing && Boolean(editingAddress?.isDefault)}
                onChange={(e) => updateField('isDefault', e.target.checked)}
              />
              <span>
                <strong>Set as my default address</strong>
                <small>
                  {isEditing && editingAddress?.isDefault
                    ? 'This is currently your default address for future bookings.'
                    : 'This address will be preselected for future bookings.'}
                </small>
              </span>
            </label>
          </section>
        </div>

        {confirmDiscard && (
          <div className="addr-discard-bar" role="alert">
            <span>Discard unsaved address changes?</span>
            <div className="flex gap-2">
              <button
                type="button"
                className="outline-btn py-1.5 px-3 min-h-[34px] text-xs"
                onClick={() => setConfirmDiscard(false)}
              >
                Keep editing
              </button>
              <button
                type="button"
                className="addr-delete-confirm-btn py-1.5 px-3 min-h-[34px] rounded-lg text-xs"
                onClick={onClose}
              >
                Discard
              </button>
            </div>
          </div>
        )}

        <footer className="addr-drawer-foot">
          <button type="button" className="outline-btn" onClick={attemptClose}>
            Cancel
          </button>
          <button type="submit" className="btn">
            {isEditing ? 'Save changes' : 'Save address'}
          </button>
        </footer>
      </form>
    </div>
  )
}
