import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Info, Search, X } from 'lucide-react'
import {
  filterProviderJobsForSupport,
  getCategoryMeta,
  SUPPORT_CATEGORIES,
  SUPPORT_DESC_MAX,
  validateSupportDraft,
} from '../../../utils/providerSupport'
import { StatusBadge } from '../../common/DashboardUI'

export default function SupportRequestDrawer({
  open,
  initialCategory = SUPPORT_CATEGORIES[0].value,
  jobs = [],
  providerId,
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

  useEffect(() => {
    if (!open) return undefined
    setCategory(
      SUPPORT_CATEGORIES.some((c) => c.value === initialCategory)
        ? initialCategory
        : SUPPORT_CATEGORIES[0].value,
    )
    setJobId('') // Never auto-select the first job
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
  }, [open, initialCategory, providerId])

  const allOwnJobs = useMemo(
    () => filterProviderJobsForSupport(jobs, providerId, ''),
    [jobs, providerId],
  )
  const matchingJobs = useMemo(
    () => filterProviderJobsForSupport(jobs, providerId, jobQuery),
    [jobs, providerId, jobQuery],
  )
  const selectedJob = useMemo(
    () => (jobId ? allOwnJobs.find((j) => j.id === jobId) || null : null),
    [jobId, allOwnJobs],
  )

  const validation = useMemo(
    () => validateSupportDraft({ category, description }),
    [category, description],
  )
  const categoryMeta = getCategoryMeta(category)
  const isDirty = Boolean(description.trim() || jobId)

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
      jobId: jobId || null,
      description: validation.normalized.description,
    })
  }

  return (
    <div className="psp-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="psp-drawer-backdrop"
        aria-label="Close support request drawer"
        onClick={attemptClose}
      />
      <aside className="psp-drawer-panel">
        <header className="psp-drawer-head">
          <div>
            <h2 id={titleId}>Raise a support request</h2>
            <p>Tell us what happened and provide the relevant details.</p>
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
            {/* Issue category */}
            <label className="psp-field">
              <span>
                Issue category <em className="psp-req">*</em>
              </span>
              <select
                className="psp-input"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {SUPPORT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.value} — {c.label}
                  </option>
                ))}
              </select>
              {touched && validation.errors.category && (
                <small className="psp-field-err" role="alert">
                  {validation.errors.category}
                </small>
              )}
            </label>

            {/* Searchable related job selector */}
            <div className="psp-field">
              <div className="psp-label-row">
                <label htmlFor="psp-job-select">Related job</label>
                <small className="psp-opt">Optional</small>
              </div>

              {allOwnJobs.length > 0 && (
                <div className="psp-search-wrap is-compact">
                  <Search size={14} aria-hidden="true" />
                  <input
                    type="search"
                    className="psp-search-input"
                    placeholder="Filter your assigned jobs..."
                    aria-label="Filter your assigned jobs"
                    value={jobQuery}
                    onChange={(e) => setJobQuery(e.target.value)}
                  />
                </div>
              )}

              <select
                id="psp-job-select"
                className="psp-input"
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
              >
                <option value="">No related job</option>
                {matchingJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    #{j.ref} — {j.taskLabel}
                  </option>
                ))}
              </select>

              {jobQuery && matchingJobs.length === 0 && (
                <small className="psp-muted-hint">No assigned jobs match your filter.</small>
              )}

              {selectedJob && (
                <div className="psp-job-summary">
                  <div className="psp-js-top">
                    <strong className="tabular-nums">#{selectedJob.ref}</strong>
                    <StatusBadge status={selectedJob.status} />
                  </div>
                  <dl className="psp-js-dl">
                    <div>
                      <dt>Service type</dt>
                      <dd>{selectedJob.serviceType}</dd>
                    </div>
                    <div>
                      <dt>Scheduled</dt>
                      <dd className="tabular-nums">{selectedJob.scheduledDate}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </div>

            {/* Description */}
            <label className="psp-field">
              <div className="psp-label-row">
                <span>
                  Description <em className="psp-req">*</em>
                </span>
                <small className="psp-char tabular-nums">
                  {description.length} / {SUPPORT_DESC_MAX}
                </small>
              </div>
              <textarea
                rows={5}
                className={'psp-input psp-textarea' + (touched && validation.errors.description ? ' is-invalid' : '')}
                maxLength={SUPPORT_DESC_MAX}
                value={description}
                placeholder={categoryMeta.placeholder}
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
                Prototype requests are stored locally in this browser. Do not enter personal IDs,
                bank details, or sensitive information.
              </span>
            </div>
          </div>

          <footer className="psp-drawer-foot">
            <button type="button" className="psp-btn-outline" onClick={attemptClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="psp-btn-primary"
              disabled={!validation.valid}
            >
              Submit request
            </button>
          </footer>
        </form>

        {confirmDiscard && (
          <div className="psp-discard-overlay" role="alertdialog" aria-modal="true" aria-label="Discard draft support request">
            <div className="psp-discard-card">
              <h3>Discard this request draft?</h3>
              <p>Your entered description and job selection have not been saved yet.</p>
              <div className="psp-discard-actions">
                <button type="button" className="psp-btn-outline" onClick={() => setConfirmDiscard(false)}>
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
