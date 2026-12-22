import { ArrowRight, ChevronRight, Search, Wallet, X } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { formatInr } from '../../../utils/providerEarnings'

export default function PaymentHistorySection({
  rangeCount = 0,
  totals,
  filtered = [],
  statusFilter,
  search,
  sortBy,
  hideAmounts,
  onStatusChange,
  onSearchChange,
  onSortChange,
  onClearFilters,
  onChangeRange,
  onSelectRecord,
}) {
  const isFiltered = statusFilter !== 'all' || Boolean(search.trim())
  const tabs = [
    { key: 'all', label: 'All payments', count: totals.recordCount },
    { key: 'settled', label: 'Received', count: totals.settledCount },
    { key: 'pending', label: 'Pending', count: totals.pendingCount },
  ]

  return (
    <section id="pea-history" className="pea-card pea-history-card" aria-labelledby="pea-hist-heading">
      <div className="pea-hist-head">
        <div>
          <h2 id="pea-hist-heading">Payment history</h2>
          <p>View earnings from your completed services.</p>
        </div>

        {rangeCount > 0 && (
          <div className="pea-hist-tools">
            <div className="pea-search-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                className="pea-search-input"
                placeholder="Search by job ID or service"
                aria-label="Search by job ID or service"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="pea-search-clear"
                  aria-label="Clear search"
                  onClick={() => onSearchChange('')}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              className="pea-select"
              aria-label="Sort payments"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest earnings</option>
              <option value="lowest">Lowest earnings</option>
            </select>
          </div>
        )}
      </div>

      {rangeCount > 0 && (
        <div className="pea-tabs-row">
          <div className="pea-tabs" role="tablist" aria-label="Filter payments by status">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === t.key}
                className={'pea-tab' + (statusFilter === t.key ? ' is-active' : '')}
                onClick={() => onStatusChange(t.key)}
              >
                <span>{t.label}</span>
                <b className="tabular-nums">{t.count}</b>
              </button>
            ))}
          </div>

          {isFiltered && (
            <button type="button" className="pea-reset-link" onClick={onClearFilters}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {rangeCount === 0 ? (
        <div className="pea-empty">
          <span className="pea-empty-icon" aria-hidden="true">
            <Wallet size={24} />
          </span>
          <h3>No earnings during this period</h3>
          <p>Your earnings will appear here after eligible services are completed.</p>
          <button type="button" className="pea-btn-outline" onClick={onChangeRange}>
            Change date range
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="pea-empty is-compact">
          <h3>No matching payments found.</h3>
          <button type="button" className="pea-btn-outline" onClick={onClearFilters}>
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="pea-table-wrap">
            <table className="pea-table">
              <thead>
                <tr>
                  <th scope="col">Service</th>
                  <th scope="col">Job ID</th>
                  <th scope="col">Date</th>
                  <th scope="col" className="is-num">Customer charge</th>
                  <th scope="col" className="is-num">Your earnings</th>
                  <th scope="col">Payment status</th>
                  <th scope="col" className="is-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="pea-row"
                    onClick={() => onSelectRecord(item)}
                  >
                    <td>
                      <div className="pea-svc-cell">
                        <span className="pea-thumb" aria-hidden="true">
                          <ServiceThumbnail
                            serviceId={item.serviceId}
                            size={34}
                            className="pea-thumb-img"
                            fallbackClassName="pea-thumb-fallback"
                          />
                        </span>
                        <strong>{item.serviceName}</strong>
                      </div>
                    </td>
                    <td className="tabular-nums">#{item.jobRef}</td>
                    <td className="tabular-nums">{item.dateText || '—'}</td>
                    <td className="is-num tabular-nums">{formatInr(item.grossAmount, hideAmounts)}</td>
                    <td className="is-num tabular-nums">
                      <strong className="pea-earn-amt">
                        {formatInr(item.payoutAmount, hideAmounts)}
                      </strong>
                    </td>
                    <td>
                      <span className={`pea-status-pill is-${item.status}`}>
                        {item.statusLabel}
                      </span>
                    </td>
                    <td className="is-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="pea-view-btn"
                        onClick={() => onSelectRecord(item)}
                      >
                        <span>View details</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Transaction Cards */}
          <ul className="pea-mob-list">
            {filtered.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="pea-mob-card"
                  onClick={() => onSelectRecord(item)}
                >
                  <span className="pea-thumb is-mob" aria-hidden="true">
                    <ServiceThumbnail
                      serviceId={item.serviceId}
                      size={36}
                      className="pea-thumb-img"
                      fallbackClassName="pea-thumb-fallback"
                    />
                  </span>

                  <div className="pea-mob-body">
                    <strong>{item.serviceName}</strong>
                    <small className="tabular-nums">
                      #{item.jobRef}
                      {item.dateText ? ` · ${item.dateText}` : ''}
                    </small>
                    <span className={`pea-status-pill is-${item.status}`}>
                      {item.statusLabel}
                    </span>
                  </div>

                  <div className="pea-mob-right">
                    <strong className="pea-earn-amt tabular-nums">
                      {formatInr(item.payoutAmount, hideAmounts)}
                    </strong>
                    <ChevronRight size={16} aria-hidden="true" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
