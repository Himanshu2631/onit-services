import { useEffect, useId, useRef, useState } from 'react'
import {
  AirVent,
  AlertCircle,
  ArrowRight,
  Ban,
  Cctv,
  Check,
  CheckCircle2,
  ChevronDown,
  Droplets,
  Hammer,
  Info,
  LockKeyhole,
  MapPin,
  Microwave,
  Star,
  Truck,
  Users,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import { getServiceById } from '../../data/catalog'
import { getFeeTypeLabel, getTaskScope, resolveTaskIndex } from '../../utils/serviceDetails'

const SERVICE_ICON_MAP = {
  electrician: Zap,
  plumber: Wrench,
  carpenter: Hammer,
  'ro-services': Droplets,
  'kitchen-appliances': Microwave,
  'ac-services': AirVent,
  cctv: Cctv,
  'digital-lock': LockKeyhole,
  'pick-and-drop': Truck,
}

export function ServiceCategoryIcon({ serviceId, size = 22 }) {
  const Icon = SERVICE_ICON_MAP[serviceId] || Wrench
  return <Icon size={size} strokeWidth={1.9} aria-hidden="true" />
}

export default function ServiceSelectionDrawer({
  service,
  selectedTaskIndex = 0,
  onSelectTask,
  pincode,
  pinMatch,
  eligibleProsCount = 0,
  preferredProvider = null,
  preferredProviderCheck = null,
  assignMode = 'auto',
  onAssignModeChange,
  onBrowseProfessionals,
  onContinue,
  onClose,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const prevFocusRef = useRef(null)
  const [taskPickerOpen, setTaskPickerOpen] = useState(false)

  // Reset inline task switcher whenever the drawer opens for a new service or closes
  useEffect(() => {
    setTaskPickerOpen(false)
  }, [service?.id])

  useEffect(() => {
    if (!service) return
    prevFocusRef.current = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (taskPickerOpen) {
          setTaskPickerOpen(false)
        } else {
          onClose()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
      prevFocusRef.current?.focus?.()
    }
  }, [service, onClose, taskPickerOpen])

  if (!service) return null

  const safeIdx = resolveTaskIndex(service, { taskIndex: selectedTaskIndex })
  const activeTask = service.tasks[safeIdx]
  const scope = getTaskScope(service, activeTask)
  const feeLabel = getFeeTypeLabel(activeTask?.feeType)
  const hasPrice = Number.isFinite(Number(activeTask?.price))
  const locationLabel = pinMatch
    ? `${pinMatch.areaName} (${pinMatch.pincode})`
    : pincode
      ? `PIN ${pincode}`
      : 'Selected area'

  const proIsIneligible =
    assignMode === 'preferred' && preferredProvider && preferredProviderCheck && !preferredProviderCheck.valid

  function handlePickTask(idx) {
    onSelectTask(idx)
    setTaskPickerOpen(false)
  }

  return (
    <div className="sv-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="sv-drawer-backdrop"
        aria-label="Close service details"
        onClick={onClose}
      />
      <aside className="sv-drawer-panel">
        <div className="sv-drawer-handle" aria-hidden="true" />

        {/* Focused Selected Task Header */}
        <header className="sv-drawer-head">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <span className="sv-icon-box is-lg">
              <ServiceCategoryIcon serviceId={service.id} size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <span className="sv-drawer-cat">{service.name}</span>
              <h2 id={titleId} className="sv-drawer-title">
                {activeTask?.name || service.name}
              </h2>
              {service.tasks.length > 1 && (
                <button
                  type="button"
                  className="sv-change-task-btn"
                  aria-expanded={taskPickerOpen}
                  onClick={() => setTaskPickerOpen((prev) => !prev)}
                >
                  <span>{taskPickerOpen ? 'Hide tasks' : 'Change task'}</span>
                  <ChevronDown
                    size={14}
                    className={'sv-chevron' + (taskPickerOpen ? ' is-open' : '')}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="close shrink-0"
            aria-label="Close service details"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="sv-drawer-body">
          {/* On-Demand Task Switcher (hidden by default to avoid repetition) */}
          {taskPickerOpen && (
            <div className="sv-task-switcher" role="radiogroup" aria-label={`Switch ${service.name} task`}>
              {service.tasks.map((task, idx) => {
                const selected = idx === safeIdx
                return (
                  <button
                    key={task.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={'sv-task-row' + (selected ? ' is-selected' : '')}
                    onClick={() => handlePickTask(idx)}
                  >
                    <span
                      className={'sv-task-check' + (selected ? ' is-selected' : '')}
                      aria-hidden="true"
                    >
                      {selected && <Check size={12} strokeWidth={2.5} />}
                    </span>
                    <span className="min-w-0 flex-1 text-left">
                      <strong className="block text-sm font-bold text-ink">{task.name}</strong>
                    </span>
                    <strong className="text-sm font-bold text-brand tabular-nums shrink-0">
                      ₹{task.price}
                    </strong>
                  </button>
                )
              })}
            </div>
          )}

          {/* Location & Eligibility Strip */}
          <div className="sv-drawer-loc">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <MapPin size={14} className="text-brand shrink-0" aria-hidden="true" />
              <span className="truncate font-semibold text-ink">{locationLabel}</span>
            </span>
            {pinMatch?.active ? (
              <span className="sv-drawer-avail tabular-nums">
                <span className="sv-avail-dot" aria-hidden="true" />
                {eligibleProsCount} eligible
              </span>
            ) : (
              <span className="text-xs font-semibold text-muted">Area pending</span>
            )}
          </div>

          {/* Selected Task Overview */}
          <section className="sv-drawer-section" aria-label="Selected service details">
            <p className="sv-drawer-desc">{scope.description}</p>
            <div className="sv-fee-pill">
              <span>{feeLabel}</span>
              {hasPrice && <strong className="tabular-nums">₹{activeTask.price}</strong>}
            </div>
          </section>

          {/* Service Scope Accordions */}
          <section className="sv-accordions" aria-label="Service scope">
            <details className="sv-accordion" open>
              <summary className="sv-accordion-sum">
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-brand shrink-0" aria-hidden="true" />
                  <span>What&apos;s included</span>
                </span>
                <ChevronDown size={16} className="sv-accordion-chev" aria-hidden="true" />
              </summary>
              <ul className="sv-accordion-list">
                {scope.included.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>

            <details className="sv-accordion">
              <summary className="sv-accordion-sum">
                <span className="inline-flex items-center gap-2">
                  <Ban size={16} className="text-muted shrink-0" aria-hidden="true" />
                  <span>What&apos;s excluded</span>
                </span>
                <ChevronDown size={16} className="sv-accordion-chev" aria-hidden="true" />
              </summary>
              <ul className="sv-accordion-list">
                {scope.excluded.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
          </section>

          {/* Preferred Professional Selection */}
          <section className="sv-drawer-section" aria-labelledby="sv-pro-choice-title">
            <h3 id="sv-pro-choice-title" className="sv-drawer-sec-title">
              Professional preference
            </h3>

            <div className="sv-pro-options" role="radiogroup" aria-label="Professional assignment option">
              <button
                type="button"
                role="radio"
                aria-checked={assignMode === 'auto'}
                className={'sv-pro-opt' + (assignMode === 'auto' ? ' is-selected' : '')}
                onClick={() => onAssignModeChange('auto')}
              >
                <span
                  className={'sv-task-check' + (assignMode === 'auto' ? ' is-selected' : '')}
                  aria-hidden="true"
                >
                  {assignMode === 'auto' && <Check size={12} strokeWidth={2.5} />}
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <strong className="block text-sm text-ink">Auto-assign an available professional</strong>
                  <small className="block text-xs text-muted mt-0.5">
                    Matches the best eligible technician for your area and slot.
                  </small>
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={assignMode === 'preferred'}
                className={'sv-pro-opt' + (assignMode === 'preferred' ? ' is-selected' : '')}
                onClick={() => {
                  onAssignModeChange('preferred')
                  if (!preferredProvider && pinMatch?.active) {
                    onBrowseProfessionals()
                  }
                }}
              >
                <span
                  className={'sv-task-check' + (assignMode === 'preferred' ? ' is-selected' : '')}
                  aria-hidden="true"
                >
                  {assignMode === 'preferred' && <Check size={12} strokeWidth={2.5} />}
                </span>
                <span className="min-w-0 flex-1 text-left">
                  <strong className="block text-sm text-ink">Choose a preferred professional</strong>
                  <small className="block text-xs text-muted mt-0.5">
                    Request a specific eligible technician (contact details stay private).
                  </small>
                </span>
              </button>
            </div>

            {assignMode === 'preferred' && (
              <div className="sv-selected-pro-box">
                {preferredProvider ? (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <strong className="block text-sm text-ink truncate">
                          {preferredProvider.name}
                        </strong>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-muted">
                          {preferredProvider.sampleRating && (
                            <span className="inline-flex items-center gap-1 font-semibold text-ink tabular-nums">
                              <Star size={12} fill="#f5b233" stroke="#d99316" aria-hidden="true" />
                              {preferredProvider.sampleRating} (sample)
                            </span>
                          )}
                          <span className={proIsIneligible ? 'text-error-fg font-semibold' : 'text-brand font-semibold'}>
                            {proIsIneligible ? 'Unavailable for selection' : 'Available'}
                          </span>
                        </div>
                        {Array.isArray(preferredProvider.skills) && preferredProvider.skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {preferredProvider.skills.slice(0, 3).map((skillId) => (
                              <span key={skillId} className="pro-skill-pill">
                                {getServiceById(skillId)?.name || skillId}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      {pinMatch?.active && (
                        <button
                          type="button"
                          className="outline-btn sv-pro-btn shrink-0"
                          onClick={onBrowseProfessionals}
                        >
                          Change
                        </button>
                      )}
                    </div>
                    {proIsIneligible && (
                      <p className="sv-pro-warn" role="alert">
                        <AlertCircle size={14} className="shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          {preferredProviderCheck.reason} Choose another professional or switch to
                          auto-assign.
                        </span>
                      </p>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-muted">
                      {pinMatch?.active
                        ? 'No preferred professional chosen yet.'
                        : 'Enter an active PIN to pick a professional.'}
                    </span>
                    {pinMatch?.active && (
                      <button
                        type="button"
                        className="outline-btn sv-pro-btn shrink-0"
                        onClick={onBrowseProfessionals}
                      >
                        <Users size={14} aria-hidden="true" />
                        Browse
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Transparent Estimate Summary */}
          <section className="sv-estimate-box" aria-label="Service estimate">
            <div className="sv-estimate-row">
              <span>{feeLabel}</span>
              <strong className="tabular-nums">{hasPrice ? `₹${activeTask.price}` : '—'}</strong>
            </div>
            <p className="sv-drawer-note" role="note">
              <Info size={13} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Sample estimate only. Any additional charges or spare parts are confirmed with you
                before work starts.
              </span>
            </p>
          </section>
        </div>

        {/* Sticky Footer with Safe-Area Clearance */}
        <footer className="sv-drawer-foot">
          <div className="min-w-0">
            <small className="block text-[11px] font-semibold uppercase tracking-wide text-muted">
              Estimated amount
            </small>
            <strong className="block text-lg font-bold text-ink tabular-nums">
              {hasPrice ? `₹${activeTask.price}` : '—'}
            </strong>
          </div>
          <button type="button" className="btn sv-continue-btn" onClick={onContinue}>
            <span>Continue to booking</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </footer>
      </aside>
    </div>
  )
}
