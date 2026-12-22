import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Cpu, Minus, Plus, Search, X } from 'lucide-react'
import {
  formatInrExact,
  formatPartRef,
  getCompatibleJobsForPart,
  getCompatiblePartsForJob,
  resolveEffectiveUnitCost,
  resolveInitialPartSelection,
  validatePartUsageDraft,
} from '../../../utils/oemParts'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { StatusBadge } from '../../common/DashboardUI'

export default function RecordUsageDrawer({
  open,
  oemId,
  jobs = [],
  products = [],
  parts = [],
  prefillPartId = '',
  onClose,
  onRecorded,
  onSubmitUsage,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const submitLockRef = useRef(false)

  const [jobId, setJobId] = useState('')
  const [ticketQuery, setTicketQuery] = useState('')
  const [partId, setPartId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [overrideEnabled, setOverrideEnabled] = useState(false)
  const [overrideValue, setOverrideValue] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const prodMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])

  // Sync clean initial selection whenever drawer opens (fixes ₹890 vs ₹450 stale state bug!)
  useEffect(() => {
    if (!open) return undefined
    const init = resolveInitialPartSelection({
      jobs,
      parts,
      prefillPartId,
    })
    setJobId(init.jobId)
    setPartId(init.partId)
    setTicketQuery('')
    setQuantity(1)
    setOverrideEnabled(false)
    setOverrideValue('')
    setError('')
    setSubmitting(false)
    submitLockRef.current = false

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)

    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, prefillPartId])

  const prefillPart = useMemo(
    () => (prefillPartId ? parts.find((p) => p.id === prefillPartId) || null : null),
    [prefillPartId, parts],
  )

  const eligibleJobs = useMemo(
    () =>
      prefillPart
        ? getCompatibleJobsForPart(jobs, prefillPart)
        : jobs.filter((j) => j && j.status !== 'cancelled'),
    [jobs, prefillPart],
  )

  const filteredTickets = useMemo(() => {
    const q = ticketQuery.trim().toLowerCase()
    if (!q) return eligibleJobs
    return eligibleJobs.filter((j) => {
      const p = prodMap.get(j.productId)
      return (
        String(j.ref || '').toLowerCase().includes(q) ||
        String(p?.sku || '').toLowerCase().includes(q) ||
        String(p?.name || '').toLowerCase().includes(q)
      )
    })
  }, [eligibleJobs, ticketQuery, prodMap])

  const selectedJob = eligibleJobs.find((j) => j.id === jobId) || null
  const selectedProduct = selectedJob?.productId ? prodMap.get(selectedJob.productId) || null : null
  const compatibleParts = useMemo(
    () => getCompatiblePartsForJob(parts, selectedJob),
    [parts, selectedJob],
  )
  const selectedPart = compatibleParts.find((p) => p.id === partId) || null

  const costInfo = resolveEffectiveUnitCost({
    selectedPart,
    overrideEnabled,
    overrideValue,
  })
  const qtyNum = Number(quantity)
  const liveTotal =
    costInfo.valid && Number.isInteger(qtyNum) && qtyNum > 0
      ? qtyNum * costInfo.effectiveCost
      : null

  function handleSelectTicket(nextJob) {
    setJobId(nextJob.id)
    setError('')
    const nextCompatible = getCompatiblePartsForJob(parts, nextJob)
    // Preserve selected part only if compatible; otherwise pick first compatible and reset override
    if (!nextCompatible.some((p) => p.id === partId)) {
      setPartId(nextCompatible[0]?.id || '')
      setOverrideEnabled(false)
      setOverrideValue('')
    }
  }

  function handleSelectPart(nextPart) {
    setPartId(nextPart.id)
    setError('')
    // Never silently carry over an override from another part
    if (nextPart.id !== partId) {
      setOverrideEnabled(false)
      setOverrideValue('')
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (submitLockRef.current) return
    const check = validatePartUsageDraft({
      job: selectedJob,
      part: selectedPart,
      quantity,
      overrideEnabled,
      overrideValue,
    })
    if (!check.valid) {
      setError(check.error)
      return
    }
    submitLockRef.current = true
    setSubmitting(true)
    setError('')
    onSubmitUsage({
      oemId,
      jobId: selectedJob.id,
      partId: selectedPart.id,
      quantity: check.quantity,
      unitCost: check.unitCost,
    })
    onRecorded('Part usage recorded successfully.')
    onClose()
  }

  if (!open) return null

  return (
    <div className="opm-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="opm-drawer-backdrop"
        aria-label="Close record part usage drawer"
        onClick={onClose}
      />

      <aside className="opm-drawer-panel">
        <header className="opm-drawer-head">
          <div>
            <h2 id={titleId} className="opm-drawer-title">
              Record part usage
            </h2>
            <p className="opm-drawer-sub">
              Select a service ticket and record the parts used during the service.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="opm-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <form className="opm-drawer-form" onSubmit={handleSubmit} noValidate>
          <div className="opm-drawer-body">
            {/* Step 1: Select Service Ticket */}
            <fieldset className="opm-fieldset">
              <legend>1. Select service ticket</legend>

              <div className="opm-search-wrap">
                <Search size={15} aria-hidden="true" />
                <input
                  type="search"
                  className="opm-search-input is-sm"
                  placeholder="Search ticket ref or model"
                  value={ticketQuery}
                  onChange={(e) => setTicketQuery(e.target.value)}
                />
              </div>

              <select
                className="opm-select is-full"
                aria-label="Eligible service ticket"
                value={jobId}
                onChange={(e) => {
                  const found = eligibleJobs.find((j) => j.id === e.target.value)
                  if (found) handleSelectTicket(found)
                }}
              >
                <option value="">Select a ticket…</option>
                {filteredTickets.map((j) => {
                  const p = prodMap.get(j.productId)
                  return (
                    <option key={j.id} value={j.id}>
                      #{j.ref} — {p?.sku || j.serviceId} ({j.serviceType || 'Repair'})
                    </option>
                  )
                })}
              </select>

              {selectedJob && (
                <div className="opm-ticket-preview">
                  <span className="opm-ticket-thumb" aria-hidden="true">
                    <ServiceThumbnail
                      serviceId={selectedJob.serviceId}
                      size={28}
                      className="opm-thumb-img"
                      fallbackClassName="opm-thumb-fallback"
                    />
                  </span>
                  <div className="min-w-0">
                    <strong className="tabular-nums">
                      #{selectedJob.ref} · {selectedProduct?.sku || selectedJob.serviceId}
                    </strong>
                    <small>
                      {selectedProduct?.name || selectedJob.serviceType || 'OEM ticket'}
                    </small>
                    <div className="opm-ticket-badges">
                      <StatusBadge status={selectedJob.status} />
                    </div>
                  </div>
                </div>
              )}
            </fieldset>

            {/* Step 2: Select Compatible Part */}
            <fieldset className="opm-fieldset">
              <legend>2. Select compatible part</legend>

              {!selectedJob ? (
                <p className="opm-hint">Choose a service ticket first to see compatible parts.</p>
              ) : compatibleParts.length === 0 ? (
                <div className="opm-inline-empty">
                  No compatible parts are available for this product.
                </div>
              ) : (
                <div className="opm-part-options" role="radiogroup" aria-label="Compatible spare parts">
                  {compatibleParts.map((sp) => {
                    const checked = sp.id === partId
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        className={'opm-part-option' + (checked ? ' is-selected' : '')}
                        onClick={() => handleSelectPart(sp)}
                      >
                        <span className="opm-part-opt-icon" aria-hidden="true">
                          {checked ? <Check size={15} /> : <Cpu size={15} />}
                        </span>
                        <span className="opm-part-opt-info">
                          <strong>{sp.name}</strong>
                          <small className="tabular-nums">{formatPartRef(sp.id)}</small>
                        </span>
                        <strong className="opm-part-opt-price tabular-nums">
                          {formatInrExact(sp.price)}
                        </strong>
                      </button>
                    )
                  })}
                </div>
              )}
            </fieldset>

            {/* Step 3: Quantity Stepper */}
            <fieldset className="opm-fieldset">
              <legend>3. Quantity</legend>
              <div className="opm-stepper">
                <button
                  type="button"
                  className="opm-step-btn"
                  aria-label="Decrease quantity"
                  disabled={qtyNum <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, (Number(q) || 1) - 1))}
                >
                  <Minus size={15} aria-hidden="true" />
                </button>
                <input
                  type="number"
                  min="1"
                  step="1"
                  className="opm-step-input tabular-nums"
                  aria-label="Quantity"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
                <button
                  type="button"
                  className="opm-step-btn"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.max(1, (Number(q) || 0) + 1))}
                >
                  <Plus size={15} aria-hidden="true" />
                </button>
              </div>
            </fieldset>

            {/* Step 4: Unit Cost (strictly synced to selectedPart; explicit opt-in override) */}
            <fieldset className="opm-fieldset">
              <legend>4. Unit cost</legend>
              <div className="opm-cost-display">
                <div>
                  <span className="opm-cost-caption">Catalogue unit price</span>
                  <strong className="tabular-nums">
                    {selectedPart ? formatInrExact(selectedPart.price) : '—'}
                  </strong>
                </div>
                {selectedPart && (
                  <label className="opm-override-toggle">
                    <input
                      type="checkbox"
                      checked={overrideEnabled}
                      onChange={(e) => {
                        const checked = e.target.checked
                        setOverrideEnabled(checked)
                        setOverrideValue(checked ? String(selectedPart.price) : '')
                      }}
                    />
                    <span>Override unit cost</span>
                  </label>
                )}
              </div>

              {overrideEnabled && selectedPart && (
                <label className="opm-field">
                  <span>Custom unit cost (₹) — overrides {formatInrExact(selectedPart.price)}</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    className="opm-select tabular-nums"
                    value={overrideValue}
                    onChange={(e) => setOverrideValue(e.target.value)}
                  />
                </label>
              )}
            </fieldset>

            {/* Step 5: Live Cost Summary */}
            <div className="opm-live-summary" aria-live="polite">
              <div className="opm-sum-row">
                <span>Part</span>
                <strong>{selectedPart?.name || 'Not selected'}</strong>
              </div>
              <div className="opm-sum-row">
                <span>Unit cost</span>
                <strong className="tabular-nums">
                  {selectedPart && costInfo.valid
                    ? formatInrExact(costInfo.effectiveCost)
                    : '—'}
                </strong>
              </div>
              <div className="opm-sum-row">
                <span>Quantity</span>
                <strong className="tabular-nums">{quantity || 0}</strong>
              </div>
              <div className="opm-sum-row is-total">
                <span>Total parts cost</span>
                <strong className="tabular-nums">
                  {liveTotal !== null ? formatInrExact(liveTotal) : '—'}
                </strong>
              </div>
            </div>

            {error && (
              <p className="opm-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <footer className="opm-drawer-foot">
            <button type="button" className="opm-btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="opm-btn-primary"
              disabled={!selectedJob || !selectedPart || liveTotal === null || submitting}
            >
              <span>Record usage</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </footer>
        </form>
      </aside>
    </div>
  )
}
