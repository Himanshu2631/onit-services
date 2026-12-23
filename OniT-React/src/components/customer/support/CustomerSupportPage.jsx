import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Headset,
  Plus,
  RefreshCcw,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react'
import { warrantyDays } from '../../../data/catalog'
import { usePlatform } from '../../../context/AppContext'
import {
  computeCustomerComplaintCounts,
  CUSTOMER_ASSIST_CARDS,
  CUSTOMER_COMPLAINT_CATEGORIES,
  CUSTOMER_SUPPORT_FAQS,
  enrichCustomerComplaints,
  filterCustomerComplaints,
  getFirstName,
  getRepeatServiceEligibility,
} from '../../../utils/customerSupport'
import CustomerComplaintDrawer from './CustomerComplaintDrawer'
import CustomerComplaintDetailDrawer from './CustomerComplaintDetailDrawer'
import CustomerRepeatServiceDrawer from './CustomerRepeatServiceDrawer'
import '../../provider/support/providerSupport.css'
import './customerSupport.css'

const CARD_ICONS = {
  calendar: CalendarDays,
  shield: ShieldCheck,
  refresh: RefreshCcw,
  wallet: Wallet,
}

const CATEGORY_ICONS = {
  'Scheduling delay': CalendarDays,
  'Service quality': ShieldCheck,
  'Follow-up check': RefreshCcw,
  'Billing question': Wallet,
}

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open' },
  { id: 'investigating', label: 'Investigating' },
  { id: 'resolved', label: 'Resolved' },
]

export default function CustomerSupportPage({ initialJobId = '', initialStatus = '' }) {
  const { session, state, selectors, actions, open } = usePlatform()
  const toastTimerRef = useRef(null)
  const pendingSaveRef = useRef(null)
  const handledInitialJobRef = useRef('')

  const customerId = session?.userId || ''
  const customerJobs = selectors.jobsForSession(session)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerCategory, setDrawerCategory] = useState(CUSTOMER_COMPLAINT_CATEGORIES[0])
  const [drawerJobId, setDrawerJobId] = useState('')
  const [repeatOpen, setRepeatOpen] = useState(false)
  const [selectedComplaintId, setSelectedComplaintId] = useState('')
  const validInitialStatus = ['all', 'open', 'investigating', 'resolved'].includes(initialStatus)
    ? initialStatus
    : 'all'
  const [statusFilter, setStatusFilter] = useState(validInitialStatus)
  const [search, setSearch] = useState('')
  const [faqOpenKey, setFaqOpenKey] = useState(CUSTOMER_SUPPORT_FAQS[0].key)
  const [toast, setToast] = useState('')

  // Reset UI state when switching demo customers
  useEffect(() => {
    setDrawerOpen(false)
    setRepeatOpen(false)
    setSelectedComplaintId('')
    setStatusFilter(validInitialStatus)
    setSearch('')
  }, [customerId])

  // Sync statusFilter if navigating via ?status=open
  useEffect(() => {
    if (['all', 'open', 'investigating', 'resolved'].includes(initialStatus)) {
      setStatusFilter(initialStatus)
    }
  }, [initialStatus])

  // Open drawer with preselected booking when arriving via /customer/support?jobId=...
  useEffect(() => {
    if (
      initialJobId &&
      handledInitialJobRef.current !== initialJobId &&
      customerJobs.some((j) => j.id === initialJobId)
    ) {
      handledInitialJobRef.current = initialJobId
      setDrawerCategory('Service quality')
      setDrawerJobId(initialJobId)
      setDrawerOpen(true)
    }
  }, [initialJobId, customerJobs])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const enrichedAll = useMemo(
    () =>
      enrichCustomerComplaints({
        complaints: state.complaints,
        jobs: customerJobs,
        customerId,
      }),
    [state.complaints, customerJobs, customerId],
  )

  // Surface actual generated complaint ID after RAISE_COMPLAINT commits
  useEffect(() => {
    if (!pendingSaveRef.current) return
    const prevIds = pendingSaveRef.current
    const created = (state.complaints || []).find(
      (c) => c.raisedByRole === 'customer' && c.raisedById === customerId && !prevIds.has(c.id),
    )
    if (created) {
      pendingSaveRef.current = null
      setToast(`Complaint saved locally (#${created.id}).`)
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = window.setTimeout(() => setToast(''), 4200)
    }
  }, [state.complaints, customerId])

  const counts = useMemo(() => computeCustomerComplaintCounts(enrichedAll), [enrichedAll])

  const filteredComplaints = useMemo(
    () => filterCustomerComplaints(enrichedAll, { statusFilter, search }),
    [enrichedAll, statusFilter, search],
  )

  const repeatEligibility = useMemo(
    () =>
      getRepeatServiceEligibility(customerJobs, state.complaints, {
        customerId,
        warrantyDays,
      }),
    [customerJobs, state.complaints, customerId],
  )

  const selectedComplaint = selectedComplaintId
    ? enrichedAll.find((c) => c.id === selectedComplaintId) || null
    : null

  const firstName = getFirstName(session?.name)

  function openComplaintDrawer(categoryValue = 'Service quality', preselectJobId = '') {
    setDrawerCategory(categoryValue)
    setDrawerJobId(preselectJobId)
    setDrawerOpen(true)
  }

  function handleCardClick(card) {
    if (card.action === 'repeat') {
      setRepeatOpen(true)
      return
    }
    openComplaintDrawer(card.category, '')
  }

  function handleSubmitComplaint({ category, jobId, description }) {
    pendingSaveRef.current = new Set(
      (state.complaints || [])
        .filter((c) => c.raisedByRole === 'customer' && c.raisedById === customerId)
        .map((c) => c.id),
    )
    actions.raiseComplaint({
      jobId,
      raisedByRole: session.role,
      raisedById: customerId,
      category,
      description,
      submissionKey: `cust-cmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    })
    setDrawerOpen(false)
    setDrawerJobId('')
    setStatusFilter('all')
    setSearch('')
  }

  function scrollToComplaints() {
    document
      .getElementById('csup-my-complaints')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const hasFilters = statusFilter !== 'all' || Boolean(search.trim())

  return (
    <div className="partner-support-page">
      {/* 1. Customer Support Hero Banner (reuses exact Partner Support design) */}
      <section className="psp-hero" aria-label="Customer Support">
        <div className="psp-hero-left">
          <span className="psp-eyebrow">CUSTOMER SUPPORT</span>
          <h1>How can we help you, {firstName}?</h1>
          <p>Get help with your bookings, payments and service-related issues.</p>

          <div className="psp-hero-actions">
            <button
              type="button"
              className="psp-btn-white"
              onClick={() => openComplaintDrawer('Service quality', '')}
            >
              <Plus size={16} aria-hidden="true" />
              <span>Raise a complaint</span>
            </button>
            <button type="button" className="psp-hero-link" onClick={scrollToComplaints}>
              <span>View my complaints</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="psp-hero-art" aria-hidden="true">
          <svg viewBox="0 0 220 200" fill="none" className="psp-hero-rings">
            <circle cx="110" cy="100" r="90" stroke="rgba(101, 224, 204, 0.14)" strokeWidth="1.2" />
            <circle cx="110" cy="100" r="68" stroke="rgba(101, 224, 204, 0.2)" strokeWidth="1.2" />
            <circle cx="110" cy="100" r="46" fill="rgba(101, 224, 204, 0.08)" />
          </svg>
          <Headset size={54} strokeWidth={1.5} className="psp-hero-headset" />
        </div>
      </section>

      {toast && (
        <div className="psp-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Quick Assistance Category Cards */}
      <section className="psp-assist-sec" aria-labelledby="csup-assist-heading">
        <div className="psp-sec-head">
          <h2 id="csup-assist-heading">What do you need help with?</h2>
          <p>Choose a topic to get the right assistance.</p>
        </div>

        <div className="psp-cat-grid">
          {CUSTOMER_ASSIST_CARDS.map((card) => {
            const Icon = CARD_ICONS[card.iconKey] || ShieldCheck
            return (
              <button
                key={card.id}
                type="button"
                className="psp-cat-card"
                onClick={() => handleCardClick(card)}
              >
                <div className="psp-cat-top">
                  <span className="psp-cat-icon" aria-hidden="true">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <ArrowUpRight size={16} className="psp-cat-arrow" aria-hidden="true" />
                </div>
                <strong>{card.label}</strong>
                <p>{card.shortDesc}</p>
              </button>
            )
          })}
        </div>
      </section>

      {/* 3. Two-Column Layout: My Complaints (65%) + FAQs (35%) */}
      <div className="psp-main-grid">
        <section
          id="csup-my-complaints"
          className="psp-card"
          aria-labelledby="csup-complaints-heading"
        >
          <div className="psp-sec-head">
            <h2 id="csup-complaints-heading">My complaints</h2>
            <p>Track your reported issues and review previous resolutions.</p>
          </div>

          <div className="psp-req-toolbar">
            <div className="psp-tabs" role="tablist" aria-label="Filter complaints by status">
              {STATUS_TABS.map((t) => {
                const active = statusFilter === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={'psp-tab' + (active ? ' is-active' : '')}
                    onClick={() => setStatusFilter(t.id)}
                  >
                    <span>{t.label}</span>
                    <b className="tabular-nums">{counts[t.id] ?? 0}</b>
                  </button>
                )
              })}
            </div>

            <div className="psp-search-wrap">
              <Search size={14} aria-hidden="true" />
              <input
                type="search"
                className="psp-search-input"
                placeholder="Search by complaint ID, booking or issue..."
                aria-label="Search complaints"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="psp-search-clear"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {enrichedAll.length === 0 ? (
            <div className="psp-empty">
              <span className="psp-empty-icon" aria-hidden="true">
                <Headset size={24} strokeWidth={1.8} />
              </span>
              <h3>No complaints yet</h3>
              <p>Your reported issues and their status will appear here.</p>
              <button
                type="button"
                className="psp-btn-primary"
                onClick={() => openComplaintDrawer('Service quality', '')}
              >
                <Plus size={15} aria-hidden="true" />
                <span>Raise a complaint</span>
              </button>
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="psp-empty is-compact">
              <h3>No matching complaints found.</h3>
              <p>Try another status filter or search term.</p>
              {hasFilters && (
                <button
                  type="button"
                  className="psp-btn-outline"
                  onClick={() => {
                    setStatusFilter('all')
                    setSearch('')
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="psp-req-list">
              {filteredComplaints.map((item) => {
                const Icon = CATEGORY_ICONS[item.category] || ShieldCheck
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="psp-req-row"
                      onClick={() => setSelectedComplaintId(item.id)}
                    >
                      <span className="psp-req-icon" aria-hidden="true">
                        <Icon size={17} strokeWidth={2} />
                      </span>
                      <div className="psp-req-body">
                        <div className="psp-req-top">
                          <strong>{item.category}</strong>
                          <span className={`psp-status-pill is-${item.statusMeta.tone}`}>
                            {item.statusMeta.label}
                          </span>
                        </div>
                        <div className="psp-req-meta tabular-nums">
                          <span>#{item.id}</span>
                          {item.relatedJob && <span>· Booking #{item.relatedJob.ref}</span>}
                          {item.dateText && <span>· {item.dateText}</span>}
                        </div>
                        <p className="psp-req-desc">{item.description}</p>
                        <span className="psp-req-cta">
                          <span>View details</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        {/* Right Column: Compact FAQ Card */}
        <section className="psp-card psp-faq-sec" aria-labelledby="csup-faq-heading">
          <div className="psp-sec-head is-tight">
            <h2 id="csup-faq-heading">Frequently asked questions</h2>
            <p>Quick answers to common booking and service questions.</p>
          </div>

          <ul className="psp-faq-list">
            {CUSTOMER_SUPPORT_FAQS.map((item) => {
              const isOpen = faqOpenKey === item.key
              return (
                <li key={item.key} className={'psp-faq-item' + (isOpen ? ' is-open' : '')}>
                  <button
                    type="button"
                    className="psp-faq-q"
                    aria-expanded={isOpen}
                    onClick={() => setFaqOpenKey(isOpen ? '' : item.key)}
                  >
                    <span>{item.q}</span>
                    <ChevronDown size={16} className="psp-faq-chev" aria-hidden="true" />
                  </button>

                  {isOpen && (
                    <div className="psp-faq-a">
                      <p>{item.a}</p>
                      {item.to ? (
                        <Link to={item.to} className="psp-faq-link">
                          <span>{item.linkLabel}</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </Link>
                      ) : item.actionKey === 'repeat' ? (
                        <button
                          type="button"
                          className="psp-faq-link csup-faq-btn-link"
                          onClick={() => setRepeatOpen(true)}
                        >
                          <span>{item.linkLabel}</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </button>
                      ) : item.actionKey === 'complaints' ? (
                        <button
                          type="button"
                          className="psp-faq-link csup-faq-btn-link"
                          onClick={scrollToComplaints}
                        >
                          <span>{item.linkLabel}</span>
                          <ArrowRight size={13} aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      {/* 4. Raise a Complaint Drawer */}
      <CustomerComplaintDrawer
        open={drawerOpen}
        initialCategory={drawerCategory}
        initialJobId={drawerJobId}
        jobs={customerJobs}
        customerId={customerId}
        onClose={() => {
          setDrawerOpen(false)
          setDrawerJobId('')
        }}
        onSubmit={handleSubmitComplaint}
      />

      {/* 5. Repeat-Service Assistance Drawer */}
      <CustomerRepeatServiceDrawer
        open={repeatOpen}
        eligible={repeatEligibility.eligible}
        expired={repeatEligibility.expired}
        onClose={() => setRepeatOpen(false)}
        onRequestFollowUp={(job) => {
          setRepeatOpen(false)
          open('booking', { previous: job, q: 'Same issue after my last visit' })
        }}
        onRaiseGeneralComplaint={(job) => {
          setRepeatOpen(false)
          openComplaintDrawer('Follow-up check', job.id)
        }}
      />

      {/* 6. Complaint Details Drawer */}
      <CustomerComplaintDetailDrawer
        complaint={selectedComplaint}
        onClose={() => setSelectedComplaintId('')}
      />
    </div>
  )
}
