import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Receipt,
  RefreshCcw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_MAX_LENGTH,
  filterEligibleJobsForComplaint,
  formatComplaintRef,
  validateComplaintDraft,
} from '../../../utils/corporateComplaints'
import { StatusBadge } from '../../common/DashboardUI'
import ServiceThumbnail from '../../common/ServiceThumbnail'

const CATEGORY_ICONS = {
  'Service quality': ShieldAlert,
  'Follow-up check': RefreshCcw,
  'Billing question': Receipt,
  'Scheduling delay': Clock,
}

export default function RaiseComplaintDrawer({
  open,
  jobs = [],
  selectedSiteId = 'all',
  createdComplaintOverride = null,
  onClose,
  onSubmitComplaint,
  onViewCreatedComplaint,
}) {
  const titleId = useId()
  const panelRef = useRef(null)
  const searchRef = useRef(null)
  const submittingRef = useRef(false)

  const [jobQuery, setJobQuery] = useState('')
  const [selectedJobId, setSelectedJobId] = useState('')
  const [category, setCategory] = useState('Service quality')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [createdComplaint, setCreatedComplaint] = useState(null)

  const eligibleJobs = useMemo(
    () => filterEligibleJobsForComplaint({ jobs, selectedSiteId, query: jobQuery }),
    [jobs, selectedSiteId, jobQuery],
  )
  const allSiteEligibleJobs = useMemo(
    () => filterEligibleJobsForComplaint({ jobs, selectedSiteId, query: '' }),
    [jobs, selectedSiteId],
  )
  const selectedJob = allSiteEligibleJobs.find((j) => j.id === selectedJobId) || null
  const confirmedComplaint = createdComplaintOverride || createdComplaint
  const isDirty = Boolean(
    !confirmedComplaint && (selectedJobId || description.trim() || category !== 'Service quality'),
  )

  // Reset form cleanly whenever drawer opens
  useEffect(() => {
    if (!open) return undefined
    setJobQuery('')
    setSelectedJobId('')
    setCategory('Service quality')
    setDescription('')
    setErrors({})
    setSubmitting(false)
    submittingRef.current = false
    setConfirmDiscard(false)
    setCreatedComplaint(null)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => searchRef.current?.focus(), 30)

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (submittingRef.current) return
        if (confirmDiscard) {
          setConfirmDiscard(false)
        } else {
          attemptClose()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  function attemptClose() {
    if (isDirty) {
      setConfirmDiscard(true)
      return
    }
    onClose()
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (submittingRef.current) return
    const nextErrors = validateComplaintDraft({
      jobId: selectedJobId,
      category,
      description,
    })
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    submittingRef.current = true
    setSubmitting(true)
    const submissionKey = `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const created = onSubmitComplaint({
      jobId: selectedJobId,
      category,
      description: description.trim(),
      submissionKey,
    })
    setCreatedComplaint(created || { submissionKey, status: 'open' })
    setSubmitting(false)
    submittingRef.current = false
  }

  if (!open) return null

  const hasErrorsNow =
    !selectedJobId || !description.trim() || description.trim().length > COMPLAINT_MAX_LENGTH

  return (
    <div className="cc-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="cc-drawer-backdrop"
        aria-label="Close raise complaint drawer"
        onClick={attemptClose}
      />
      <aside className="cc-drawer-panel" ref={panelRef}>
        <header className="cc-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} className="cc-drawer-title">
              {confirmedComplaint ? 'Complaint submitted' : 'Raise a complaint'}
            </h2>
            {!confirmedComplaint && (
              <p className="cc-drawer-sub">
                Select a service request and tell us what went wrong.
              </p>
            )}
          </div>
          <button
            type="button"
            className="cc-drawer-close"
            aria-label="Close"
            onClick={attemptClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {confirmedComplaint ? (
          <>
            <div className="cc-drawer-body cc-success-body" role="status" aria-live="polite">
              <span className="cc-success-icon" aria-hidden="true">
                <CheckCircle2 size={34} />
              </span>
              <h3>Your complaint has been recorded.</h3>
              {confirmedComplaint.id && (
                <p className="cc-success-ref tabular-nums">
                  Reference: <strong>{formatComplaintRef(confirmedComplaint.id)}</strong>
                </p>
              )}
              <span className="cc-status-badge is-open">
                <span className="cc-status-dot" aria-hidden="true" />
                <span>Open</span>
              </span>
              <p className="cc-proto-note">
                Prototype notice: saved locally in this browser for demonstration.
              </p>
            </div>
            <footer className="cc-drawer-foot">
              <button
                type="button"
                className="cc-btn-outline"
                onClick={onClose}
              >
                Done
              </button>
              {confirmedComplaint.id && (
                <button
                  type="button"
                  className="cc-btn-primary"
                  onClick={() => onViewCreatedComplaint?.(confirmedComplaint.id)}
                >
                  <span>View complaint</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </footer>
          </>
        ) : allSiteEligibleJobs.length === 0 ? (
          <>
            <div className="cc-drawer-body cc-success-body">
              <h3>No eligible service requests are available.</h3>
              <p className="cc-drawer-sub">
                Create or switch to a site with service requests before raising a complaint.
              </p>
              <Link to="/client/tickets" className="cc-btn-primary" onClick={onClose}>
                <span>Go to Service Requests</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </>
        ) : (
          <form className="cc-form-flex" onSubmit={handleSubmit} noValidate>
            <div className="cc-drawer-body">
              {confirmDiscard && (
                <div className="cc-discard-bar" role="alertdialog" aria-label="Discard complaint">
                  <span>Discard your unsaved complaint draft?</span>
                  <div className="cc-discard-actions">
                    <button
                      type="button"
                      className="cc-btn-outline is-sm"
                      onClick={() => setConfirmDiscard(false)}
                    >
                      Keep editing
                    </button>
                    <button
                      type="button"
                      className="cc-btn-danger is-sm"
                      onClick={onClose}
                    >
                      Discard
                    </button>
                  </div>
                </div>
              )}

              {/* Field 1: Searchable Related Service Request */}
              <div className="cc-field">
                <label className="cc-field-label" htmlFor="cc-job-search">
                  Related service request
                </label>
                <div className="cc-search-field">
                  <Search size={15} className="cc-search-icon" aria-hidden="true" />
                  <input
                    ref={searchRef}
                    id="cc-job-search"
                    type="search"
                    className="cc-search-input"
                    placeholder="Search by job ID, service, task or site"
                    value={jobQuery}
                    onChange={(e) => setJobQuery(e.target.value)}
                  />
                </div>

                <div className="cc-job-picker" role="listbox" aria-label="Select service request">
                  {eligibleJobs.length === 0 ? (
                    <p className="cc-job-empty">No requests match &ldquo;{jobQuery}&rdquo;.</p>
                  ) : (
                    eligibleJobs.slice(0, 8).map((job) => {
                      const svc = getServiceById(job.serviceId)
                      const isSel = job.id === selectedJobId
                      return (
                        <button
                          key={job.id}
                          type="button"
                          role="option"
                          aria-selected={isSel}
                          className={'cc-job-option' + (isSel ? ' is-selected' : '')}
                          onClick={() => {
                            setSelectedJobId(job.id)
                            if (errors.jobId) setErrors((prev) => ({ ...prev, jobId: '' }))
                          }}
                        >
                          <span className="cc-job-opt-main">
                            <strong className="tabular-nums">#{job.ref}</strong>
                            <span>— {job.taskLabel}</span>
                          </span>
                          <small>{svc?.name || job.serviceId}</small>
                        </button>
                      )
                    })
                  )}
                </div>

                {selectedJob && (
                  <div className="cc-selected-job">
                    <span className="cc-svc-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={selectedJob.serviceId}
                        size={30}
                        className="cc-svc-img"
                        fallbackClassName="cc-svc-fallback"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong>{getServiceById(selectedJob.serviceId)?.name || selectedJob.serviceId}</strong>
                      <small>
                        {selectedJob.siteLabel} · <span className="tabular-nums">#{selectedJob.ref}</span>
                      </small>
                    </div>
                    <StatusBadge status={selectedJob.status} />
                  </div>
                )}

                {errors.jobId && (
                  <small className="cc-field-error" role="alert">
                    {errors.jobId}
                  </small>
                )}
              </div>

              {/* Field 2: Complaint Category Selection Grid */}
              <div className="cc-field">
                <span className="cc-field-label">Complaint category</span>
                <div className="cc-cat-grid" role="radiogroup" aria-label="Complaint category">
                  {COMPLAINT_CATEGORIES.map((cat) => {
                    const Icon = CATEGORY_ICONS[cat] || ShieldAlert
                    const active = category === cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={'cc-cat-card' + (active ? ' is-selected' : '')}
                        onClick={() => {
                          setCategory(cat)
                          if (errors.category) setErrors((prev) => ({ ...prev, category: '' }))
                        }}
                      >
                        <Icon size={16} aria-hidden="true" />
                        <span>{cat}</span>
                      </button>
                    )
                  })}
                </div>
                {errors.category && (
                  <small className="cc-field-error" role="alert">
                    {errors.category}
                  </small>
                )}
              </div>

              {/* Field 3: Issue Description */}
              <label className="cc-field">
                <span className="cc-field-label">Describe the issue</span>
                <textarea
                  rows="4"
                  maxLength={COMPLAINT_MAX_LENGTH}
                  className={'cc-textarea' + (errors.description ? ' is-invalid' : '')}
                  placeholder="Tell us what happened and what needs attention."
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value)
                    if (errors.description) setErrors((prev) => ({ ...prev, description: '' }))
                  }}
                />
                <div className="cc-textarea-foot">
                  {errors.description ? (
                    <small className="cc-field-error" role="alert">
                      {errors.description}
                    </small>
                  ) : (
                    <span />
                  )}
                  <small className="cc-char-count tabular-nums">
                    {description.length} / {COMPLAINT_MAX_LENGTH}
                  </small>
                </div>
              </label>
            </div>

            <footer className="cc-drawer-foot">
              <button type="button" className="cc-btn-outline" onClick={attemptClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="cc-btn-primary"
                disabled={hasErrorsNow || submitting}
              >
                <span>{submitting ? 'Submitting…' : 'Submit complaint'}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </footer>
          </form>
        )}
      </aside>
    </div>
  )
}
