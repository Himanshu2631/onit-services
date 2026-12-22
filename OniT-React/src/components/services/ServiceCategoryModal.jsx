import { useEffect, useId, useMemo, useRef } from 'react'
import { ArrowRight, MapPin, Sparkles, X } from 'lucide-react'
import { getEligibleProviders } from '../../utils/servicesPage'
import { groupTasksForModal } from '../../utils/taskMedia'
import TaskThumbnail from '../common/TaskThumbnail'

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function ServiceCategoryModal({
  service,
  selectedTaskId = '',
  pincode = '',
  pinCoverage = [],
  providers = [],
  jobs = [],
  onSelectTask,
  onClose,
}) {
  const titleId = useId()
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const restoreFocusRef = useRef(null)

  const pinMatch = useMemo(() => {
    const clean = String(pincode || '').replace(/\D/g, '').slice(0, 6)
    if (clean.length !== 6) return null
    return pinCoverage.find((entry) => entry.pincode === clean) || null
  }, [pincode, pinCoverage])

  const eligibleCount = useMemo(() => {
    if (!service || !pinMatch?.active) return 0
    return getEligibleProviders({
      providers,
      jobs,
      pincode: pinMatch.pincode,
      pinCoverage,
      serviceId: service.id,
    }).length
  }, [service, pinMatch, providers, jobs, pinCoverage])

  const taskGroups = useMemo(() => groupTasksForModal(service), [service])

  useEffect(() => {
    if (!service) return
    restoreFocusRef.current = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 16)

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key === 'Tab' && panelRef.current) {
        const nodes = [...panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)]
        if (nodes.length === 0) return
        const first = nodes[0]
        const last = nodes[nodes.length - 1]
        if (e.shiftKey) {
          if (document.activeElement === first || !panelRef.current.contains(document.activeElement)) {
            e.preventDefault()
            last.focus()
          }
        } else if (document.activeElement === last || !panelRef.current.contains(document.activeElement)) {
          e.preventDefault()
          first.focus()
        }
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKeyDown)
      restoreFocusRef.current?.focus?.()
    }
  }, [service, onClose])

  if (!service) return null

  function handleAskAssist() {
    const prompt = pinMatch?.active
      ? `Help me choose a task under ${service.name} in ${pinMatch.areaName} (${pinMatch.pincode})`
      : `Help me choose a task under ${service.name}`
    // Close category modal first so interfaces never overlap
    onClose()
    window.setTimeout(() => {
      window.dispatchEvent(new CustomEvent('onit:open-assist', { detail: { prompt } }))
    }, 20)
  }

  return (
    <div className="scm-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="scm-backdrop"
        aria-label={`Close ${service.name} tasks`}
        onClick={onClose}
      />

      <div ref={panelRef} className="scm-panel">
        <div className="scm-handle" aria-hidden="true" />

        {/* Header */}
        <header className="scm-head">
          <div className="min-w-0">
            <h2 id={titleId} className="scm-title">
              {service.name}
            </h2>
            <p className="scm-subtitle">What do you need help with?</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="scm-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        {/* Scrollable Content */}
        <div className="scm-body">
          {/* Dynamic Location & Availability Bar */}
          <div className="scm-loc-bar">
            <span className="scm-loc-left">
              <MapPin size={15} className="text-brand shrink-0" aria-hidden="true" />
              <strong className="truncate">
                {pinMatch ? `${pinMatch.areaName} (${pinMatch.pincode})` : 'Location not set'}
              </strong>
            </span>

            {pinMatch?.active ? (
              <span className={'scm-avail' + (eligibleCount === 0 ? ' is-empty' : '')}>
                <span
                  className={'scm-avail-dot' + (eligibleCount === 0 ? ' is-empty' : '')}
                  aria-hidden="true"
                />
                {eligibleCount > 0
                  ? `${eligibleCount} professional${eligibleCount === 1 ? '' : 's'} available`
                  : 'No professionals currently available'}
              </span>
            ) : (
              <span className="scm-avail is-empty">Enter active PIN for availability</span>
            )}
          </div>

          {/* Scalable Task Grid (3 cols desktop / 2 cols narrow mobile) */}
          {taskGroups.map((group) => (
            <div key={group.label || 'all-tasks'} className="scm-group">
              {group.label && <h3 className="scm-group-heading">{group.label}</h3>}
              <div className="scm-task-grid">
                {group.items.map(({ task, taskIndex }) => {
                  const isCurrent = Boolean(selectedTaskId && task.id === selectedTaskId)
                  return (
                    <button
                      key={task.id}
                      type="button"
                      aria-pressed={selectedTaskId ? isCurrent : undefined}
                      className={'scm-task-tile' + (isCurrent ? ' is-selected' : '')}
                      onClick={() => onSelectTask(service, task, taskIndex)}
                    >
                      <TaskThumbnail
                        taskId={task.id}
                        serviceId={service.id}
                        size={92}
                        iconSize={30}
                        loading="lazy"
                        className="scm-tile-media"
                        imgClassName="scm-tile-img"
                      />
                      <span className="scm-tile-name">{task.name}</span>
                      {Number.isFinite(Number(task.price)) && (
                        <strong className="scm-tile-price tabular-nums">₹{task.price}</strong>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}

          {/* OniT Assist Strip */}
          <div className="scm-assist">
            <span className="scm-assist-icon" aria-hidden="true">
              <Sparkles size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <strong className="block text-sm text-ink">Not sure what you need?</strong>
              <span className="block text-xs text-muted mt-0.5">
                Describe your problem and let OniT Assist help.
              </span>
            </div>
            <button type="button" className="scm-assist-btn" onClick={handleAskAssist}>
              <span>Ask OniT Assist</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
