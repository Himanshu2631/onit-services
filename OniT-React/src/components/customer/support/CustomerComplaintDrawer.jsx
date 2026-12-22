import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Info, Search, X } from 'lucide-react'
import {
  CATEGORY_PLACEHOLDERS,
  CUSTOMER_COMPLAINT_CATEGORIES,
  CUSTOMER_COMPLAINT_MAX,
  filterCustomerJobsForComplaint,
  validateCustomerComplaintDraft,
} from '../../../utils/customerSupport'
import { StatusBadge } from '../../common/DashboardUI'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function CustomerComplaintDrawer({
  open,
  initialCategory = CUSTOMER_COMPLAINT_CATEGORIES[0],
  initialJobId = '',
  jobs = [],
  customerId,
  onClose,
  onSubmit,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const submitLockRef = useRef(false)

  const [category, setCategory] = useState(initialCategory)
  const [jobId, setJobId] = useState('')
  const [jobQuery, setJobQuery] = useState('')
  const [description, setDescription] = useState('')
  const [touched, setTouched] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const allOwnJobs = useMemo(
    () => filterCustomerJobsForComplaint(jobs, customerId, ''),
    [jobs, customerId],
  )

  useEffect(() => {
    if (!open) return undefined
    setCategory(
      CUSTOMER_COMPLAINT_CATEGORIES.includes(initialCategory)
        ? initialCategory
        : CUSTOMER_COMPLAINT_CATEGORIES[0],
    )
    // Never auto-select the first booking; preserve explicit deep-link preselection only
    const validPreselect =
      initialJobId && allOwnJobs.some((j) => j.id === initialJobId) ? initialJobId : ''
    setJobId(validPreselect)
    setJobQuery('')
    setDescription('')
    setTouched(false)
    setConfirmDiscard(false)
    submitLockRef.current = false

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open, initialCategory, initialJobId, customerId, allOwnJobs])

  const matchingJobs = useMemo(
    () => filterCustomerJobsForComplaint(jobs, customerId, jobQuery),
    [jobs, customerId, jobQuery],
  )

  const selectedJob = useMemo(
    () => (jobId ? allOwnJobs.find((j) => j.id === jobId) || null : null),
    [jobId, allOwnJobs],
  )

  const validation = useMemo(
    () => validateCustomerComplaintDraft({ jobId, category, description }),
    [jobId, category, description],
  )

  const isDirty = Boolean(description.trim() || (jobId && jobId !== initialJobId))

  function attemptClose() {
    if (isDirty) {
      setConfirmDiscard(true)
      return
    }
    onClose()
  }

  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (confirmDiscard) setConfirmDiscard(false)
        else attemptClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  if (!open) return null

  function handleSubmit(e) {
    e.preventDefault()
    setTouched(true)
    if (!validation.valid || submitLockRef.current) return
    submitLockRef.current = true
    onSubmit({
      category: validation.normalized.category,
      jobId: validation.normalized.jobId,
      description: validation.normalized.description,
    })
  }

  return (
    <div className="psp-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="psp-drawer-backdrop"
        aria-label="Close raise a complaint drawer"
        onClick={attemptClose}
      />
      <aside className="psp-drawer-panel">
        <header className="psp-drawer-head">
          <div>
            <h2 id={titleId}>Raise a complaint</h2>
            <p>Tell us what happened so we can understand your concern.</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="psp-drawer-close"
            aria-label="Close"
            onClick={attemptClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <form className="psp-drawer-form" onSubmit={handleSubmit} noValidate>
          <div className="psp-drawer-body">
            {/* Searchable related booking */}
            <div className="psp-field">
              <div className="psp-label-row">
                <label htmlFor="csup-job-select">
                  Related booking <em className="psp-req">*</em>
                </label>
                {allOwnJobs.length > 0 && (
                  <small className="psp-opt tabular-nums">{allOwnJobs.length} bookings</small>
                )}
              </div>

              {allOwnJobs.length > 0 && (
                <div className="psp-search-wrap is-compact">
                  <Search size={14} aria-hidden="true" />
                  <input
                    type="search"
                    className="psp-search-input"
                    placeholder="Search booking ID, service or date..."
                    aria-label="Filter your bookings"
                    value={jobQuery}
                    onChange={(e) => setJobQuery(e.target.value)}
                  />
                </div>
              )}

              <select
                id="csup-job-select"
                className={'psp-input' + (touched && validation.errors.jobId ? ' is-invalid' : '')}
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
              >
                <option value="">Choose a booking…</option>
                {matchingJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    #{j.ref} — {j.serviceName} ({j.taskLabel}) · {j.scheduledDate}
                  </option>
                ))}
              </select>

              {allOwnJobs.length === 0 && (
                <small className="psp-muted-hint">
                  You need a booking record before logging a booking-linked complaint.
                </small>
              )}
              {jobQuery && matchingJobs.length === 0 && (
                <small className="psp-muted-hint">No bookings match your search.</small>
              )}
              {touched && validation.errors.jobId && (
                <small className="psp-field-err" role="alert">
                  {validation.errors.jobId}
                </small>
              )}

              {selectedJob && (
                <div className="psp-job-summary">
                  <div className="csup-booking-thumb-row">
                    <span className="csup-thumb-box" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={selectedJob.serviceId}
                        size={44}
                        className="csup-thumb-img"
                        fallbackClassName="csup-thumb-fallback"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="psp-js-top">
                        <strong className="truncate">{selectedJob.serviceName}</strong>
                        <StatusBadge status={selectedJob.status} />
                      </div>
                      <small className="text-xs text-muted tabular-nums block mt-0.5">
                        #{selectedJob.ref} · {selectedJob.taskLabel} · {selectedJob.scheduledDate}
                      </small>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Complaint category */}
            <label className="psp-field">
              <span>
                Complaint category <em className="psp-req">*</em>
              </span>
              <select
                className="psp-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CUSTOMER_COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {touched && validation.errors.category && (
                <small className="psp-field-err" role="alert">
                  {validation.errors.category}
                </small>
              )}
            </label>

            {/* Issue description */}
            <label className="psp-field">
              <div className="psp-label-row">
                <span>
                  Issue description <em className="psp-req">*</em>
                </span>
                <small className="psp-char tabular-nums">
                  {description.length} / {CUSTOMER_COMPLAINT_MAX}
                </small>
              </div>
              <textarea
                rows={5}
                className={
                  'psp-input psp-textarea' +
                  (touched && validation.errors.description ? ' is-invalid' : '')
                }
                maxLength={CUSTOMER_COMPLAINT_MAX}
                value={description}
                placeholder={
                  CATEGORY_PLACEHOLDERS[category] || 'Describe what happened during your service…'
                }
                onChange={(e) => setDescription(e.target.value)}
              />
              {touched && validation.errors.description && (
                <small className="psp-field-err" role="alert">
                  {validation.errors.description}
                </small>
              )}
            </label>

            <div className="psp-local-note" role="note">
              <Info size={14} aria-hidden="true" />
              <span>
                Complaints in this prototype are saved locally in this browser only and are not
                transmitted to a live support team.
              </span>
            </div>
          </div>

          <footer className="psp-drawer-foot">
            <button type="button" className="psp-btn-outline" onClick={attemptClose}>
              Cancel
            </button>
            <button type="submit" className="psp-btn-primary">
              Submit complaint
            </button>
          </footer>
        </form>

        {confirmDiscard && (
          <div
            className="psp-discard-overlay"
            role="alertdialog"
            aria-modal="true"
            aria-label="Discard complaint draft"
          >
            <div className="psp-discard-card">
              <h3>Discard this complaint draft?</h3>
              <p>Your entered description and booking selection have not been saved yet.</p>
              <div className="psp-discard-actions">
                <button
                  type="button"
                  className="psp-btn-outline"
                  onClick={() => setConfirmDiscard(false)}
                >
                  Keep editing
                </button>
                <button type="button" className="psp-btn-danger" onClick={onClose}>
                  Discard
                </button>
              </div>
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}
