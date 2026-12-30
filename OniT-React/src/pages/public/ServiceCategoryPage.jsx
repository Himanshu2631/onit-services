import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Info,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react'
import { getServiceById, isSupportedServiceId, warrantyDays } from '../../data/catalog'
import { getEligibleProviders } from '../../utils/servicesPage'
import {
  buildBookingHandoffPayload,
  getTaskScope,
  resolveTaskIndex,
} from '../../utils/serviceDetails'
import {
  formatInrPrice,
  getCategoryStartingPriceLabel,
  getTaskPricing,
  getTaskReviewsSummary,
} from '../../utils/servicePricing'
import { getTaskImageSrc, groupTasksForModal } from '../../utils/taskMedia'
import { useApp } from '../../context/AppContext'
import ServiceThumbnail from '../../components/common/ServiceThumbnail'
import TaskThumbnail from '../../components/common/TaskThumbnail'
import OniTAssistBanner from '../../components/assistant/OniTAssistBanner'
import ServiceReviewDrawer from '../../components/booking/ServiceReviewDrawer'
import ServiceListingCard from '../../components/booking/ServiceListingCard'
import RepairOptionsModal from '../../components/booking/RepairOptionsModal'
import './serviceCategoryPage.css'

export default function ServiceCategoryPage() {
  const { categoryId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { open, state, area } = useApp()

  const isSupported = isSupportedServiceId(categoryId)
  const service = isSupported ? getServiceById(categoryId) : null
  const taskParam = searchParams.get('task') || ''

  const [selectedTaskId, setSelectedTaskId] = useState('')
  const [selectedRepairOption, setSelectedRepairOption] = useState(null)
  const [gasAcType, setGasAcType] = useState('Split AC')
  const [gasCapacity, setGasCapacity] = useState('1.5 Ton')
  const [expandedDetailIds, setExpandedDetailIds] = useState(() => new Set())
  const [expandedGroupIds, setExpandedGroupIds] = useState(() => new Set())
  const [activeGroup, setActiveGroup] = useState('all')
  const [reviewDrawerTask, setReviewDrawerTask] = useState(null)
  const [repairOptionsModalTask, setRepairOptionsModalTask] = useState(null)
  const cardRefs = useRef({})

  const serviceGroups = useMemo(() => {
    if (!service || !Array.isArray(service.serviceGroups) || service.serviceGroups.length === 0) {
      return []
    }
    const taskMap = new Map((service.tasks || []).map((t) => [t.id, t]))
    return service.serviceGroups
      .map((grp) => {
        const groupTasks = (grp.taskIds || [])
          .map((id) => taskMap.get(id))
          .filter(Boolean)
        return { ...grp, tasks: groupTasks }
      })
      .filter((grp) => grp.tasks.length > 0)
  }, [service])

  const usesGroupedCards = serviceGroups.length > 0

  useEffect(() => {
    setExpandedDetailIds(new Set())
    setActiveGroup('all')
    setReviewDrawerTask(null)
    setRepairOptionsModalTask(null)
    setSelectedRepairOption(null)
    if (service && Array.isArray(service.serviceGroups) && service.serviceGroups.length > 0) {
      const matchedGrp = taskParam
        ? service.serviceGroups.find((g) => g.taskIds?.includes(taskParam))
        : null
      setExpandedGroupIds(
        matchedGrp ? new Set([matchedGrp.id]) : new Set([service.serviceGroups[0].id]),
      )
    } else {
      setExpandedGroupIds(new Set())
    }
  }, [service?.id])

  useEffect(() => {
    if (!service) {
      setSelectedTaskId('')
      return
    }
    if (taskParam && service.tasks?.some((t) => t.id === taskParam)) {
      setSelectedTaskId(taskParam)
    } else if (!taskParam) {
      setSelectedTaskId('')
    }
  }, [service, taskParam])

  const scrolledTaskRef = useRef('')
  useEffect(() => {
    if (!service || !taskParam || scrolledTaskRef.current === `${service.id}:${taskParam}`) return
    if (service.tasks?.some((t) => t.id === taskParam)) {
      scrolledTaskRef.current = `${service.id}:${taskParam}`
      window.setTimeout(() => {
        cardRefs.current[taskParam]?.scrollIntoView?.({
          behavior: 'smooth',
          block: 'center',
        })
      }, 80)
    }
  }, [service, taskParam])

  const currentPin = Number.isInteger(area)
    ? state.pincodeCoverage[area]?.pincode || ''
    : ''
  const pinMatch = useMemo(() => {
    if (!currentPin) return null
    return state.pincodeCoverage.find((entry) => entry.pincode === currentPin) || null
  }, [currentPin, state.pincodeCoverage])

  const eligiblePros = useMemo(() => {
    if (!service || !pinMatch?.active) return []
    return getEligibleProviders({
      providers: state.serviceProviders,
      jobs: state.jobs,
      pincode: pinMatch.pincode,
      pinCoverage: state.pincodeCoverage,
      serviceId: service.id,
    })
  }, [service, pinMatch, state.serviceProviders, state.jobs, state.pincodeCoverage])

  const reviewsByTaskId = useMemo(() => {
    const map = new Map()
    if (!service) return map
    for (const task of service.tasks || []) {
      map.set(
        task.id,
        getTaskReviewsSummary(
          task,
          service.id,
          state.reviews,
          state.jobs,
          state.customerProfiles,
        ),
      )
      for (const opt of task.repairOptions || []) {
        map.set(
          opt.id,
          getTaskReviewsSummary(
            opt,
            service.id,
            state.reviews,
            state.jobs,
            state.customerProfiles,
          ),
        )
      }
    }
    return map
  }, [service, state.reviews, state.jobs, state.customerProfiles])

  const taskGroups = useMemo(() => groupTasksForModal(service), [service])
  const hasMultipleGroups = taskGroups.length > 1

  const visibleGroups = useMemo(() => {
    if (!hasMultipleGroups || activeGroup === 'all') return taskGroups
    return taskGroups.filter((g) => g.label === activeGroup)
  }, [hasMultipleGroups, activeGroup, taskGroups])

  const selectedTaskIndex = useMemo(() => {
    if (!service || !selectedTaskId) return -1
    return service.tasks.findIndex((t) => t.id === selectedTaskId)
  }, [service, selectedTaskId])

  const selectedTask =
    service && selectedTaskIndex >= 0 ? service.tasks[selectedTaskIndex] : null
  const activeSummaryTask = selectedRepairOption || selectedTask
  const selectedPricing = activeSummaryTask ? getTaskPricing(activeSummaryTask) : null

  const reviewDrawerSummary = reviewDrawerTask
    ? reviewsByTaskId.get(reviewDrawerTask.id) || {
        isNew: true,
        averageRating: null,
        reviewCount: 0,
        items: [],
        distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 })),
      }
    : null

  function handleSelectTask(task, repairOption = null) {
    if (!task) return
    setSelectedTaskId(task.id)
    setSelectedRepairOption(repairOption)
    setSearchParams({ task: task.id }, { replace: true })
  }

  function handleRemoveSelection() {
    setSelectedTaskId('')
    setSelectedRepairOption(null)
    if (searchParams.get('task')) {
      setSearchParams({}, { replace: true })
    }
  }

  function toggleDetails(taskId) {
    setExpandedDetailIds((prev) => {
      const next = new Set(prev)
      if (next.has(taskId)) next.delete(taskId)
      else next.add(taskId)
      return next
    })
  }

  function toggleServiceGroup(groupId) {
    setExpandedGroupIds((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) next.delete(groupId)
      else next.add(groupId)
      return next
    })
  }

  function handleContinueBooking() {
    if (!service || !selectedTask) return
    const safeIdx = resolveTaskIndex(service, { taskId: selectedTask.id })
    const initialFormValues = selectedTask.requiresUnitConfig
      ? { acType: gasAcType, capacity: gasCapacity }
      : {}
    const initialQuery = selectedRepairOption
      ? `${selectedRepairOption.name} — ${selectedRepairOption.description}`
      : ''
    const payload = buildBookingHandoffPayload({
      service,
      taskIndex: safeIdx,
      pin: currentPin,
      areaIndex: area,
      autoAssign: true,
      query: initialQuery,
      draft: { formValues: initialFormValues },
    })
    open('booking', payload)
  }

  function handleAskAssist() {
    if (!service) return
    const prompt = pinMatch?.active
      ? `Help me choose a service under ${service.name} in ${pinMatch.areaName} (${pinMatch.pincode})`
      : `Help me choose a service under ${service.name}`
    window.dispatchEvent(
      new CustomEvent('onit:open-assist', {
        detail: {
          prompt,
          serviceId: service.id,
          pincode: pinMatch?.active ? pinMatch.pincode : '',
        },
      }),
    )
  }

  function renderUnifiedCard(task, { attachRef = false } = {}) {
    const pricing = getTaskPricing(task)
    const scope = getTaskScope(service, task)
    const isSelected = task.id === selectedTaskId
    const hasOptions = Array.isArray(task.repairOptions) && task.repairOptions.length > 0
    const optionMinPrice = hasOptions
      ? Math.min(
          ...task.repairOptions
            .map((o) => Number(o.inspectionFee ?? o.price))
            .filter((n) => Number.isFinite(n) && n > 0),
        )
      : null
    const priceDisplay = hasOptions && optionMinPrice
      ? `From ${formatInrPrice(optionMinPrice)}`
      : pricing.displayPrice
    const priceSublabel = ''
    const resolvedSrc = getTaskImageSrc(task.id, service.id) || task.image || ''
    const isPhoto = resolvedSrc.endsWith('.jpg') || resolvedSrc.endsWith('.jpeg') || resolvedSrc.endsWith('.png')

    return (
      <div
        key={task.id}
        ref={
          attachRef
            ? (el) => {
                if (el) cardRefs.current[task.id] = el
              }
            : undefined
        }
      >
        <ServiceListingCard
          title={task.serviceName || task.name}
          imageSrc={resolvedSrc}
          imageAlt={task.serviceName || task.name}
          imageFit={isPhoto ? 'cover' : 'contain'}
          promotionalLabel={pricing.promotionalLabel}
          ratingSummary={reviewsByTaskId.get(task.id)}
          priceDisplay={priceDisplay}
          originalPriceFormatted={pricing.originalPriceFormatted}
          priceSublabel={priceSublabel}
          durationLabel={hasOptions ? '' : pricing.durationLabel}
          unitPriceFormatted={pricing.unitPriceFormatted}
          isDiagnosis={pricing.isDiagnosis}
          description={task.description}
          inclusions={scope.hasCatalogueIncluded ? scope.included : []}
          exclusions={scope.excluded}
          optionCount={hasOptions ? task.repairOptions.length : 0}
          isSelected={isSelected}
          detailsOpen={expandedDetailIds.has(task.id)}
          detailsId={`scp-details-${task.id}`}
          onToggleDetails={() => toggleDetails(task.id)}
          onSelect={() => {
            if (hasOptions) setRepairOptionsModalTask(task)
            else handleSelectTask(task, null)
          }}
          onViewReviews={() => setReviewDrawerTask(task)}
        />
      </div>
    )
  }

  if (!service) {
    return (
      <section className="scp-page">
        <div className="scp-not-found">
          <h1>Service category not found</h1>
          <p>
            The requested service category is unavailable. Browse all nine active OniT service
            categories below.
          </p>
          <button
            type="button"
            className="btn mt-4"
            onClick={() => {
              navigate('/services')
              window.scrollTo(0, 0)
            }}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Services</span>
          </button>
        </div>
      </section>
    )
  }

  const totalOptions = usesGroupedCards ? serviceGroups.length : service.tasks?.length || 0

  return (
    <div className={'scp-page' + (selectedTask ? ' has-mobile-bar' : '')}>
      <nav className="scp-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <Link to="/services">Services</Link>
        <ChevronRight size={14} aria-hidden="true" />
        <span aria-current="page">{service.name}</span>
      </nav>

      <header className="scp-hero">
        <div className="scp-hero-main">
          <span className="scp-hero-thumb" aria-hidden="true">
            <ServiceThumbnail
              serviceId={service.id}
              size={68}
              className="scp-hero-thumb-img"
              fallbackClassName="scp-hero-thumb-fallback"
            />
          </span>
          <div className="scp-hero-copy">
            <h1>{service.name}</h1>
            <p>{service.summary || service.shortDescription}</p>
          </div>
        </div>

        <div className="scp-hero-meta">
          <div className="scp-loc-chip">
            <MapPin size={15} className="text-brand shrink-0" aria-hidden="true" />
            <span className="scp-loc-text">
              {pinMatch
                ? `${pinMatch.areaName} (${pinMatch.pincode})`
                : 'Location not selected'}
            </span>
            <button
              type="button"
              className="scp-loc-change"
              onClick={() => open('location')}
            >
              {pinMatch ? 'Change' : 'Select'}
            </button>
          </div>

          {pinMatch?.active && (
            <span className={'scp-avail-pill' + (eligiblePros.length === 0 ? ' is-empty' : '')}>
              <span
                className={'scp-avail-dot' + (eligiblePros.length === 0 ? ' is-empty' : '')}
                aria-hidden="true"
              />
              {eligiblePros.length > 0
                ? `${eligiblePros.length} professional${eligiblePros.length === 1 ? '' : 's'} available`
                : 'No professionals currently available'}
            </span>
          )}
        </div>
      </header>

      <div className="scp-layout">
        <main className="scp-main" aria-label={`${service.name} services`}>
          <div className="scp-list-head">
            <h2>Select a service</h2>
            <span className="scp-count tabular-nums">
              {totalOptions} {usesGroupedCards ? 'categories' : `option${totalOptions === 1 ? '' : 's'}`}
            </span>
          </div>

          {usesGroupedCards ? (
            <div className="scp-cards-list">
              {serviceGroups.map((grp) => {
                const isGroupOpen = expandedGroupIds.has(grp.id)
                const hasSelectedInGroup = grp.tasks.some((t) => t.id === selectedTaskId)
                const startingPriceLabel = getCategoryStartingPriceLabel({ tasks: grp.tasks })
                const panelId = `scp-group-panel-${grp.id}`

                return (
                  <article
                    key={grp.id}
                    ref={(el) => {
                      grp.tasks.forEach((t) => {
                        if (el) cardRefs.current[t.id] = el
                      })
                    }}
                    className={'scp-item-card scp-group-card' + (hasSelectedInGroup ? ' is-selected' : '')}
                  >
                    <button
                      type="button"
                      className="scp-group-trigger"
                      aria-expanded={isGroupOpen}
                      aria-controls={panelId}
                      onClick={() => toggleServiceGroup(grp.id)}
                    >
                      <div className="scp-item-top">
                        <div className="scp-item-content">
                          <h3 className="scp-item-name">{grp.name}</h3>
                          <div className="scp-item-price-row">
                            <strong className="scp-item-price tabular-nums">{startingPriceLabel}</strong>
                          </div>
                          <p className="scp-item-desc">{grp.description}</p>
                        </div>

                        <div className="scp-item-media-col">
                          <TaskThumbnail
                            taskId={grp.imageTaskId}
                            serviceId={service.id}
                            size={96}
                            iconSize={30}
                            loading="lazy"
                            className="scp-item-media"
                            imgClassName="scp-item-img"
                          />
                        </div>
                      </div>

                      <div className="scp-group-foot">
                        <span className="scp-details-toggle">
                          <span>{isGroupOpen ? 'Hide services' : 'View services'}</span>
                          <ChevronDown
                            size={15}
                            className={'scp-details-chevron' + (isGroupOpen ? ' is-open' : '')}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="scp-group-count tabular-nums">
                          {grp.tasks.length} service{grp.tasks.length === 1 ? '' : 's'}
                        </span>
                      </div>
                    </button>

                    <div
                      id={panelId}
                      className={'scp-sub-collapse' + (isGroupOpen ? ' is-open' : '')}
                      aria-hidden={!isGroupOpen}
                    >
                      <div className="scp-sub-inner">
                        <div className="scp-sub-cards" aria-label={`${grp.name} services`}>
                          {grp.tasks.map((task) => renderUnifiedCard(task))}
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <>
              {hasMultipleGroups && (
                <div className="scp-group-pills" role="tablist" aria-label="Service groups">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeGroup === 'all'}
                    className={'scp-group-pill' + (activeGroup === 'all' ? ' is-active' : '')}
                    onClick={() => setActiveGroup('all')}
                  >
                    All
                  </button>
                  {taskGroups.map((group) => (
                    <button
                      key={group.label}
                      type="button"
                      role="tab"
                      aria-selected={activeGroup === group.label}
                      className={'scp-group-pill' + (activeGroup === group.label ? ' is-active' : '')}
                      onClick={() => setActiveGroup(group.label)}
                    >
                      {group.label}
                    </button>
                  ))}
                </div>
              )}

              {visibleGroups.map((group) => (
                <section
                  key={group.label || 'default-group'}
                  className="scp-group-section"
                  aria-label={group.label || `${service.name} options`}
                >
                  {group.label && <h3 className="scp-group-title">{group.label}</h3>}
                  <div className="scp-sub-cards">
                    {group.items.map(({ task }) => renderUnifiedCard(task, { attachRef: true }))}
                  </div>
                </section>
              ))}
            </>
          )}

          <p className="scp-disclosure" role="note">
            <Info size={13} className="text-brand shrink-0" aria-hidden="true" />
            <span>
              Prices, ratings, availability and service visits shown are sample prototype data.
            </span>
          </p>

          <OniTAssistBanner variant="compact" onAsk={handleAskAssist} />
        </main>

        {/* Right Sticky Booking Summary (Desktop) */}
        <aside className="scp-sidebar" aria-label="Booking summary">
          <div className="scp-summary-card">
            <header className="scp-summary-head">
              <h2>Booking summary</h2>
              <span>{service.name}</span>
            </header>

            {selectedTask ? (
              <div className="scp-summary-body">
                <div className="scp-summary-item">
                  <TaskThumbnail
                    taskId={selectedRepairOption?.id || selectedTask.id}
                    serviceId={service.id}
                    size={54}
                    iconSize={20}
                    className="scp-summary-thumb"
                    imgClassName="scp-summary-thumb-img"
                  />
                  <div className="min-w-0 flex-1">
                    <strong className="scp-summary-task">
                      {selectedRepairOption
                        ? selectedRepairOption.name
                        : selectedTask.serviceName || selectedTask.name}
                    </strong>
                    <span className="scp-summary-type">
                      {selectedRepairOption
                        ? selectedTask.name
                        : selectedPricing.durationLabel || selectedPricing.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="scp-remove-btn"
                    aria-label={`Remove ${selectedTask.name}`}
                    onClick={handleRemoveSelection}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>

                {selectedTask.requiresUnitConfig && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="grid gap-1 text-xs font-semibold text-ink-secondary">
                      AC type
                      <select
                        className="ds-select"
                        value={gasAcType}
                        onChange={(e) => setGasAcType(e.target.value)}
                      >
                        <option value="Split AC">Split AC</option>
                        <option value="Window AC">Window AC</option>
                      </select>
                    </label>
                    <label className="grid gap-1 text-xs font-semibold text-ink-secondary">
                      Capacity
                      <select
                        className="ds-select"
                        value={gasCapacity}
                        onChange={(e) => setGasCapacity(e.target.value)}
                      >
                        <option value="1 Ton">1 Ton</option>
                        <option value="1.5 Ton">1.5 Ton</option>
                        <option value="2 Ton">2 Ton</option>
                      </select>
                    </label>
                  </div>
                )}

                <dl className="scp-summary-rows">
                  <div>
                    <dt>Total price</dt>
                    <dd className="tabular-nums">
                      {formatInrPrice(selectedPricing.numericPrice) || selectedPricing.displayPrice}
                    </dd>
                  </div>
                  {selectedPricing.durationLabel && (
                    <div>
                      <dt>Duration</dt>
                      <dd className="tabular-nums">{selectedPricing.durationLabel}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Location</dt>
                    <dd>
                      {pinMatch
                        ? `${pinMatch.areaName} (${pinMatch.pincode})`
                        : 'Set in booking'}
                    </dd>
                  </div>
                  {pinMatch?.active && (
                    <div>
                      <dt>Professionals</dt>
                      <dd className="tabular-nums">{eligiblePros.length} eligible</dd>
                    </div>
                  )}
                </dl>

                <button
                  type="button"
                  className="btn scp-continue-btn"
                  onClick={handleContinueBooking}
                >
                  <span>Continue booking</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>

                <p className="scp-single-note">
                  Single-service booking. Selecting another option replaces your current choice.
                </p>
              </div>
            ) : (
              <div className="scp-summary-empty">
                <p>Choose a service from the list to view exact pricing and continue.</p>
                <button type="button" className="btn scp-continue-btn" disabled>
                  <span>Continue booking</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="scp-trust-card">
            <div className="scp-trust-row">
              <ShieldCheck size={16} className="text-brand shrink-0" aria-hidden="true" />
              <span>{warrantyDays}-day sample follow-up review window after completed visits.</span>
            </div>
            <div className="scp-trust-row">
              <Info size={16} className="text-brand shrink-0" aria-hidden="true" />
              <span>Service details, slot, technician check and final review come next.</span>
            </div>
          </div>
        </aside>
      </div>

      {selectedTask && (
        <div className="scp-mobile-bar" role="region" aria-label="Selected service summary">
          <div className="scp-mobile-bar-info">
            <span className="scp-mobile-bar-count">
              {selectedRepairOption ? selectedRepairOption.name : '1 service selected'}
            </span>
            <strong className="scp-mobile-bar-price tabular-nums">
              {selectedPricing.isPriceAfterInspection
                ? 'Price after diagnosis'
                : formatInrPrice(selectedPricing.numericPrice) || selectedPricing.displayPrice}
            </strong>
          </div>
          <button
            type="button"
            className="btn scp-mobile-bar-btn"
            onClick={handleContinueBooking}
          >
            <span>Continue</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* AC Repair variant options modal */}
      <RepairOptionsModal
        open={Boolean(repairOptionsModalTask)}
        title={`${repairOptionsModalTask?.serviceName || 'AC Repair'} options`}
        options={repairOptionsModalTask?.repairOptions || []}
        selectedTaskId={selectedRepairOption?.id || ''}
        reviewsByTaskId={reviewsByTaskId}
        onSelect={(opt) => handleSelectTask(repairOptionsModalTask, opt)}
        onViewReviews={(opt) => setReviewDrawerTask(opt)}
        onClose={() => setRepairOptionsModalTask(null)}
      />

      {/* Service-specific clickable review drawer */}
      <ServiceReviewDrawer
        open={Boolean(reviewDrawerTask && reviewDrawerSummary)}
        taskName={reviewDrawerTask?.serviceName || reviewDrawerTask?.name || ''}
        categoryName={service.name}
        summary={reviewDrawerSummary}
        onClose={() => setReviewDrawerTask(null)}
      />
    </div>
  )
}
