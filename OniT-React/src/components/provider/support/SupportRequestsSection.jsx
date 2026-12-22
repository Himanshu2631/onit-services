import { useState } from 'react'
import {
  ArrowRight,
  Briefcase,
  Headset,
  HelpCircle,
  Package,
  Plus,
  Search,
  Users,
  Wallet,
  X,
} from 'lucide-react'

const CAT_ICONS = {
  briefcase: Briefcase,
  wallet: Wallet,
  package: Package,
  users: Users,
  help: HelpCircle,
}

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'resolved', label: 'Resolved' },
]

const PAGE_STEP = 8

export default function SupportRequestsSection({
  totalCount = 0,
  counts,
  filteredRequests = [],
  statusFilter,
  search,
  onStatusChange,
  onSearchChange,
  onClearFilters,
  onRaiseRequest,
  onSelectRequest,
}) {
  const [visibleLimit, setVisibleLimit] = useState(PAGE_STEP)
  const visibleRows = filteredRequests.slice(0, visibleLimit)
  const hasMore = filteredRequests.length > visibleLimit
  const isFiltered = statusFilter !== 'all' || Boolean(search.trim())

  return (
    <section id="psp-my-requests" className="psp-card psp-requests-sec" aria-labelledby="psp-req-heading">
      <div className="psp-sec-head">
        <div>
          <h2 id="psp-req-heading">My support requests</h2>
          <p>Track your reported issues and review previous entries.</p>
        </div>
      </div>

      {totalCount > 0 && (
        <div className="psp-req-toolbar">
          <div className="psp-tabs" role="tablist" aria-label="Filter requests by status">
            {FILTER_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === t.key}
                className={'psp-tab' + (statusFilter === t.key ? ' is-active' : '')}
                onClick={() => {
                  setVisibleLimit(PAGE_STEP)
                  onStatusChange(t.key)
                }}
              >
                <span>{t.label}</span>
                <b className="tabular-nums">{counts?.[t.key] ?? 0}</b>
              </button>
            ))}
          </div>

          <div className="psp-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              type="search"
              className="psp-search-input"
              placeholder="Search by request ID, job or issue..."
              aria-label="Search support requests"
              value={search}
              onChange={(e) => {
                setVisibleLimit(PAGE_STEP)
                onSearchChange(e.target.value)
              }}
            />
            {search && (
              <button
                type="button"
                className="psp-search-clear"
                aria-label="Clear search"
                onClick={() => onSearchChange('')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {totalCount === 0 ? (
        <div className="psp-empty">
          <span className="psp-empty-icon" aria-hidden="true">
            <Headset size={26} strokeWidth={1.6} />
          </span>
          <h3>No support requests yet</h3>
          <p>Your reported issues will appear here.</p>
          <button type="button" className="psp-btn-primary" onClick={onRaiseRequest}>
            <Plus size={15} aria-hidden="true" />
            <span>Raise a support request</span>
          </button>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="psp-empty is-compact">
          <h3>No matching requests found</h3>
          <p>Try adjusting your search query or switching status tabs.</p>
          {isFiltered && (
            <button type="button" className="psp-btn-outline" onClick={onClearFilters}>
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="psp-req-list">
            {visibleRows.map((req) => {
              const Icon = CAT_ICONS[req.categoryMeta?.iconKey] || HelpCircle
              return (
                <li key={req.id}>
                  <button
                    type="button"
                    className="psp-req-row"
                    onClick={() => onSelectRequest(req)}
                  >
                    <span className="psp-req-icon" aria-hidden="true">
                      <Icon size={17} strokeWidth={2} />
                    </span>

                    <div className="psp-req-body">
                      <div className="psp-req-top">
                        <strong>{req.category}</strong>
                        <span className={`psp-status-pill is-${req.statusMeta.tone}`}>
                          {req.statusMeta.label}
                        </span>
                      </div>

                      <div className="psp-req-meta tabular-nums">
                        <span>#{req.id}</span>
                        {req.relatedJob && <span>· Job #{req.relatedJob.ref}</span>}
                        {req.dateText && <span>· {req.dateText}</span>}
                      </div>

                      <p className="psp-req-desc">{req.description}</p>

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

          {hasMore && (
            <div className="psp-load-more">
              <button
                type="button"
                className="psp-btn-outline"
                onClick={() => setVisibleLimit((n) => n + PAGE_STEP)}
              >
                Load more requests
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
