import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Factory,
  House,
  Minus,
  Plus,
  Wrench,
} from 'lucide-react'
import {
  CORPORATE_FILTERS,
  CORPORATE_SUMMARY,
  cases,
  cycle,
  getCorporatePreviewView,
  images,
  progress,
  roles,
  services,
  stages,
} from './content.mjs'
import './about.css'

const ROLE_ICONS = [House, Building2, Factory, Wrench]
const photoSrc = (index) => `${import.meta.env.BASE_URL}onit-about/${images[index]}.webp`

function useIsNarrow() {
  const [narrow, setNarrow] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(max-width: 900px)').matches
      : false,
  )
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(max-width: 900px)')
    const onChange = (e) => setNarrow(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])
  return narrow
}

function RolePreviewPanel({ roleIndex }) {
  // Strictly isolated local React state — never touches AppContext, bookings, invoices, or localStorage
  const [step, setStep] = useState(3)
  const [corpFilter, setCorpFilter] = useState('all')
  const [ticketIdx, setTicketIdx] = useState(0)
  const [online, setOnline] = useState(true)
  const [accepted, setAccepted] = useState(false)

  const role = roles[roleIndex]
  const corpView = getCorporatePreviewView(corpFilter)
  const activeCase = cases[ticketIdx]

  return (
    <div className="ota-panel">
      <div className="ota-flex ota-top">
        <b>{role.panelTitle}</b>
        <span className="ota-sample">Sample data</span>
      </div>

      {roleIndex === 0 && (
        <div>
          <div className="ota-flex">
            <b>Electrician · #CU-206</b>
            <span className="ota-sample">{stages[step]}</span>
          </div>
          <small>Switch or socket repair · Indirapuram</small>
          <div className="ota-meter" aria-hidden="true">
            {stages.map((s, i) => (
              <i key={s} className={i <= step ? 'ota-done' : ''} />
            ))}
          </div>
          <div className="ota-meter-labels" aria-hidden="true">
            {stages.map((s, i) => (
              <span key={s} className={i === step ? 'is-current' : ''}>
                {s}
              </span>
            ))}
          </div>
          <div className="ota-hint" role="status">
            {progress[step]}
          </div>
          <div className="ota-flex ota-actions">
            <small className="tabular-nums">
              Step {step + 1} of {stages.length}
            </small>
            <button
              type="button"
              className="ota-solid"
              onClick={() => setStep((prev) => cycle(prev + 1, stages.length))}
            >
              <span>{step === stages.length - 1 ? 'Replay visit' : 'Show next update'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {roleIndex === 1 && (
        <div>
          <small>Service requests across 3 sites</small>
          <div className="ota-choices" role="group" aria-label="Filter sample requests">
            {CORPORATE_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={corpFilter === f.id}
                onClick={() => setCorpFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <h4 className="tabular-nums">{corpView.title}</h4>
            <div className="ota-hint">{corpView.detail}</div>
          </div>
          <div className="ota-invoice-row">
            <span>{corpView.meta}</span>
            <span className="tabular-nums">
              <strong>₹{CORPORATE_SUMMARY.outstanding}</strong> outstanding ·{' '}
              <span className="is-overdue">₹{CORPORATE_SUMMARY.overdue} overdue</span>
            </span>
          </div>
        </div>
      )}

      {roleIndex === 2 && (
        <div>
          <small>Choose a service ticket to inspect coverage</small>
          <div className="ota-choices" role="group" aria-label="Choose sample warranty ticket">
            {cases.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={ticketIdx === idx}
                onClick={() => setTicketIdx(idx)}
              >
                {item.id}
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <div className="ota-flex">
              <h4>{activeCase.status}</h4>
              <span className={`ota-status-pill is-${activeCase.tone}`}>{activeCase.model}</span>
            </div>
            <div className="ota-hint">{activeCase.reason}</div>
          </div>
          <small>Final coverage depends on inspection.</small>
        </div>
      )}

      {roleIndex === 3 && (
        <div>
          <div className="ota-flex">
            <b>Availability</b>
            <button
              type="button"
              role="switch"
              aria-label="Available for jobs"
              aria-checked={online}
              className={'ota-solid' + (!online ? ' is-offline' : '')}
              onClick={() => setOnline((prev) => !prev)}
            >
              {online ? '● Online' : '○ Offline'}
            </button>
          </div>
          <div className="ota-hint" role="status">
            {accepted
              ? 'Pickup accepted · Your assignment stays visible even when you go offline.'
              : online
                ? 'New request · Appliance pickup · Indirapuram · Two-person handling'
                : 'New job offers are paused while you’re offline.'}
          </div>
          <div className="ota-flex ota-actions">
            <small>Demo assignment</small>
            {(online || accepted) && (
              <button
                type="button"
                className="ota-link"
                onClick={() => setAccepted((prev) => !prev)}
              >
                {accepted ? 'Reset example' : 'Accept job →'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function OniTAbout({ middleSlot = null }) {
  const id = useId()
  const isNarrow = useIsNarrow()
  const [serviceIdx, setServiceIdx] = useState(0)
  const [roleIdx, setRoleIdx] = useState(0)
  const rolesSectionRef = useRef(null)
  const tabRefs = useRef([])
  const activeRole = roles[roleIdx]

  function selectRole(nextIndex, shouldScroll = false) {
    const wrapped = cycle(nextIndex, roles.length)
    setRoleIdx(wrapped)
    tabRefs.current[wrapped]?.focus({ preventScroll: shouldScroll })
    if (shouldScroll) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      rolesSectionRef.current?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        block: 'start',
      })
    }
  }

  function handleTabKeyDown(e) {
    const map = {
      ArrowLeft: roleIdx - 1,
      ArrowRight: roleIdx + 1,
      Home: 0,
      End: roles.length - 1,
    }
    if (e.key in map) {
      e.preventDefault()
      selectRole(map[e.key])
    }
  }

  return (
    <div className="oni-experience">
      {/* Interactive What We Do Section */}
      <section className="ota-section-white" aria-labelledby={`${id}-wwd`}>
        <div className="ota-wrap ota-split">
          <div>
            <div className="ota-caps">WHAT WE DO</div>
            <h1 id={`${id}-wwd`}>
              From quick fixes to <span className="ota-t">ongoing care.</span>
            </h1>

            {services.map(([label, body, caption, cta, targetRole], i) => {
              const isOpen = serviceIdx === i
              return (
                <div className={'ota-entry' + (isOpen ? ' ota-open' : '')} key={caption}>
                  <button
                    type="button"
                    className="ota-control"
                    aria-expanded={isOpen}
                    aria-controls={`${id}-detail-${i}`}
                    onClick={() => setServiceIdx(i)}
                  >
                    <small>0{i + 1}</small>
                    <span>{label}</span>
                    {isOpen ? (
                      <Minus size={19} aria-hidden="true" />
                    ) : (
                      <Plus size={19} aria-hidden="true" />
                    )}
                  </button>

                  <div
                    className="ota-detail"
                    id={`${id}-detail-${i}`}
                    aria-hidden={!isOpen}
                    inert={!isOpen ? '' : undefined}
                  >
                    <div>
                      {isNarrow && isOpen && (
                        <img
                          src={photoSrc(i)}
                          alt={caption}
                          width="768"
                          height="512"
                          className="ota-mobile-img"
                          loading="lazy"
                        />
                      )}
                      <p>{body}</p>
                      <button
                        type="button"
                        className="ota-action"
                        onClick={() => selectRole(targetRole, true)}
                      >
                        <span>{cta}</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {!isNarrow && (
            <div className="ota-photo" aria-label="Service showcase photography">
              {images.map((name, i) => (
                <img
                  key={name}
                  src={photoSrc(i)}
                  alt={services[i][2]}
                  width="768"
                  height="512"
                  loading={i === 0 ? 'eager' : 'lazy'}
                  className={serviceIdx === i ? 'ota-on' : ''}
                />
              ))}
              <div className="ota-overlay">
                <div aria-live="polite">
                  <small>0{serviceIdx + 1} / 04</small>
                  <strong>{services[serviceIdx][2]}</strong>
                </div>
                <div className="ota-overlay-btns">
                  <button
                    type="button"
                    aria-label="Previous service"
                    onClick={() => setServiceIdx((prev) => cycle(prev - 1, services.length))}
                  >
                    <ArrowLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next service"
                    onClick={() => setServiceIdx((prev) => cycle(prev + 1, services.length))}
                  >
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {middleSlot}

      {/* Interactive Who We Serve Section */}
      <section
        ref={rolesSectionRef}
        className="ota-people"
        aria-labelledby={`${id}-wws`}
      >
        <div className="ota-wrap">
          <div className="ota-caps">WHO WE SERVE</div>
          <h2 id={`${id}-wws`}>
            One platform. <span className="ota-t">Four perspectives.</span>
          </h2>

          <div
            className="ota-tabs"
            role="tablist"
            aria-label="Choose a role"
            onKeyDown={handleTabKeyDown}
          >
            {roles.map((r, i) => {
              const Icon = ROLE_ICONS[i]
              const selected = roleIdx === i
              return (
                <button
                  key={r.key}
                  ref={(el) => {
                    tabRefs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`${id}-tab-${i}`}
                  aria-selected={selected}
                  aria-controls={`${id}-tabpanel`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setRoleIdx(i)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{r.tabLabel}</span>
                </button>
              )
            })}
          </div>

          <div
            id={`${id}-tabpanel`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${roleIdx}`}
            className="ota-demo"
          >
            <div className="ota-anim" key={activeRole.key}>
              <h3>{activeRole.heading}</h3>
              <p className="ota-role-desc">{activeRole.description}</p>
              {activeRole.features.map((feat) => (
                <div key={feat} className="ota-item">
                  <Check size={18} strokeWidth={2.4} aria-hidden="true" />
                  <span>{feat}</span>
                </div>
              ))}
              <Link to={activeRole.dashboardTo} className="ota-explore-link">
                <span>Explore full dashboard</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>

            <RolePreviewPanel roleIndex={roleIdx} />
          </div>
        </div>
      </section>
    </div>
  )
}
