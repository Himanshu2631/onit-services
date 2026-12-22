import { AlertTriangle, ArrowRight, CheckCircle2, Wallet } from 'lucide-react'
import { formatInrExact } from '../../../utils/corporateInvoices'

export default function OutstandingBalanceCard({
  summary,
  onViewOutstanding,
  onViewOverdue,
}) {
  const isSettled = summary.totalOutstanding <= 0 || summary.outstandingCount === 0

  return (
    <section className="civ-balance-card" aria-label="Outstanding balance summary">
      <svg
        className="civ-balance-arcs"
        viewBox="0 0 320 220"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="290" cy="14" r="98" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="14" r="152" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="14" r="206" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="civ-bal-top">
        <span className="civ-bal-label">
          <Wallet size={15} aria-hidden="true" />
          <span>TOTAL OUTSTANDING</span>
        </span>

        {isSettled ? (
          <>
            <strong className="civ-bal-amount tabular-nums">₹0</strong>
            <p className="civ-bal-settled">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>All invoices settled</span>
            </p>
          </>
        ) : (
          <>
            <strong className="civ-bal-amount tabular-nums">
              {formatInrExact(summary.totalOutstanding)}
            </strong>
            <p className="civ-bal-sub tabular-nums">
              Across {summary.outstandingCount} outstanding{' '}
              {summary.outstandingCount === 1 ? 'invoice' : 'invoices'}
            </p>
          </>
        )}
      </div>

      {!isSettled && (
        <>
          <div className="civ-bal-split">
            <div>
              <span className="civ-split-label">Overdue amount</span>
              <strong className="civ-split-val is-overdue tabular-nums">
                {formatInrExact(summary.overdueAmount)}
              </strong>
            </div>
            <div>
              <span className="civ-split-label">Unpaid amount</span>
              <strong className="civ-split-val tabular-nums">
                {formatInrExact(summary.unpaidAmount)}
              </strong>
            </div>
          </div>

          {summary.overdueCount > 0 && (
            <div className="civ-bal-overdue-note" role="status">
              <AlertTriangle size={14} aria-hidden="true" />
              <span className="tabular-nums">
                {summary.overdueCount}{' '}
                {summary.overdueCount === 1 ? 'invoice' : 'invoices'} worth{' '}
                {formatInrExact(summary.overdueAmount)} overdue.
              </span>
              <button
                type="button"
                className="civ-bal-overdue-link"
                onClick={onViewOverdue}
              >
                Review
              </button>
            </div>
          )}

          <button
            type="button"
            className="civ-bal-cta"
            onClick={onViewOutstanding}
          >
            <span>View outstanding invoices</span>
            <ArrowRight size={15} className="civ-cta-arrow" aria-hidden="true" />
          </button>
        </>
      )}
    </section>
  )
}
