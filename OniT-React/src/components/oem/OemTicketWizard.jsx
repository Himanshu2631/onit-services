import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck, Upload, X } from 'lucide-react'
import { availableSlots, getServiceById, slots, visitDate } from '../../data/catalog'
import {
  assessProductWarranty,
  DEFAULT_TAT_TARGETS,
  VALID_OEM_SERVICE_TYPES,
} from '../../utils/oemAnalytics'
import { checkProviderEligibility } from '../../utils/dispatch'
import { VALID_PRIORITIES } from '../../utils/csv'
import { cleanMobile, validateIndianMobile } from '../../utils/auth'
import { usePlatform } from '../../context/AppContext'

const STEPS = ['Product', 'Service', 'Customer', 'Review']

export default function OemTicketWizard({
  open,
  onClose,
  oemId,
  products = [],
  initialProductId = '',
  initialPincode = '',
  initialServiceType = '',
}) {
  const { state, actions } = usePlatform()
  const titleId = useId()
  const activeProducts = products.filter((p) => !p.archived)
  const initialProduct =
    activeProducts.find((p) => p.id === initialProductId) || activeProducts[0] || null

  const [step, setStep] = useState(0)
  const [productId, setProductId] = useState(initialProduct?.id || '')
  const [serialNumber, setSerialNumber] = useState('')
  const [purchaseDate, setPurchaseDate] = useState('')
  const [serviceType, setServiceType] = useState(
    initialProduct?.supportedServiceTypes?.[0] || 'Repair',
  )
  const [priority, setPriority] = useState('Medium')
  const [description, setDescription] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [customerName, setCustomerName] = useState('Sample Customer')
  const [customerPhone, setCustomerPhone] = useState('9810010099')
  const [pincode, setPincode] = useState('201014')
  const [address, setAddress] = useState('Tower B, Sample Locality, Indirapuram')
  const [dayOffset, setDayOffset] = useState(availableSlots(0).length ? 0 : 1)
  const [slotIndex, setSlotIndex] = useState(availableSlots(availableSlots(0).length ? 0 : 1)[0] ?? 0)
  const [preferredProviderId, setPreferredProviderId] = useState('')
  const [error, setError] = useState('')
  const [pendingKey, setPendingKey] = useState('')
  const [createdJob, setCreatedJob] = useState(null)
  const lockRef = useRef(false)
  const keyRef = useRef(`oem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)

  const product = activeProducts.find((p) => p.id === productId) || activeProducts[0] || null
  const supportedTypes = product?.supportedServiceTypes?.length
    ? product.supportedServiceTypes
    : VALID_OEM_SERVICE_TYPES
  const warranty = useMemo(
    () => assessProductWarranty({ product, purchaseDate, requestDate: Date.now() }),
    [product, purchaseDate],
  )
  const pinEntry = state.pincodeCoverage.find((p) => p.pincode === pincode && p.active) || null
  const eligiblePros = useMemo(
    () =>
      product
        ? state.serviceProviders.filter(
            (p) =>
              checkProviderEligibility(
                p,
                {
                  serviceId: product.serviceId,
                  pincode,
                  areaIndex: pinEntry?.areaIndex ?? 0,
                  rejectedByProviderIds: [],
                },
                state.jobs,
              ).eligible,
          )
        : [],
    [product, state.serviceProviders, state.jobs, pincode, pinEntry],
  )

  useEffect(() => {
    if (!open) return
    const matchedProd =
      activeProducts.find((p) => p.id === initialProductId) || activeProducts[0] || null
    if (matchedProd) setProductId(matchedProd.id)
    if (initialPincode) setPincode(initialPincode)
    if (initialServiceType) {
      setServiceType(initialServiceType)
    } else if (matchedProd?.supportedServiceTypes?.[0]) {
      setServiceType(matchedProd.supportedServiceTypes[0])
    }
    setStep(0)
    setError('')
    setCreatedJob(null)
    setPendingKey('')
    lockRef.current = false
    keyRef.current = `oem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialProductId, initialPincode, initialServiceType])

  useEffect(() => {
    if (!open) return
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
  }, [open, onClose])

  useEffect(() => {
    if (!pendingKey || createdJob) return
    const actual = state.jobs.find((j) => j.submissionKey === pendingKey)
    if (actual) setCreatedJob(actual)
  }, [pendingKey, createdJob, state.jobs])

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl) }, [previewUrl])

  if (!open) return null

  function next() {
    setError('')
    if (step === 0 && !product) {
      setError('Select an active product model.')
      return
    }
    if (step === 1 && !description.trim()) {
      setError('Describe the service issue or installation requirement.')
      return
    }
    if (step === 2) {
      if (!customerName.trim()) {
        setError('Enter a sample customer name.')
        return
      }
      const mErr = validateIndianMobile(customerPhone)
      if (mErr) {
        setError(mErr)
        return
      }
      if (!pinEntry) {
        setError(`PIN ${pincode} is not in active demo coverage. Use 201014, 201309 or 201010.`)
        return
      }
      if (!address.trim()) {
        setError('Enter the service address.')
        return
      }
    }
    setStep((s) => Math.min(3, s + 1))
  }

  function confirm() {
    if (lockRef.current || !product) return
    lockRef.current = true
    const svc = getServiceById(product.serviceId)
    setPendingKey(keyRef.current)
    actions.createOemTicket({
      ownerId: oemId,
      productId: product.id,
      serviceId: product.serviceId,
      serviceType,
      serialNumber: serialNumber.trim(),
      purchaseDate,
      warrantyStatus: warranty.status,
      warrantyReason: warranty.reason,
      taskIndex: 0,
      taskLabel: `${serviceType} — ${svc?.name || product.name}`,
      customerName: customerName.trim(),
      customerPhone: '+91 ' + cleanMobile(customerPhone),
      pincode,
      areaIndex: pinEntry?.areaIndex ?? 0,
      siteLabel: address.trim(),
      priority,
      description: description.trim(),
      scheduledDate: visitDate(dayOffset),
      scheduledSlot: slots[slotIndex],
      preferredProviderId: preferredProviderId || null,
      type: warranty.status === 'in_warranty' ? 1 : warranty.status === 'pending_verification' ? 2 : 0,
      submissionKey: keyRef.current,
    })
  }

  return (
    <div className="wizard-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="pro-drawer-backdrop" aria-label="Close ticket wizard" onClick={onClose} />
      <div className="wizard-panel">
        <div className="wizard-head">
          <div>
            <h2 id={titleId} className="text-xl">
              {createdJob ? 'OEM Ticket created' : 'Create OEM service ticket'}
            </h2>
            {!createdJob && (
              <small>
                Step {step + 1} of 4 · {STEPS[step]}
              </small>
            )}
          </div>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {!createdJob && (
          <nav className="wizard-steps" aria-label="OEM ticket steps">
            {STEPS.map((label, idx) => (
              <button
                key={label}
                type="button"
                disabled={idx > step}
                className={'wizard-step' + (idx === step ? ' is-active' : '') + (idx < step ? ' is-done' : '')}
                onClick={() => idx < step && setStep(idx)}
              >
                <span className="wizard-step-dot">{idx + 1}</span>
                <span>{label}</span>
              </button>
            ))}
          </nav>
        )}

        <div className="wizard-body">
          {createdJob ? (
            <div className="stack">
              <div className="info info-success flex items-start gap-2.5">
                <CheckCircle2 size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="tabular-nums block">Ticket #{createdJob.ref}</strong>
                  <span className="text-sm">
                    {createdJob.serviceType} · {createdJob.scheduledDate} ({createdJob.warrantyStatus.replaceAll('_', ' ')})
                  </span>
                </div>
              </div>
              <p className="text-sm text-muted">
                Saved to shared state and available to eligible technicians immediately.
              </p>
              <button type="button" className="btn" onClick={onClose}>
                Done
              </button>
            </div>
          ) : step === 0 ? (
            <div className="stack">
              <label className="grid gap-1 text-sm font-bold">
                Product model
                <select
                  className="ds-select"
                  value={productId}
                  onChange={(e) => {
                    const nextId = e.target.value
                    setProductId(nextId)
                    const np = activeProducts.find((p) => p.id === nextId)
                    if (np?.supportedServiceTypes?.length) setServiceType(np.supportedServiceTypes[0])
                  }}
                >
                  {activeProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-bold">
                  Serial number
                  <input
                    className="ds-select"
                    placeholder="e.g. BL15-2026-0091"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                  />
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Purchase date
                  <input
                    type="date"
                    className="ds-select"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                  />
                </label>
              </div>

              <div className="info info-info text-xs flex items-start gap-2">
                <ShieldCheck size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong>{warranty.label}</strong> — {warranty.reason}
                </div>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="stack">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-bold">
                  Service type
                  <select className="ds-select" value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
                    {supportedTypes.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Priority
                  <select className="ds-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                    {VALID_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p} (demo target: {DEFAULT_TAT_TARGETS[p]}h)
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="grid gap-1 text-sm font-bold">
                Issue description
                <textarea
                  rows="3"
                  value={description}
                  placeholder="Describe the fault, installation need or inspection scope…"
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="outline-btn py-2 px-3 min-h-[38px] text-xs cursor-pointer">
                  <Upload size={14} aria-hidden="true" />
                  Optional photo preview (local only)
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (!f) return
                      if (previewUrl) URL.revokeObjectURL(previewUrl)
                      setPreviewUrl(URL.createObjectURL(f))
                    }}
                  />
                </label>
                {previewUrl && (
                  <img src={previewUrl} alt="Preview" className="size-10 rounded-lg object-cover border border-line" />
                )}
              </div>
            </div>
          ) : step === 2 ? (
            <div className="stack">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-bold">
                  Sample customer name
                  <input className="ds-select" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Demo mobile
                  <div className="mobile-input-wrap">
                    <span className="mobile-prefix">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(cleanMobile(e.target.value))}
                    />
                  </div>
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  PIN code
                  <input
                    className="ds-select tabular-nums"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Preferred date
                  <select
                    className="ds-select"
                    value={dayOffset}
                    onChange={(e) => {
                      const d = Number(e.target.value)
                      setDayOffset(d)
                      setSlotIndex(availableSlots(d)[0] ?? 0)
                    }}
                  >
                    {[0, 1, 2].filter((d) => availableSlots(d).length > 0).map((d) => (
                      <option key={d} value={d}>
                        {visitDate(d)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="grid gap-1 text-sm font-bold">
                Address
                <input className="ds-select" value={address} onChange={(e) => setAddress(e.target.value)} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-bold">
                  Time slot
                  <select className="ds-select" value={slotIndex} onChange={(e) => setSlotIndex(Number(e.target.value))}>
                    {availableSlots(dayOffset).map((s) => (
                      <option key={s} value={s}>
                        {slots[s]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Eligible technician
                  <select
                    className="ds-select"
                    value={preferredProviderId}
                    onChange={(e) => setPreferredProviderId(e.target.value)}
                  >
                    <option value="">Leave unassigned (manual allocation)</option>
                    {eligiblePros.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          ) : (
            <div className="stack">
              <div className="box saved text-sm">
                <strong>{product?.name} ({product?.sku})</strong>
                <small>Serial: {serialNumber || 'Not provided'} · Warranty: {warranty.label}</small>
              </div>
              <div className="box text-sm">
                <strong>{serviceType} · {priority} priority</strong>
                <small>Demo resolution target: {DEFAULT_TAT_TARGETS[priority]} hours</small>
                <p className="text-ink-secondary">{description}</p>
              </div>
              <div className="box text-sm">
                <strong>{customerName} · {visitDate(dayOffset)} · {slots[slotIndex]}</strong>
                <small>{address} ({pincode})</small>
              </div>
            </div>
          )}

          {error && (
            <p className="info info-error text-sm mt-3" role="alert">
              {error}
            </p>
          )}
        </div>

        {!createdJob && (
          <div className="wizard-foot">
            <button type="button" className="outline-btn" onClick={() => (step === 0 ? onClose() : setStep((s) => s - 1))}>
              {step === 0 ? 'Cancel' : (
                <>
                  <ArrowLeft size={15} aria-hidden="true" />
                  Back
                </>
              )}
            </button>
            {step < 3 ? (
              <button type="button" className="btn" onClick={next}>
                Continue
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="btn" onClick={confirm}>
                Confirm Ticket
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
