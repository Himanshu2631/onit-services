import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Info,
  MapPin,
  ShieldCheck,
  Sun,
  Sunrise,
  Sunset,
  Upload,
  X,
} from 'lucide-react'
import {
  advance,
  getServiceById,
  legacyIndexToServiceId,
  pins,
  serviceCatalog,
  warrantyDays,
} from '../../data/catalog'
import { getTaskPricing } from '../../utils/servicePricing'
import { classifyService } from '../../utils/classifier'
import { checkProviderEligibility } from '../../utils/dispatch'
import {
  addDaysToIsoDate,
  DEFAULT_BOOKING_HORIZON_DAYS,
  diffIsoDays,
  evaluateSlotsForDate,
  findNextAvailableDate,
  formatBookingDateLabel,
  formatCompactDateLabel,
  getIstNowParts,
  isDateBookable,
  TIME_SLOT_GROUPS,
} from '../../utils/scheduling'
import { cleanMobile, formatIndianMobile, validateIndianMobile } from '../../utils/auth'
import { usePlatform } from '../../context/AppContext'
import ServiceThumbnail from '../common/ServiceThumbnail'
import TaskThumbnail from '../common/TaskThumbnail'
import DatePickerCalendar from './DatePickerCalendar'
import { getMissingRequiredFields } from '../../utils/serviceDetails'

const STEP_LABELS = ['Service', 'Schedule', 'Details', 'Review']
const SLOT_GROUP_ICONS = { Sunrise, Sun, Sunset }

function findMatchingWarrantyJob(state, ownerId, serviceId, pincode) {
  const now = Date.now()
  const DAY_MS = 86400000
  const candidates = state.jobs
    .filter(
      (j) =>
        j.ownerRole === 'customer' &&
        j.ownerId === ownerId &&
        j.serviceId === serviceId &&
        j.pincode === pincode &&
        j.status === 'completed',
    )
    .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0))
  const latest = candidates[0]
  if (!latest) return { activePrior: null, expiredPrior: null, daysLeft: null }
  const left = latest.completedAt
    ? Math.max(0, warrantyDays - Math.floor((now - latest.completedAt) / DAY_MS))
    : null
  if (left === 0) return { activePrior: null, expiredPrior: latest, daysLeft: 0 }
  return { activePrior: latest, expiredPrior: null, daysLeft: left }
}

export default function UnifiedBookingModal() {
  const { modal, open, close, state, session, area, actions, selectors } = usePlatform()
  const navigate = useNavigate()
  const titleId = useId()
  const headingRef = useRef(null)
  const submitLockRef = useRef(false)
  const keepPreviewRef = useRef(false)
  const submissionKeyRef = useRef(`sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`)
  const draft = modal?.draft || null

  const ownerId =
    session?.role === 'customer' ? session.userId : state.customers[0].id
  const customerProfile = state.customers.find((c) => c.id === ownerId) || state.customers[0]
  const savedAddresses = selectors.addressesForCustomer(ownerId)
  const defaultAddress =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null

  const initialQuery = draft?.description ?? modal?.q ?? modal?.rebookJob?.description ?? ''
  const detected = useMemo(() => classifyService(initialQuery), [initialQuery])

  const initialServiceId = (() => {
    if (modal?.rebookJob?.serviceId && getServiceById(modal.rebookJob.serviceId)) {
      return modal.rebookJob.serviceId
    }
    if (modal?.previous?.serviceId && getServiceById(modal.previous.serviceId)) {
      return modal.previous.serviceId
    }
    if (modal?.serviceId && getServiceById(modal.serviceId)) return modal.serviceId
    if (Number.isInteger(modal?.i) && legacyIndexToServiceId[modal.i]) {
      const mapped = legacyIndexToServiceId[modal.i]
      if (mapped !== 'cleaning') return mapped
    }
    if (detected.serviceId && serviceCatalog.some((s) => s.id === detected.serviceId)) {
      return detected.serviceId
    }
    return serviceCatalog[0].id
  })()

  const initialPin = (() => {
    if (draft?.pinCode && /^\d{6}$/.test(draft.pinCode)) return draft.pinCode
    if (modal?.rebookJob?.pincode) return modal.rebookJob.pincode
    if (modal?.previous?.pincode) return modal.previous.pincode
    if (modal?.pin && /^\d{6}$/.test(modal.pin)) return modal.pin
    if (Number.isInteger(modal?.location) && pins[modal.location]) return pins[modal.location]
    if (defaultAddress?.pincode) return defaultAddress.pincode
    return Number.isInteger(area) ? pins[area] || '' : ''
  })()

  const istToday = useMemo(() => getIstNowParts().isoDate, [])
  const [selectedDateIso, setSelectedDateIso] = useState(
    () => draft?.selectedDateIso || istToday,
  )
  const [selectedSlotId, setSelectedSlotId] = useState(draft?.selectedSlotId || '')
  const [calendarOpen, setCalendarOpen] = useState(false)

  const [step, setStep] = useState(
    Number.isInteger(modal?.initialStep) && modal.initialStep >= 0 && modal.initialStep <= 3
      ? modal.initialStep
      : 0,
  )
  const [serviceId, setServiceId] = useState(initialServiceId)
  const [taskIndex, setTaskIndex] = useState(() => {
    const svc = getServiceById(initialServiceId)
    if (modal?.taskId && svc?.tasks?.length) {
      const idx = svc.tasks.findIndex((t) => t.id === modal.taskId)
      if (idx >= 0) return idx
    }
    if (Number.isInteger(modal?.taskIndex)) return modal.taskIndex
    if (Number.isInteger(modal?.rebookJob?.taskIndex)) return modal.rebookJob.taskIndex
    if (Number.isInteger(modal?.previous?.taskIndex)) return modal.previous.taskIndex
    return 0
  })
  const [description, setDescription] = useState(initialQuery)
  const [formValues, setFormValues] = useState(() =>
    draft?.formValues && typeof draft.formValues === 'object' ? draft.formValues : {},
  )
  const [promptedFieldIds, setPromptedFieldIds] = useState(() => {
    const svc = getServiceById(initialServiceId)
    const vals = draft?.formValues && typeof draft.formValues === 'object' ? draft.formValues : {}
    return getMissingRequiredFields(svc, vals).map((f) => f.id)
  })
  const [isRepeatClaim, setIsRepeatClaim] = useState(
    Boolean(draft?.isRepeatClaim ?? (modal?.previous || (!modal?.rebookJob && detected.repeat))),
  )
  const [previewUrl, setPreviewUrl] = useState(draft?.previewUrl || '')
  const [previewName, setPreviewName] = useState(draft?.previewName || '')

  const [custName, setCustName] = useState(draft?.custName ?? customerProfile?.name ?? '')
  const [custMobile, setCustMobile] = useState(
    cleanMobile(draft?.custMobile ?? customerProfile?.phone ?? ''),
  )
  const [pinCode, setPinCode] = useState(initialPin)
  const [selectedAddressId, setSelectedAddressId] = useState(
    draft?.selectedAddressId ?? defaultAddress?.id ?? 'new',
  )
  const [addressLine, setAddressLine] = useState(
    draft?.addressLine ??
      modal?.rebookJob?.siteLabel ??
      defaultAddress?.addressLine ??
      customerProfile?.address ??
      '',
  )
  const [saveNewAddress, setSaveNewAddress] = useState(Boolean(draft?.saveNewAddress))
  const [newAddressLabel, setNewAddressLabel] = useState(draft?.newAddressLabel || 'Home')
  const [stepError, setStepError] = useState('')
  const [pendingKey, setPendingKey] = useState('')
  const [confirmedRef, setConfirmedRef] = useState(null)

  const selectedService = getServiceById(serviceId) || serviceCatalog[0]
  const safeTaskIndex = Math.min(taskIndex, selectedService.tasks.length - 1)
  const selectedTask = selectedService.tasks[safeTaskIndex]
  const matchedPinEntry = state.pincodeCoverage.find((p) => p.pincode === pinCode) || null
  const areaIndex =
    matchedPinEntry && Number.isInteger(matchedPinEntry.areaIndex)
      ? matchedPinEntry.areaIndex
      : Number.isInteger(area)
        ? area
        : 0

  const liveRepeatCheck = useMemo(() => classifyService(description), [description])
  const warrantyMatch = useMemo(
    () => findMatchingWarrantyJob(state, ownerId, serviceId, pinCode),
    [state, ownerId, serviceId, pinCode],
  )
  const explicitPrior = modal?.previous || null
  const effectivePrior = explicitPrior || warrantyMatch.activePrior

  const draftJobForEligibility = useMemo(
    () => ({
      serviceId,
      pincode: pinCode,
      areaIndex,
      rejectedByProviderIds: [],
    }),
    [serviceId, pinCode, areaIndex],
  )

  const eligibleProviders = useMemo(
    () =>
      state.serviceProviders.filter(
        (provider) => checkProviderEligibility(provider, draftJobForEligibility, state.jobs).eligible,
      ),
    [state.serviceProviders, draftJobForEligibility, state.jobs],
  )

  const evaluatedSlots = useMemo(
    () =>
      evaluateSlotsForDate({
        isoDate: selectedDateIso,
        service: selectedService,
        task: selectedTask,
        pincode: pinCode,
        areaIndex,
        providers: state.serviceProviders,
        jobs: state.jobs,
        maxAdvanceDays: DEFAULT_BOOKING_HORIZON_DAYS,
      }),
    [selectedDateIso, selectedService, selectedTask, pinCode, areaIndex, state.serviceProviders, state.jobs],
  )

  const availableSlotCount = useMemo(
    () => evaluatedSlots.filter((s) => s.available).length,
    [evaluatedSlots],
  )

  const selectedSlotObj = useMemo(
    () => evaluatedSlots.find((s) => s.id === selectedSlotId) || null,
    [evaluatedSlots, selectedSlotId],
  )

  // Clear previous time slot if date/service/PIN changes make it unavailable
  useEffect(() => {
    if (!selectedSlotId) return
    const match = evaluatedSlots.find((s) => s.id === selectedSlotId)
    if (!match || !match.available) {
      setSelectedSlotId('')
    }
  }, [selectedSlotId, evaluatedSlots])

  const nextAvailableIso = useMemo(() => {
    if (availableSlotCount > 0) return ''
    return findNextAvailableDate({
      startIsoDate: addDaysToIsoDate(selectedDateIso, 1),
      service: selectedService,
      task: selectedTask,
      pincode: pinCode,
      areaIndex,
      providers: state.serviceProviders,
      jobs: state.jobs,
      maxAdvanceDays: DEFAULT_BOOKING_HORIZON_DAYS,
    })
  }, [availableSlotCount, selectedDateIso, selectedService, selectedTask, pinCode, areaIndex, state.serviceProviders, state.jobs])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [close])

  useEffect(() => {
    headingRef.current?.focus()
  }, [step, confirmedRef])

  // Stage 6 fix: resolve confirmation strictly from the actual created record in shared state
  // using the submissionKey instead of predicting state.counters.job + 1.
  useEffect(() => {
    if (!pendingKey || confirmedRef) return
    const actualJob = state.jobs.find((j) => j.submissionKey === pendingKey)
    if (!actualJob) return
    const svc = getServiceById(actualJob.serviceId)
    const assigned = actualJob.assignedProviderId
      ? state.serviceProviders.find((p) => p.id === actualJob.assignedProviderId)
      : null
    setConfirmedRef({
      id: actualJob.id,
      ref: actualJob.ref,
      serviceName: svc?.name || actualJob.serviceId,
      taskName: actualJob.taskLabel,
      date: actualJob.scheduledDate,
      slot: actualJob.scheduledSlot,
      address: actualJob.siteLabel,
      pincode: actualJob.pincode,
      bookingType: actualJob.type,
      assignedName: assigned?.name || '',
    })
  }, [pendingKey, confirmedRef, state.jobs, state.serviceProviders])

  useEffect(() => {
    return () => {
      if (previewUrl && !keepPreviewRef.current) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const promptedRequiredFields = useMemo(() => {
    const fields = Array.isArray(selectedService.formFields) ? selectedService.formFields : []
    return fields.filter((field) => promptedFieldIds.includes(field.id))
  }, [selectedService, promptedFieldIds])

  function handleChangeTask() {
    keepPreviewRef.current = true
    open('category', {
      serviceId,
      taskId: selectedTask.id,
      pin: pinCode,
      location: areaIndex,
      draft: {
        serviceId,
        taskId: selectedTask.id,
        taskIndex: safeTaskIndex,
        areaIndex,
        pinCode,
        description,
        formValues,
        isRepeatClaim,
        previewUrl,
        previewName,
        selectedDateIso,
        selectedSlotId,
        custName,
        custMobile,
        selectedAddressId,
        addressLine,
        saveNewAddress,
        newAddressLabel,
      },
    })
  }

  function handleImageSelect(e) {
    const file = e.target.files?.[0]
    if (!file) return
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setPreviewUrl(URL.createObjectURL(file))
    setPreviewName(file.name)
  }

  function handleChooseAddress(addr) {
    setSelectedAddressId(addr.id)
    setAddressLine(addr.addressLine)
    setPinCode(addr.pincode)
    setStepError('')
  }

  function goNext() {
    setStepError('')
    if (step === 0 || step === 1) {
      const missing = getMissingRequiredFields(selectedService, formValues)
      if (missing.length > 0) {
        setPromptedFieldIds(missing.map((f) => f.id))
        setStepError(`Please complete: ${missing.map((f) => f.label).join(', ')}.`)
        return
      }
    }
    if (step === 1) {
      if (availableSlotCount === 0) {
        setStepError('No slots available for this date. Please choose another date.')
        return
      }
      if (!selectedSlotObj || !selectedSlotObj.available) {
        setStepError('Please select an available time slot to continue.')
        return
      }
    }
    if (step === 2) {
      if (custName.trim().length < 2) {
        setStepError('Enter your name to continue.')
        return
      }
      const mErr = validateIndianMobile(custMobile)
      if (mErr) {
        setStepError(mErr)
        return
      }
      if (!/^\d{6}$/.test(pinCode)) {
        setStepError('Enter a valid 6-digit PIN code.')
        return
      }
      if (!matchedPinEntry?.active) {
        setStepError(
          `PIN ${pinCode} is not active in this demo. Try 201014 (Indirapuram), 201309 (Noida Sector 62) or 201010 (Vaishali).`,
        )
        return
      }
      if (addressLine.trim().length < 6) {
        setStepError('Enter your complete service address.')
        return
      }
    }
    setStep((s) => Math.min(3, s + 1))
  }

  function handleConfirm() {
    if (submitLockRef.current) return

    // Revalidate slot availability immediately prior to confirmation
    const freshSlots = evaluateSlotsForDate({
      isoDate: selectedDateIso,
      service: selectedService,
      task: selectedTask,
      pincode: pinCode,
      areaIndex,
      providers: state.serviceProviders,
      jobs: state.jobs,
      maxAdvanceDays: DEFAULT_BOOKING_HORIZON_DAYS,
    })
    const liveSlot = freshSlots.find((s) => s.id === selectedSlotId)
    if (!liveSlot || !liveSlot.available) {
      setSelectedSlotId('')
      setStepError('The selected time slot is no longer available. Please choose another time slot.')
      setStep(1)
      return
    }

    submitLockRef.current = true

    if (saveNewAddress && selectedAddressId === 'new') {
      actions.addAddress({
        ownerId,
        label: newAddressLabel,
        addressLine: addressLine.trim(),
        pincode: pinCode,
        areaIndex,
        isDefault: savedAddresses.length === 0,
      })
    }

    const scheduledDateLabel = formatBookingDateLabel(selectedDateIso)
    const scheduledSlotLabel = liveSlot.label
    const bookingType =
      isRepeatClaim && (effectivePrior || warrantyMatch.expiredPrior) ? (effectivePrior ? 1 : 2) : 0
    const key = submissionKeyRef.current

    setPendingKey(key)
    actions.createBooking({
      ownerId,
      serviceId,
      taskIndex: safeTaskIndex,
      taskLabel: selectedTask.name,
      areaIndex,
      pincode: pinCode,
      siteLabel: addressLine.trim(),
      customerName: custName.trim(),
      customerPhone: formatIndianMobile(custMobile),
      description:
        description.trim() || `${selectedService.name} — ${selectedTask.name}`,
      serviceDetails: Object.keys(formValues).length > 0 ? formValues : null,
      scheduledDate: scheduledDateLabel,
      scheduledSlot: scheduledSlotLabel,
      amount: selectedTask.price,
      advance: bookingType ? 0 : Math.min(advance, selectedTask.price),
      preferredProviderId: null,
      autoAssign: bookingType === 0 && eligibleProviders.length > 0,
      type: bookingType,
      priorJobId: effectivePrior?.id || null,
      submissionKey: key,
    })
  }

  const selectedPricing = getTaskPricing(selectedTask)
  const bookingAdvance = isRepeatClaim && effectivePrior ? 0 : Math.min(advance, selectedTask.price)
  const balanceDue = Math.max(0, selectedTask.price - bookingAdvance)
  const summaryPriceLine = selectedPricing.isDiagnosis
    ? `Price after diagnosis${selectedPricing.inspectionFeeLabel ? ` · ${selectedPricing.inspectionFeeLabel}` : ''}`
    : `${selectedPricing.displayPrice}${selectedPricing.durationLabel ? ` · ${selectedPricing.durationLabel}` : ''}`
  const quickDateOffsets = [0, 1, 2]
  const selectedDayOffset = diffIsoDays(istToday, selectedDateIso)
  const isCustomCalendarDate = selectedDayOffset > 2 || selectedDayOffset < 0

  function openTrackAfterConfirm() {
    if (session?.role !== 'customer') {
      actions.demoLogin('customer', {
        role: 'customer',
        userId: customerProfile.id,
        name: customerProfile.name,
      })
    }
    close()
    navigate('/customer/track/' + (confirmedRef?.id || ''))
  }

  function openDashboardAfterConfirm() {
    if (session?.role !== 'customer') {
      actions.demoLogin('customer', {
        role: 'customer',
        userId: customerProfile.id,
        name: customerProfile.name,
      })
    }
    close()
    navigate('/customer/bookings')
  }

  return (
    <div className="wizard-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="pro-drawer-backdrop" aria-label="Close booking wizard" onClick={close} />
      <div className="wizard-panel">
        <div className="pro-drawer-handle" aria-hidden="true" />

        <div className="wizard-head">
          <div className="min-w-0">
            <h2 id={titleId} ref={headingRef} tabIndex={-1} className="outline-none text-xl">
              {confirmedRef
                ? 'Booking confirmed'
                : modal?.rebookJob
                  ? 'Rebook service'
                  : 'Book a service'}
            </h2>
            {!confirmedRef && (
              <small>
                Step {step + 1} of 4 · {STEP_LABELS[step]}
              </small>
            )}
          </div>
          <button type="button" className="close" aria-label="Close" onClick={close}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {!confirmedRef && (
          <nav className="wizard-steps" aria-label="Booking progress">
            {STEP_LABELS.map((label, idx) => {
              const active = idx === step
              const done = idx < step
              return (
                <button
                  key={label}
                  type="button"
                  disabled={idx > step}
                  aria-current={active ? 'step' : undefined}
                  className={'wizard-step' + (active ? ' is-active' : '') + (done ? ' is-done' : '')}
                  onClick={() => idx < step && setStep(idx)}
                >
                  <span className="wizard-step-dot">
                    {done ? <Check size={12} aria-hidden="true" /> : idx + 1}
                  </span>
                  <span>{label}</span>
                </button>
              )
            })}
          </nav>
        )}

        <div className="wizard-body">
          {confirmedRef ? (
            <div className="stack">
              <div className="info info-success flex items-start gap-2.5">
                <CheckCircle2 size={20} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong className="block tabular-nums">
                    Booking #{confirmedRef.ref} created
                  </strong>
                  <span className="text-sm">
                    {confirmedRef.serviceName} — {confirmedRef.taskName} on {confirmedRef.date} ·{' '}
                    {confirmedRef.slot}
                  </span>
                </div>
              </div>

              <div className="box saved">
                <div className="flex justify-between gap-3 text-sm min-w-0">
                  <span className="text-muted shrink-0 whitespace-nowrap">Address</span>
                  <strong className="text-right min-w-0 break-words">{confirmedRef.address}</strong>
                </div>
                <div className="flex justify-between gap-3 text-sm min-w-0">
                  <span className="text-muted shrink-0 whitespace-nowrap">PIN code</span>
                  <strong className="tabular-nums shrink-0">{confirmedRef.pincode}</strong>
                </div>
                <div className="flex justify-between gap-3 text-sm min-w-0">
                  <span className="text-muted shrink-0 whitespace-nowrap">Technician</span>
                  <strong className="text-right min-w-0 break-words">
                    {confirmedRef.assignedName || 'Awaiting technician assignment'}
                  </strong>
                </div>
              </div>

              <p className="text-sm text-muted">
                Saved to shared prototype state — no real payment was processed. Switch to the
                assigned provider role anytime to accept, start and complete this visit.
              </p>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button type="button" className="btn flex-1" onClick={openTrackAfterConfirm}>
                  Track Booking
                </button>
                <button type="button" className="outline-btn flex-1" onClick={openDashboardAfterConfirm}>
                  Return to Dashboard
                </button>
              </div>
            </div>
          ) : step === 0 ? (
            <div className="stack">
              <div>
                <label className="text-sm font-bold block mb-2">Service category</label>
                <div className="wizard-cat-grid">
                  {serviceCatalog.map((svc) => (
                    <button
                      key={svc.id}
                      type="button"
                      className={'wizard-cat-btn' + (svc.id === serviceId ? ' is-selected' : '')}
                      aria-pressed={svc.id === serviceId}
                      onClick={() => {
                        const nextSvc = getServiceById(svc.id)
                        setServiceId(svc.id)
                        setTaskIndex(0)
                        setFormValues({})
                        setPromptedFieldIds(getMissingRequiredFields(nextSvc, {}).map((f) => f.id))
                      }}
                    >
                      <ServiceThumbnail
                        serviceId={svc.id}
                        size={28}
                        className="wizard-cat-thumb"
                        fallbackClassName="bk-thumb-fallback"
                      />
                      <span>{svc.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-bold block mb-2">Select task</label>
                <div className="grid gap-2">
                  {selectedService.tasks.map((t, idx) => {
                    const tp = getTaskPricing(t)
                    return (
                    <button
                      key={t.id}
                      type="button"
                      className={'option' + (idx === safeTaskIndex ? ' selected' : '')}
                      aria-pressed={idx === safeTaskIndex}
                      onClick={() => setTaskIndex(idx)}
                    >
                      <span className="flex-1 text-left">
                        <strong>{t.serviceName || t.name}</strong>
                        <small className="tabular-nums">
                          {tp.isDiagnosis
                            ? `${tp.displayPrice}${tp.inspectionFeeLabel ? ` · ${tp.inspectionFeeLabel}` : ''}`
                            : `${tp.displayPrice}${tp.durationLabel ? ` · ${tp.durationLabel}` : ''}`}
                        </small>
                      </span>
                      {idx === safeTaskIndex && <Check size={16} aria-hidden="true" />}
                    </button>
                    )
                  })}
                </div>
              </div>

              {selectedService.formFields?.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {selectedService.formFields.map((field) => (
                    <label key={field.id} className="grid gap-1 text-sm font-bold">
                      {field.label}
                      {field.type === 'select' ? (
                        <select
                          className="ds-select"
                          value={formValues[field.id] || ''}
                          onChange={(e) =>
                            setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                          }
                        >
                          <option value="">Select option</option>
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type === 'number' ? 'number' : 'text'}
                          min={field.type === 'number' ? 1 : undefined}
                          className="ds-select"
                          placeholder={field.placeholder || ''}
                          value={formValues[field.id] || ''}
                          onChange={(e) =>
                            setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                          }
                        />
                      )}
                    </label>
                  ))}
                </div>
              )}

              <label className="grid gap-1.5 text-sm font-bold">
                Problem description
                <textarea
                  rows="2"
                  maxLength={250}
                  value={description}
                  placeholder="Describe the issue in English or Hinglish…"
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>

              {/* Repeat-issue detection (preserved) */}
              {(effectivePrior || warrantyMatch.expiredPrior || liveRepeatCheck.repeat) && (
                <div className={effectivePrior ? 'info info-info text-sm' : 'info info-warning text-sm'}>
                  <div className="flex items-start gap-2">
                    <ShieldCheck size={17} className="shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="flex-1">
                      {effectivePrior ? (
                        <>
                          <strong>Possible repeat issue · #{effectivePrior.ref || effectivePrior.id}</strong>
                          <p className="mt-0.5">
                            {warrantyMatch.daysLeft > 0
                              ? `${warrantyMatch.daysLeft} days left in the sample review window. `
                              : ''}
                            Support confirms eligibility before approving any warranty work.
                          </p>
                          <label className="inline-flex items-center gap-2 mt-2 font-bold">
                            <input
                              type="checkbox"
                              className="size-4 accent-brand"
                              checked={isRepeatClaim}
                              onChange={(e) => setIsRepeatClaim(e.target.checked)}
                            />
                            Report as repeat-issue review (₹0 advance)
                          </label>
                        </>
                      ) : warrantyMatch.expiredPrior ? (
                        <>
                          <strong>Outside the {warrantyDays}-day sample review window</strong>
                          <p className="mt-0.5">
                            Previous visit #{warrantyMatch.expiredPrior.ref} is expired. You can
                            still request a manual support review or book a standard visit.
                          </p>
                          <label className="inline-flex items-center gap-2 mt-2 font-bold">
                            <input
                              type="checkbox"
                              className="size-4 accent-brand"
                              checked={isRepeatClaim}
                              onChange={(e) => setIsRepeatClaim(e.target.checked)}
                            />
                            Request manual review instead
                          </label>
                        </>
                      ) : (
                        <>
                          <strong>Repeat wording detected</strong>
                          <p className="mt-0.5">
                            No matching completed visit was found for this service and PIN. Book a
                            new visit or contact Support for manual lookup.
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <span className="text-sm font-bold block mb-1.5">
                  Optional photo preview <span className="font-normal text-muted">(local only, not uploaded)</span>
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="outline-btn py-2 px-3 min-h-[40px] text-sm cursor-pointer">
                    <Upload size={15} aria-hidden="true" />
                    Choose image
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={handleImageSelect}
                    />
                  </label>
                  {previewUrl && (
                    <div className="flex items-center gap-2 p-1.5 rounded-xl border border-line bg-surface-subtle">
                      <img src={previewUrl} alt="Selected preview" className="size-10 rounded-lg object-cover" />
                      <span className="text-xs max-w-[140px] truncate">{previewName}</span>
                      <button
                        type="button"
                        className="search-clear"
                        aria-label="Remove image"
                        onClick={() => {
                          URL.revokeObjectURL(previewUrl)
                          setPreviewUrl('')
                          setPreviewName('')
                        }}
                      >
                        <X size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : step === 1 ? (
            <div className="stack">
              {/* Compact Selected-Service Summary with Change action */}
              <div className="wizard-summary-card">
                <TaskThumbnail
                  taskId={selectedTask.id}
                  serviceId={selectedService.id}
                  size={52}
                  iconSize={22}
                  loading="eager"
                  className="wizard-summary-media"
                  imgClassName="wizard-summary-img"
                />
                <div className="wizard-summary-copy">
                  <strong className="wizard-summary-task">{selectedTask.name}</strong>
                  <span className="wizard-summary-cat">{selectedService.name}</span>
                  <span className="wizard-summary-price tabular-nums">
                    {summaryPriceLine}
                  </span>
                </div>
                <button
                  type="button"
                  className="wizard-summary-change"
                  onClick={handleChangeTask}
                >
                  Change
                </button>
              </div>

              {promptedRequiredFields.length > 0 && (
                <div className="wizard-required-box">
                  <strong className="text-xs uppercase tracking-wider text-muted block mb-2">
                    Required details for {selectedService.name}
                  </strong>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {promptedRequiredFields.map((field) => (
                      <label key={field.id} className="grid gap-1 text-sm font-bold">
                        <span>
                          {field.label} <span className="text-error-fg">*</span>
                        </span>
                        {field.type === 'select' ? (
                          <select
                            className="ds-select"
                            value={formValues[field.id] || ''}
                            onChange={(e) =>
                              setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                            }
                          >
                            <option value="">Select option</option>
                            {field.options.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.type === 'number' ? 'number' : 'text'}
                            min={field.type === 'number' ? 1 : undefined}
                            className="ds-select"
                            placeholder={field.placeholder || ''}
                            value={formValues[field.id] || ''}
                            onChange={(e) =>
                              setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                            }
                          />
                        )}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="wizard-date-wrap">
                <strong className="text-sm flex items-center gap-1.5 mb-2">
                  <CalendarDays size={16} className="text-brand" aria-hidden="true" />
                  Select date
                </strong>
                <div className="wizard-date-grid">
                  {quickDateOffsets.map((offset) => {
                    const iso = addDaysToIsoDate(istToday, offset)
                    const active = selectedDateIso === iso
                    const label = offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : 'Day after'
                    return (
                      <button
                        key={offset}
                        type="button"
                        aria-pressed={active}
                        className={'wizard-date-btn' + (active ? ' is-selected' : '')}
                        onClick={() => {
                          setSelectedDateIso(iso)
                          setCalendarOpen(false)
                          setStepError('')
                        }}
                      >
                        <span className="text-xs text-muted">{label}</span>
                        <strong className="text-xs sm:text-sm tabular-nums">
                          {formatCompactDateLabel(iso)}
                        </strong>
                      </button>
                    )
                  })}

                  <button
                    type="button"
                    aria-expanded={calendarOpen}
                    aria-pressed={isCustomCalendarDate}
                    className={'wizard-date-btn' + (isCustomCalendarDate || calendarOpen ? ' is-selected' : '')}
                    onClick={() => setCalendarOpen((v) => !v)}
                  >
                    <CalendarDays size={15} className="text-brand" aria-hidden="true" />
                    <strong className="text-xs sm:text-sm tabular-nums">
                      {isCustomCalendarDate ? formatCompactDateLabel(selectedDateIso) : 'Choose date'}
                    </strong>
                  </button>
                </div>

                <DatePickerCalendar
                  open={calendarOpen}
                  selectedIsoDate={selectedDateIso}
                  maxAdvanceDays={DEFAULT_BOOKING_HORIZON_DAYS}
                  isDateDisabled={(iso) =>
                    !isDateBookable({
                      isoDate: iso,
                      service: selectedService,
                      task: selectedTask,
                      pincode: pinCode,
                      areaIndex,
                      providers: state.serviceProviders,
                      jobs: state.jobs,
                      maxAdvanceDays: DEFAULT_BOOKING_HORIZON_DAYS,
                    })
                  }
                  onConfirm={(iso) => {
                    setSelectedDateIso(iso)
                    setCalendarOpen(false)
                    setStepError('')
                  }}
                  onClose={() => setCalendarOpen(false)}
                />
              </div>

              <div>
                <strong className="text-sm block mb-2.5">Select a time slot</strong>

                {availableSlotCount === 0 ? (
                  <div className="info info-warning text-xs flex flex-wrap items-center justify-between gap-2.5" role="status">
                    <span>No slots available for this date. Please choose another date.</span>
                    {nextAvailableIso && (
                      <button
                        type="button"
                        className="outline-btn py-1.5 px-3 min-h-[34px] text-xs"
                        onClick={() => {
                          setSelectedDateIso(nextAvailableIso)
                          setStepError('')
                        }}
                      >
                        Next available date ({formatCompactDateLabel(nextAvailableIso)})
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="wizard-slot-groups">
                    {TIME_SLOT_GROUPS.map((grp) => {
                      const Icon = SLOT_GROUP_ICONS[grp.icon] || Sun
                      const grpSlots = evaluatedSlots.filter((s) => s.group === grp.id)
                      if (grpSlots.length === 0) return null
                      return (
                        <div key={grp.id}>
                          <div className="wizard-slot-group-head">
                            <Icon size={14} className="text-brand" aria-hidden="true" />
                            <span>{grp.label}</span>
                          </div>
                          <div className="wizard-slot-grid">
                            {grpSlots.map((slot) => {
                              const isSelected = slot.id === selectedSlotId && slot.available
                              return (
                                <button
                                  key={slot.id}
                                  type="button"
                                  disabled={!slot.available}
                                  aria-pressed={isSelected}
                                  className={'wizard-slot-btn' + (isSelected ? ' is-selected' : '')}
                                  onClick={() => {
                                    setSelectedSlotId(slot.id)
                                    setStepError('')
                                  }}
                                >
                                  <span className="tabular-nums">{slot.label}</span>
                                  {slot.booked && <span className="wizard-slot-tag">Booked</span>}
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {eligibleProviders.length === 0 && (
                  <div className="info info-info text-xs flex items-start gap-2 mt-3" role="status">
                    <Info size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      No technician is currently available for {selectedService.name}
                      {pinCode ? ` in ${pinCode}` : ''}. Your booking will be submitted as{' '}
                      <strong>Awaiting technician assignment</strong>.
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : step === 2 ? (
            <div className="stack">
              <div className="wizard-summary-card">
                <TaskThumbnail
                  taskId={selectedTask.id}
                  serviceId={selectedService.id}
                  size={52}
                  iconSize={22}
                  loading="eager"
                  className="wizard-summary-media"
                  imgClassName="wizard-summary-img"
                />
                <div className="wizard-summary-copy">
                  <strong className="wizard-summary-task">{selectedTask.name}</strong>
                  <span className="wizard-summary-cat">{selectedService.name}</span>
                  <span className="wizard-summary-price tabular-nums">
                    {summaryPriceLine}
                  </span>
                </div>
                <button
                  type="button"
                  className="wizard-summary-change"
                  onClick={handleChangeTask}
                >
                  Change
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm font-bold">
                  Your name
                  <input
                    type="text"
                    className="ds-select"
                    maxLength={80}
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                  />
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Demo mobile number
                  <div className="mobile-input-wrap">
                    <span className="mobile-prefix">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={custMobile}
                      onChange={(e) => setCustMobile(cleanMobile(e.target.value))}
                    />
                  </div>
                </label>
              </div>

              {savedAddresses.length > 0 && (
                <div>
                  <strong className="text-sm block mb-2">Saved addresses</strong>
                  <div className="grid gap-2">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        className={'option wizard-addr-opt' + (selectedAddressId === addr.id ? ' selected' : '')}
                        onClick={() => handleChooseAddress(addr)}
                      >
                        <MapPin size={16} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="flex-1 text-left min-w-0">
                          <strong className="block break-words">
                            {addr.label} {addr.isDefault ? '· Default' : ''}
                          </strong>
                          <small className="block break-words">
                            {addr.addressLine} ({addr.pincode})
                          </small>
                        </span>
                      </button>
                    ))}
                    <button
                      type="button"
                      className={'option' + (selectedAddressId === 'new' ? ' selected' : '')}
                      onClick={() => {
                        setSelectedAddressId('new')
                        setAddressLine('')
                      }}
                    >
                      <span className="flex-1 text-left">
                        <strong>+ Add a new address</strong>
                      </span>
                    </button>
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
                <label className="grid gap-1 text-sm font-bold">
                  PIN code
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    className="ds-select tabular-nums"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  />
                </label>
                <label className="grid gap-1 text-sm font-bold">
                  Complete address
                  <input
                    type="text"
                    className="ds-select"
                    maxLength={240}
                    placeholder="Flat / House, building, area"
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                  />
                </label>
              </div>

              {selectedAddressId === 'new' && (
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <label className="inline-flex items-center gap-2 font-bold">
                    <input
                      type="checkbox"
                      className="size-4 accent-brand"
                      checked={saveNewAddress}
                      onChange={(e) => setSaveNewAddress(e.target.checked)}
                    />
                    Save to addresses
                  </label>
                  {saveNewAddress && (
                    <select
                      className="ds-select min-h-[38px]"
                      value={newAddressLabel}
                      onChange={(e) => setNewAddressLabel(e.target.value)}
                    >
                      <option value="Home">Home</option>
                      <option value="Work">Work</option>
                      <option value="Other">Other</option>
                    </select>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="stack">
              <div className="wizard-summary-card is-review">
                <TaskThumbnail
                  taskId={selectedTask.id}
                  serviceId={selectedService.id}
                  size={52}
                  iconSize={22}
                  loading="eager"
                  className="wizard-summary-media"
                  imgClassName="wizard-summary-img"
                />
                <div className="wizard-summary-copy">
                  <strong className="wizard-summary-task">{selectedTask.name}</strong>
                  <span className="wizard-summary-cat">{selectedService.name}</span>
                  <span className="wizard-summary-price tabular-nums">
                    {summaryPriceLine}
                  </span>
                </div>
                <button
                  type="button"
                  className="wizard-summary-change"
                  onClick={handleChangeTask}
                >
                  Change
                </button>
              </div>
              {description && <p className="text-sm text-ink-secondary px-1">{description}</p>}

              <div className="box">
                <div className="flex justify-between gap-2">
                  <strong>
                    {formatBookingDateLabel(selectedDateIso)} · {selectedSlotObj?.label || ''}
                  </strong>
                  <button type="button" className="action text-xs" onClick={() => setStep(1)}>
                    Edit
                  </button>
                </div>
                <small>
                  {eligibleProviders.length > 0
                    ? 'An eligible technician will be assigned automatically upon confirmation.'
                    : 'Awaiting technician assignment — support will allocate a technician.'}
                </small>
              </div>

              <div className="box">
                <div className="flex justify-between gap-2 min-w-0">
                  <strong className="min-w-0 break-words">{custName}</strong>
                  <button type="button" className="action text-xs shrink-0" onClick={() => setStep(2)}>
                    Edit
                  </button>
                </div>
                <small className="tabular-nums block">{formatIndianMobile(custMobile)}</small>
                <small className="block break-words">
                  {addressLine} ({pinCode})
                </small>
              </div>

              <div className="box">
                <div className="flex justify-between text-sm">
                  <span>{selectedPricing.isDiagnosis ? 'Inspection fee' : 'Service price'}</span>
                  <strong className="tabular-nums">
                    {selectedPricing.isDiagnosis && selectedPricing.inspectionFee
                      ? `₹${selectedPricing.inspectionFee}`
                      : selectedPricing.displayPrice}
                  </strong>
                </div>
                {selectedPricing.isDiagnosis && (
                  <div className="flex justify-between text-xs text-muted">
                    <span>Repair cost</span>
                    <span>Price after diagnosis</span>
                  </div>
                )}
                <div className="flex justify-between text-sm">
                  <span>Simulated advance</span>
                  <strong className="tabular-nums">₹{bookingAdvance}</strong>
                </div>
                <hr />
                <div className="flex justify-between text-sm font-bold">
                  <span>{selectedPricing.isDiagnosis ? 'Inspection balance after visit' : 'Balance after visit'}</span>
                  <span className="tabular-nums">₹{balanceDue}</span>
                </div>
                <small>
                  Additional spare parts and extra labour require separate approval. No real payment
                  is taken in this prototype.
                </small>
              </div>
            </div>
          )}

          {stepError && (
            <p className="info info-error text-sm mt-3" role="alert">
              {stepError}
            </p>
          )}
        </div>

        {!confirmedRef && (
          <div className="wizard-foot">
            <button
              type="button"
              className="outline-btn"
              onClick={() => (step === 0 ? close() : setStep((s) => s - 1))}
            >
              {step === 0 ? (
                'Cancel'
              ) : (
                <>
                  <ArrowLeft size={16} aria-hidden="true" />
                  Back
                </>
              )}
            </button>
            {step < 3 ? (
              <button type="button" className="btn" onClick={goNext}>
                Continue
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="btn" onClick={handleConfirm}>
                Book Service
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
