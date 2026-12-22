import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Camera,
  Check,
  CheckCircle2,
  Package,
  Play,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import {
  PROVIDER_COMPLETION_OTP,
  validateCompletionOtp,
} from '../../utils/providerAnalytics'
import { usePlatform } from '../../context/AppContext'

const EXEC_STEPS = ['Accept', 'Start', 'Evidence', 'Summary', 'OTP', 'Done']
const MAX_IMG_BYTES = 5 * 1024 * 1024

function initialStepForJob(job) {
  if (!job) return 0
  if (job.status === 'completed') return 5
  if (job.status === 'in_progress') return 2
  if (job.status === 'accepted') return 1
  return 0
}

export default function JobExecutionModal({ jobId, providerId, onClose }) {
  const { state, actions } = usePlatform()
  const titleId = useId()
  const job = state.jobs.find((j) => j.id === jobId) || null
  const [step, setStep] = useState(() => initialStepForJob(job))
  const [beforePreview, setBeforePreview] = useState(null) // { url, name }
  const [afterPreview, setAfterPreview] = useState(null)
  const [imgError, setImgError] = useState('')
  const [workPerformed, setWorkPerformed] = useState('')
  const [notes, setNotes] = useState('')
  const [followUp, setFollowUp] = useState('')
  const [remarks, setRemarks] = useState('')
  const [selectedPartId, setSelectedPartId] = useState('')
  const [partQty, setPartQty] = useState(1)
  const [digits, setDigits] = useState(['', '', '', '', '', ''])
  const [otpError, setOtpError] = useState('')
  const otpRefs = useRef([])
  const beforeUrlRef = useRef(null)
  const afterUrlRef = useRef(null)

  useEffect(() => {
    beforeUrlRef.current = beforePreview?.url || null
    afterUrlRef.current = afterPreview?.url || null
  }, [beforePreview, afterPreview])

  useEffect(() => {
    return () => {
      if (beforeUrlRef.current) URL.revokeObjectURL(beforeUrlRef.current)
      if (afterUrlRef.current) URL.revokeObjectURL(afterUrlRef.current)
    }
  }, [])

  useEffect(() => {
    if (!jobId) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [jobId, onClose])

  useEffect(() => {
    if (job?.status === 'completed') setStep(5)
  }, [job?.status])

  const compatibleParts = useMemo(() => {
    if (!job || job.source !== 'oem' || !job.productId) return []
    return state.spareParts.filter((sp) => sp.productId === job.productId)
  }, [job, state.spareParts])

  const usedPartsForJob = useMemo(() => {
    if (!job) return []
    return (state.partsUsage || []).filter((u) => u.jobId === job.id)
  }, [job, state.partsUsage])

  if (!job) return null
  const svc = getServiceById(job.serviceId)
  const otpCode = digits.join('')

  function handlePickImage(kind, file) {
    if (!file) return
    setImgError('')
    if (!file.type.startsWith('image/')) {
      setImgError('Choose a valid image file (PNG, JPG or WebP).')
      return
    }
    if (file.size > MAX_IMG_BYTES) {
      setImgError('Image must be 5 MB or smaller for local preview.')
      return
    }
    const url = URL.createObjectURL(file)
    if (kind === 'before') {
      if (beforePreview?.url) URL.revokeObjectURL(beforePreview.url)
      setBeforePreview({ url, name: file.name })
    } else {
      if (afterPreview?.url) URL.revokeObjectURL(afterPreview.url)
      setAfterPreview({ url, name: file.name })
    }
  }

  function removeImage(kind) {
    if (kind === 'before') {
      if (beforePreview?.url) URL.revokeObjectURL(beforePreview.url)
      setBeforePreview(null)
    } else {
      if (afterPreview?.url) URL.revokeObjectURL(afterPreview.url)
      setAfterPreview(null)
    }
  }

  function handleOtpChange(idx, val) {
    const clean = val.replace(/\D/g, '')
    setDigits((prev) => {
      const next = [...prev]
      next[idx] = clean ? clean[clean.length - 1] : ''
      return next
    })
    if (otpError) setOtpError('')
    if (clean && idx < 5) otpRefs.current[idx + 1]?.focus()
  }

  function handleOtpPaste(e) {
    e.preventDefault()
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
    if (!pasted) return
    const next = ['', '', '', '', '', '']
    for (let i = 0; i < pasted.length; i += 1) next[i] = pasted[i]
    setDigits(next)
    setOtpError('')
    otpRefs.current[Math.min(pasted.length, 5)]?.focus()
  }

  function handleAddOemPart() {
    if (!selectedPartId || !job.ownerId) return
    actions.addPartsUsage({
      oemId: job.ownerId,
      jobId: job.id,
      partId: selectedPartId,
      quantity: Number(partQty) || 1,
    })
    setSelectedPartId('')
    setPartQty(1)
  }

  function handleCompleteWithOtp() {
    const err = validateCompletionOtp(otpCode)
    if (err) {
      setOtpError(err)
      return
    }
    setOtpError('')
    actions.completeJob(job.id, providerId, {
      requireOtp: true,
      completionOtp: otpCode,
      completionMeta: {
        workPerformed: workPerformed.trim() || `${job.taskLabel} completed`,
        notes: notes.trim(),
        followUp: followUp.trim(),
        remarks: remarks.trim(),
        evidenceCount: (beforePreview ? 1 : 0) + (afterPreview ? 1 : 0),
      },
    })
  }

  return (
    <div className="wizard-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="pro-drawer-backdrop" aria-label="Close execution flow" onClick={onClose} />
      <div className="wizard-panel" style={{ maxWidth: '640px' }}>
        <div className="wizard-head">
          <div>
            <h2 id={titleId} className="text-lg tabular-nums">
              Execute #{job.ref} · {svc?.name || job.serviceId}
            </h2>
            <small className="text-xs text-muted">{job.taskLabel}</small>
          </div>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <ol className="wizard-steps prov-exec-steps" aria-label="Job execution steps">
          {EXEC_STEPS.map((label, idx) => (
            <li
              key={label}
              className={idx < step ? 'is-done' : idx === step ? 'is-active' : ''}
            >
              <span>{idx < step ? <Check size={11} /> : idx + 1}</span>
              <b className="hidden sm:inline">{label}</b>
            </li>
          ))}
        </ol>

        <div className="wizard-body grid gap-4">
          {/* STEP 1 — ACCEPT */}
          {step === 0 && (
            <div className="grid gap-3">
              <h3 className="text-base">Step 1 · Accept job</h3>
              <p className="text-sm text-ink-secondary">
                Accepting records your timestamp, unlocks full site address details, and notifies
                the originating account.
              </p>
              <div className="box saved text-sm">
                <strong>{job.scheduledDate} · {job.scheduledSlot}</strong>
                <small className="block text-muted">PIN {job.pincode} · Est. sample payout ₹{job.payoutAmount}</small>
              </div>
              <button
                type="button"
                className="btn w-full"
                onClick={() => {
                  actions.acceptJob(job.id, providerId)
                  setStep(1)
                }}
              >
                Accept &amp; continue
              </button>
            </div>
          )}

          {/* STEP 2 — START */}
          {step === 1 && (
            <div className="grid gap-3">
              <h3 className="text-base">Step 2 · Start service</h3>
              <p className="text-sm text-ink-secondary">
                When you arrive and begin work, update the shared job status to{' '}
                <strong>In Progress</strong> so the customer, client, or OEM sees live updates.
              </p>
              <div className="box saved text-sm">
                <strong>{job.siteLabel} ({job.pincode})</strong>
                <small className="block text-muted mt-0.5">{job.description}</small>
              </div>
              <button
                type="button"
                className="btn w-full"
                onClick={() => {
                  if (job.status === 'accepted') actions.startJob(job.id, providerId)
                  setStep(2)
                }}
              >
                <Play size={15} aria-hidden="true" />
                {job.status === 'accepted' ? 'Start service now' : 'Continue to evidence'}
              </button>
            </div>
          )}

          {/* STEP 3 — EVIDENCE */}
          {step === 2 && (
            <div className="grid gap-3">
              <div>
                <h3 className="text-base">Step 3 · Service evidence (optional)</h3>
                <p className="text-xs text-muted mt-0.5">
                  Local preview only — images are not uploaded or stored in localStorage (max 5 MB).
                </p>
              </div>
              {imgError && (
                <p className="text-xs font-bold text-error-fg" role="alert">
                  {imgError}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { kind: 'before', label: 'Before photo', preview: beforePreview },
                  { kind: 'after', label: 'After photo', preview: afterPreview },
                ].map(({ kind, label, preview }) => (
                  <div key={kind} className="box saved">
                    <strong className="text-sm">{label}</strong>
                    {preview ? (
                      <div className="grid gap-2 mt-1">
                        <img
                          src={preview.url}
                          alt={label + ' preview'}
                          className="w-full h-36 object-cover rounded-xl border border-line"
                        />
                        <small className="text-xs truncate">{preview.name}</small>
                        <div className="flex gap-2">
                          <label className="outline-btn py-1.5 px-3 min-h-[36px] text-xs cursor-pointer flex-1 text-center">
                            Replace
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => handlePickImage(kind, e.target.files?.[0])}
                            />
                          </label>
                          <button
                            type="button"
                            className="danger-btn py-1.5 px-2.5 min-h-[36px] text-xs"
                            aria-label={'Remove ' + label}
                            onClick={() => removeImage(kind)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <label className="prov-upload-box mt-1">
                        <Camera size={20} className="text-brand" aria-hidden="true" />
                        <span className="text-xs font-bold">Select image</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => handlePickImage(kind, e.target.files?.[0])}
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex gap-2 justify-end">
                <button type="button" className="btn" onClick={() => setStep(3)}>
                  Continue to summary
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 — SUMMARY (+ OEM spare parts) */}
          {step === 3 && (
            <div className="grid gap-3">
              <h3 className="text-base">Step 4 · Service summary</h3>
              <label className="grid gap-1 text-sm font-bold">
                Work performed
                <textarea
                  rows="2"
                  className="ds-select py-2"
                  value={workPerformed}
                  placeholder={`e.g. Completed ${job.taskLabel.toLowerCase()} and functional test`}
                  onChange={(e) => setWorkPerformed(e.target.value)}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-bold">
                  Technician notes
                  <input
                    type="text"
                    className="ds-select"
                    value={notes}
                    placeholder="Optional inspection observations"
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Follow-up recommendation
                  <input
                    type="text"
                    className="ds-select"
                    value={followUp}
                    placeholder="e.g. Filter clean in 6 months"
                    onChange={(e) => setFollowUp(e.target.value)}
                  />
                </label>
              </div>
              <label className="grid gap-1 text-sm font-bold">
                Completion remarks
                <input
                  type="text"
                  className="ds-select"
                  value={remarks}
                  placeholder="Optional customer sign-off note"
                  onChange={(e) => setRemarks(e.target.value)}
                />
              </label>

              {job.source === 'oem' && compatibleParts.length > 0 && (
                <div className="box saved grid gap-2">
                  <strong className="text-sm inline-flex items-center gap-1.5">
                    <Package size={15} className="text-brand" aria-hidden="true" />
                    OEM compatible spare parts
                  </strong>
                  <div className="flex flex-wrap gap-2">
                    <select
                      className="ds-select flex-1 min-h-[40px]"
                      value={selectedPartId}
                      onChange={(e) => setSelectedPartId(e.target.value)}
                    >
                      <option value="">Select spare part…</option>
                      {compatibleParts.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.name} (₹{sp.price})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      className="ds-select w-20 min-h-[40px] tabular-nums"
                      aria-label="Quantity"
                      value={partQty}
                      onChange={(e) => setPartQty(e.target.value)}
                    />
                    <button
                      type="button"
                      className="outline-btn b2b-action-btn"
                      disabled={!selectedPartId}
                      onClick={handleAddOemPart}
                    >
                      Log part
                    </button>
                  </div>
                  {usedPartsForJob.length > 0 && (
                    <ul className="text-xs text-muted grid gap-1 mt-1">
                      {usedPartsForJob.map((u) => (
                        <li key={u.id} className="tabular-nums">
                          {u.partName} × {u.quantity} = ₹{u.totalCost}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <p className="text-xs text-muted">
                No unapproved extra customer charges are added automatically.
              </p>

              <div className="flex justify-between gap-2">
                <button type="button" className="outline-btn" onClick={() => setStep(2)}>
                  Back
                </button>
                <button type="button" className="btn" onClick={() => setStep(4)}>
                  Continue to OTP
                </button>
              </div>
            </div>
          )}

          {/* STEP 5 — DEMO OTP COMPLETION */}
          {step === 4 && (
            <div className="grid gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-brand" aria-hidden="true" />
                <h3 className="text-base">Step 5 · Customer completion OTP</h3>
              </div>
              <div className="info info-info text-xs" role="note">
                Simulated confirmation — <strong>no SMS is sent</strong>. Separate from login OTP.
                Enter demo completion OTP <strong className="tabular-nums">{PROVIDER_COMPLETION_OTP}</strong>.
              </div>
              <div
                className="otp-grid"
                role="group"
                aria-label="6-digit completion OTP"
                onPaste={handleOtpPaste}
              >
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpRefs.current[idx] = el
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    aria-label={'Completion OTP digit ' + (idx + 1)}
                    aria-invalid={Boolean(otpError)}
                    className="otp-box tabular-nums"
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                  />
                ))}
              </div>
              {otpError && (
                <p className="text-xs font-bold text-error-fg" role="alert">
                  {otpError}
                </p>
              )}
              <button
                type="button"
                className="action text-xs justify-self-start"
                onClick={() => {
                  setDigits(PROVIDER_COMPLETION_OTP.split(''))
                  setOtpError('')
                }}
              >
                Fill Demo OTP ({PROVIDER_COMPLETION_OTP})
              </button>
              <div className="flex justify-between gap-2 pt-1">
                <button type="button" className="outline-btn" onClick={() => setStep(3)}>
                  Back
                </button>
                <button type="button" className="btn" onClick={handleCompleteWithOtp}>
                  Verify OTP &amp; complete job
                </button>
              </div>
            </div>
          )}

          {/* STEP 6 — COMPLETED */}
          {step === 5 && (
            <div className="grid justify-items-center text-center gap-3 py-4">
              <span className="symbol" style={{ width: '56px', height: '56px' }} aria-hidden="true">
                <CheckCircle2 size={28} />
              </span>
              <h3 className="text-xl tabular-nums">Job #{job.ref} completed</h3>
              <p className="text-sm text-ink-secondary max-w-md">
                Completion timestamp saved, originating dashboard updated, and sample payout of{' '}
                <strong className="tabular-nums">₹{job.payoutAmount || 0}</strong> recorded exactly
                once.
              </p>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                <Link to="/provider/earnings" className="outline-btn" onClick={onClose}>
                  View earnings
                </Link>
                <button type="button" className="btn" onClick={onClose}>
                  Back to jobs
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
