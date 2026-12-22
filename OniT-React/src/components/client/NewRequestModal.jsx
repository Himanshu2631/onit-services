import { useEffect, useId, useRef, useState } from 'react'
import { CheckCircle2, Upload, X } from 'lucide-react'
import {
  availableSlots,
  getServiceById,
  serviceCatalog,
  slots,
  visitDate,
} from '../../data/catalog'
import { VALID_PRIORITIES } from '../../utils/csv'
import { usePlatform } from '../../context/AppContext'

export default function NewRequestModal({
  open,
  onClose,
  clientId,
  sites = [],
  initialSiteId = '',
  initialCustomer = null,
  initialPincode = '',
  initialServiceId = '',
}) {
  const { state, actions } = usePlatform()
  const titleId = useId()
  const activeSites = sites.filter((s) => !s.archived)
  const defaultSite =
    activeSites.find((s) => s.id === initialSiteId) ||
    activeSites.find((s) => s.isDefault) ||
    activeSites[0] ||
    null

  const [siteId, setSiteId] = useState(initialCustomer?.siteId || defaultSite?.id || '')
  const [serviceId, setServiceId] = useState(
    initialServiceId && serviceCatalog.some((s) => s.id === initialServiceId)
      ? initialServiceId
      : serviceCatalog[0].id,
  )
  const [taskIndex, setTaskIndex] = useState(0)
  const [pincode, setPincode] = useState(
    initialPincode || initialCustomer?.pincode || defaultSite?.pincode || '201309',
  )
  const [address, setAddress] = useState(initialCustomer?.address || defaultSite?.address || '')
  const [priority, setPriority] = useState('Medium')
  const [dayOffset, setDayOffset] = useState(availableSlots(0).length ? 0 : 1)
  const [slotIndex, setSlotIndex] = useState(availableSlots(availableSlots(0).length ? 0 : 1)[0] ?? 0)
  const [description, setDescription] = useState('')
  const [previewUrl, setPreviewUrl] = useState('')
  const [error, setError] = useState('')
  const [pendingKey, setPendingKey] = useState('')
  const [createdJob, setCreatedJob] = useState(null)
  const lockRef = useRef(false)
  const keyRef = useRef(`cl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)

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
    const found = state.jobs.find((j) => j.submissionKey === pendingKey)
    if (found) setCreatedJob(found)
  }, [pendingKey, createdJob, state.jobs])

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  if (!open) return null

  const selectedService = getServiceById(serviceId) || serviceCatalog[0]
  const safeTaskIndex = Math.min(taskIndex, selectedService.tasks.length - 1)
  const selectedSite = activeSites.find((s) => s.id === siteId) || null

  function handleSiteChange(nextId) {
    setSiteId(nextId)
    const s = activeSites.find((item) => item.id === nextId)
    if (s) {
      setPincode(s.pincode)
      setAddress(s.address)
    }
    setError('')
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (lockRef.current) return
    if (!selectedSite) {
      setError('Add or select an active business site first.')
      return
    }
    if (!/^\d{6}$/.test(pincode)) {
      setError('Enter a valid 6-digit PIN code.')
      return
    }
    const pinEntry = state.pincodeCoverage.find((p) => p.pincode === pincode && p.active)
    if (!pinEntry) {
      setError(`PIN ${pincode} is not currently covered. Use 201014, 201309 or 201010.`)
      return
    }
    if (!address.trim()) {
      setError('Enter the site address.')
      return
    }
    if (!description.trim()) {
      setError('Describe the service issue.')
      return
    }

    lockRef.current = true
    setError('')
    setPendingKey(keyRef.current)
    actions.createClientTicket({
      ownerId: clientId,
      siteId: selectedSite.id,
      siteLabel: selectedSite.name,
      serviceId,
      taskIndex: safeTaskIndex,
      taskLabel: selectedService.tasks[safeTaskIndex].name,
      areaIndex: pinEntry.areaIndex ?? selectedSite.areaIndex ?? 0,
      pincode,
      priority,
      description: description.trim(),
      scheduledDate: visitDate(dayOffset),
      scheduledSlot: slots[slotIndex],
      amount: selectedService.tasks[safeTaskIndex].price,
      customerId: initialCustomer?.id || null,
      customerName: initialCustomer?.name || '',
      customerPhone: initialCustomer?.phone || '',
      autoAssign: false,
      submissionKey: keyRef.current,
    })
  }

  return (
    <div className="wizard-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="pro-drawer-backdrop" aria-label="Close new request form" onClick={onClose} />
      <div className="wizard-panel">
        <div className="wizard-head">
          <h2 id={titleId} className="text-xl">
            {createdJob ? 'Ticket created' : 'New service request'}
          </h2>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="wizard-body">
          {createdJob ? (
            <div className="stack">
              <div className="info info-success flex items-start gap-2.5">
                <CheckCircle2 size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="tabular-nums block">Ticket #{createdJob.ref}</strong>
                  <span className="text-sm">
                    {createdJob.siteLabel} · {createdJob.taskLabel} ({createdJob.priority})
                  </span>
                </div>
              </div>
              <p className="text-sm text-muted">
                Added to shared state and available for provider assignment.
              </p>
              <button type="button" className="btn" onClick={onClose}>
                Done
              </button>
            </div>
          ) : (
            <form id="client-new-req-form" onSubmit={handleSubmit} noValidate className="stack">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-bold">
                  Business site
                  <select className="ds-select" value={siteId} onChange={(e) => handleSiteChange(e.target.value)}>
                    {activeSites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.pincode})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 text-sm font-bold">
                  Priority
                  <select className="ds-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                    {VALID_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 text-sm font-bold">
                  Service category
                  <select
                    className="ds-select"
                    value={serviceId}
                    onChange={(e) => {
                      setServiceId(e.target.value)
                      setTaskIndex(0)
                    }}
                  >
                    {serviceCatalog.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 text-sm font-bold">
                  Task
                  <select
                    className="ds-select"
                    value={safeTaskIndex}
                    onChange={(e) => setTaskIndex(Number(e.target.value))}
                  >
                    {selectedService.tasks.map((t, idx) => (
                      <option key={t.id} value={idx}>
                        {t.name} (₹{t.price} sample)
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 text-sm font-bold">
                  PIN code
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="ds-select tabular-nums"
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
                    {[0, 1, 2]
                      .filter((d) => availableSlots(d).length > 0)
                      .map((d) => (
                        <option key={d} value={d}>
                          {visitDate(d)}
                        </option>
                      ))}
                  </select>
                </label>
              </div>

              <label className="grid gap-1 text-sm font-bold">
                Preferred time slot
                <select
                  className="ds-select"
                  value={slotIndex}
                  onChange={(e) => setSlotIndex(Number(e.target.value))}
                >
                  {availableSlots(dayOffset).map((s) => (
                    <option key={s} value={s}>
                      {slots[s]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1 text-sm font-bold">
                Site address
                <input
                  type="text"
                  className="ds-select"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </label>

              <label className="grid gap-1 text-sm font-bold">
                Problem description
                <textarea
                  rows="3"
                  maxLength={300}
                  value={description}
                  placeholder="Describe the maintenance issue and access details…"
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
                      const file = e.target.files?.[0]
                      if (!file) return
                      if (previewUrl) URL.revokeObjectURL(previewUrl)
                      setPreviewUrl(URL.createObjectURL(file))
                    }}
                  />
                </label>
                {previewUrl && (
                  <img src={previewUrl} alt="Selected preview" className="size-10 rounded-lg object-cover border border-line" />
                )}
              </div>

              {error && (
                <p className="info info-error text-sm" role="alert">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>

        {!createdJob && (
          <div className="wizard-foot">
            <button type="button" className="outline-btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="client-new-req-form" className="btn">
              Create Ticket
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
