import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  ExternalLink,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import { formatInrExact } from '../../../utils/oemParts'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'highest_cost', label: 'Highest cost' },
  { value: 'lowest_cost', label: 'Lowest cost' },
  { value: 'highest_qty', label: 'Highest quantity' },
  { value: 'name', label: 'Part name' },
]

export default function ConsumptionHistory({
  entries = [],
  allFilteredTotal = 0,
  allFilteredQty = 0,
  models = [],
  search,
  modelFilter,
  sortBy,
  page = 1,
  pageSize = 10,
  totalCount = 0,
  isFiltered,
  onSearchChange,
  onModelChange,
  onSortChange,
  onClearFilters,
  onPageChange,
  onSelectEntry,
  onOpenTicket,
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endIdx = Math.min(totalCount, page * pageSize)

  return (
    <section className="opm-section" aria-label="Parts consumption history">
      {/* Compact Toolbar */}
      <div className="opm-toolbar-card">
        <div className="opm-search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="opm-search-input"
            placeholder="Search part, model or ticket"
            aria-label="Search part, model or ticket"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="opm-search-clear"
              aria-label="Clear search"
              onClick={() => onSearchChange('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="opm-filter-fields">
          <label className="opm-field">
            <span>Product model</span>
            <select
              className="opm-select"
              value={modelFilter}
              onChange={(e) => onModelChange(e.target.value)}
            >
              <option value="all">All models</option>
              {models.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.sku || p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="opm-field">
            <span>Sort by</span>
            <select
              className="opm-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          {isFiltered && (
            <button type="button" className="opm-clear-btn" onClick={onClearFilters}>
              <RotateCcw size={13} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Table or Empty State */}
      {totalCount === 0 ? (
        <div className="opm-empty-box" role="status">
          <h3>No parts consumption records found.</h3>
          <p>
            {isFiltered
              ? 'Try clearing your search query or selecting all models.'
              : 'Use "+ Record part usage" to log compatible spare parts against a ticket.'}
          </p>
        </div>
      ) : (
        <div className="opm-table-card">
          <div className="opm-table-wrap">
            <table className="opm-table">
              <thead>
                <tr>
                  <th scope="col">Part details</th>
                  <th scope="col">Product model</th>
                  <th scope="col">Service ticket</th>
                  <th scope="col" className="is-num">Quantity</th>
                  <th scope="col" className="is-num">Unit cost</th>
                  <th scope="col" className="is-num">Total cost</th>
                  <th scope="col" className="is-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="opm-table-row"
                    onClick={(e) => onSelectEntry(entry, e.currentTarget)}
                  >
                    <td>
                      <div className="opm-part-cell">
                        <span className="opm-part-icon" aria-hidden="true">
                          <Cpu size={16} strokeWidth={2} />
                        </span>
                        <div className="min-w-0">
                          <strong className="opm-part-name">{entry.partName}</strong>
                          <small className="opm-part-ref tabular-nums">{entry.partRef}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong className="opm-model-sku">{entry.productSku || '—'}</strong>
                      <small className="opm-model-cat">{entry.categoryName}</small>
                    </td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {entry.job ? (
                        <button
                          type="button"
                          className="opm-ticket-link tabular-nums"
                          onClick={() => onOpenTicket(entry.job)}
                        >
                          <span>#{entry.jobRef}</span>
                          <ExternalLink size={12} aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="tabular-nums">{entry.jobId}</span>
                      )}
                    </td>
                    <td className="is-num tabular-nums">{entry.quantity}</td>
                    <td className="is-num tabular-nums">{formatInrExact(entry.unitCost)}</td>
                    <td className="is-num tabular-nums">
                      <strong>{formatInrExact(entry.totalCost)}</strong>
                    </td>
                    <td className="is-actions" onClick={(e) => e.stopPropagation()}>
                      <div className="opm-row-actions">
                        <button
                          type="button"
                          className="opm-act-btn"
                          onClick={(e) => onSelectEntry(entry, e.currentTarget)}
                        >
                          Details
                        </button>
                        {entry.invoice && (
                          <Link to="/oem/invoices" className="opm-act-link">
                            Invoice
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" colSpan={3}>Total (all matching records)</th>
                  <td className="is-num tabular-nums">{allFilteredQty}</td>
                  <td className="is-num">—</td>
                  <td className="is-num tabular-nums">{formatInrExact(allFilteredTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Mobile Compact Cards */}
          <ul className="opm-mobile-list" aria-label="Parts consumption entries">
            {entries.map((entry) => (
              <li key={entry.id}>
                <div
                  className="opm-mob-card"
                  role="button"
                  tabIndex={0}
                  onClick={(e) => onSelectEntry(entry, e.currentTarget)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      onSelectEntry(entry, e.currentTarget)
                    }
                  }}
                >
                  <div className="opm-mob-top">
                    <div className="opm-part-cell">
                      <span className="opm-part-icon" aria-hidden="true">
                        <Cpu size={15} />
                      </span>
                      <div className="min-w-0">
                        <strong className="opm-part-name">{entry.partName}</strong>
                        <small className="opm-part-ref tabular-nums">
                          {entry.partRef} · {entry.productSku || entry.categoryName}
                        </small>
                      </div>
                    </div>
                  </div>
                  <div className="opm-mob-metrics tabular-nums">
                    <span>Qty <strong>{entry.quantity}</strong></span>
                    <span>Unit <strong>{formatInrExact(entry.unitCost)}</strong></span>
                    <span>Total <strong>{formatInrExact(entry.totalCost)}</strong></span>
                  </div>
                  <div className="opm-mob-foot">
                    <span className="tabular-nums">Ticket #{entry.jobRef || entry.jobId}</span>
                    <span className="opm-mob-cta">Details →</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {totalPages > 1 && (
            <footer className="opm-pagination">
              <span className="tabular-nums opm-page-info">
                Showing {startIdx}–{endIdx} of {totalCount}
              </span>
              <div className="opm-page-btns">
                <button
                  type="button"
                  className="opm-page-btn"
                  disabled={page <= 1}
                  onClick={() => onPageChange(page - 1)}
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <span className="tabular-nums opm-page-curr">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  className="opm-page-btn"
                  disabled={page >= totalPages}
                  onClick={() => onPageChange(page + 1)}
                >
                  <span>Next</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            </footer>
          )}
        </div>
      )}
    </section>
  )
}
