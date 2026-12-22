import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export function WarrantyStatusBadge({ status, label }) {
  if (status === 'in_warranty') {
    return (
      <span className="owm-badge is-in">
        <ShieldCheck size={13} aria-hidden="true" />
        <span>In warranty</span>
      </span>
    )
  }
  if (status === 'out_of_warranty') {
    return (
      <span className="owm-badge is-out">
        <ShieldOff size={13} aria-hidden="true" />
        <span>Expired / non-warranty</span>
      </span>
    )
  }
  return (
    <span className="owm-badge is-pending">
      <Clock size={13} aria-hidden="true" />
      <span>{label || 'Pending verification'}</span>
    </span>
  )
}

export default function WarrantyAssessmentTable({
  rows = [],
  totalCount = 0,
  page = 1,
  pageSize = 10,
  onPageChange,
  onPageSizeChange,
  onSelectRow,
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize))
  const startIdx = totalCount === 0 ? 0 : (page - 1) * pageSize + 1
  const endIdx = Math.min(totalCount, page * pageSize)

  if (totalCount === 0) {
    return (
      <div className="owm-empty-box" role="status">
        <h3>No warranty assessments match your filters.</h3>
        <p>Try clearing your search or selecting a different warranty status card.</p>
      </div>
    )
  }

  return (
    <div className="owm-table-card">
      <div className="owm-table-wrap">
        <table className="owm-table">
          <thead>
            <tr>
              <th scope="col">Product / Ticket</th>
              <th scope="col">Purchase date</th>
              <th scope="col">Warranty period</th>
              <th scope="col">Warranty expiry</th>
              <th scope="col">Assessment status</th>
              <th scope="col" className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="owm-table-row"
                onClick={(e) => onSelectRow(row, e.currentTarget)}
              >
                <td>
                  <div className="owm-prod-cell">
                    <span className="owm-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={row.job.serviceId}
                        size={26}
                        className="owm-thumb-img"
                        fallbackClassName="owm-thumb-fallback"
                      />
                    </span>
                    <div className="min-w-0">
                      <strong className="owm-sku tabular-nums">
                        {row.productSku || row.categoryName}
                      </strong>
                      <small className="owm-ref tabular-nums">#{row.job.ref}</small>
                    </div>
                  </div>
                </td>
                <td className="tabular-nums">
                  {row.purchaseDateText}
                  {row.isLegacyMetadata && (
                    <small className="owm-legacy-tag">Previously recorded</small>
                  )}
                </td>
                <td className="tabular-nums">{row.warrantyPeriodText}</td>
                <td className="tabular-nums">{row.expiryText}</td>
                <td>
                  <WarrantyStatusBadge status={row.status} label={row.statusLabel} />
                </td>
                <td className="is-right" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="owm-act-btn"
                    onClick={(e) => onSelectRow(row, e.currentTarget)}
                  >
                    <span>
                      {row.status === 'pending_verification' ? 'Review details' : 'View details'}
                    </span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Compact Cards */}
      <ul className="owm-mobile-list" aria-label="Warranty assessments">
        {rows.map((row) => (
          <li key={row.id}>
            <div
              className="owm-mob-card"
              role="button"
              tabIndex={0}
              onClick={(e) => onSelectRow(row, e.currentTarget)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onSelectRow(row, e.currentTarget)
                }
              }}
            >
              <div className="owm-mob-top">
                <div className="owm-prod-cell">
                  <span className="owm-thumb" aria-hidden="true">
                    <ServiceThumbnail
                      serviceId={row.job.serviceId}
                      size={24}
                      className="owm-thumb-img"
                      fallbackClassName="owm-thumb-fallback"
                    />
                  </span>
                  <div>
                    <strong className="owm-sku tabular-nums">
                      {row.productSku || row.categoryName}
                    </strong>
                    <small className="owm-ref tabular-nums">#{row.job.ref}</small>
                  </div>
                </div>
                <WarrantyStatusBadge status={row.status} label={row.statusLabel} />
              </div>

              <div className="owm-mob-meta tabular-nums">
                <span>Purchase: <strong>{row.purchaseDateText}</strong></span>
                <span>Period: <strong>{row.warrantyPeriodText}</strong></span>
                <span>Expiry: <strong>{row.expiryText}</strong></span>
              </div>

              <span className="owm-mob-cta">
                {row.status === 'pending_verification' ? 'Review details' : 'View details'}{' '}
                <ArrowRight size={12} aria-hidden="true" />
              </span>
            </div>
          </li>
        ))}
      </ul>

      <footer className="owm-pagination" aria-label="Warranty table pagination">
        <div className="owm-page-info tabular-nums">
          <span>
            Showing {startIdx}–{endIdx} of {totalCount}
          </span>
          <label className="owm-size-label">
            <span>Rows</span>
            <select
              className="owm-size-select"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        <div className="owm-page-btns">
          <button
            type="button"
            className="owm-page-btn"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft size={14} aria-hidden="true" />
            <span>Prev</span>
          </button>
          <span className="owm-page-curr tabular-nums">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            className="owm-page-btn"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            <span>Next</span>
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  )
}
