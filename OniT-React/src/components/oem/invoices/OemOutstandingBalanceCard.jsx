import { ArrowRight, CheckCircle2, Wallet } from 'lucide-react'
import { formatInrExact } from '../../../utils/oemInvoices'

export default function OemOutstandingBalanceCard({
  summary,
  onViewOutstanding,
}) {
  const isSettled = summary.totalOutstanding <= 0 || summary.outstandingCount === 0

  return (
    <section className="oi-balance-card" aria-label="Outstanding balance summary">
      <svg
        className="oi-balance-arcs"
        viewBox="0 0 320 220"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="290" cy="14" r="98" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="14" r="152" stroke="currentColor" strokeWidth="1" />
        <circle cx="290" cy="14" r="206" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="oi-bal-top">
        <span className="oi-bal-label">
          <Wallet size={15} aria-hidden="true" />
          <span>TOTAL OUTSTANDING</span>
        </span>

        {isSettled ? (
          <>
            <strong className="oi-bal-amount tabular-nums">₹0</strong>
            <p className="oi-bal-settled">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>All invoices settled</span>
            </p>
          </>
        ) : (
          <>
            <strong className="oi-bal-amount tabular-nums">
              {formatInrExact(summary.totalOutstanding)}
            </strong>
            <p className="oi-bal-sub tabular-nums">
              Across {summary.outstandingCount} outstanding{' '}
              {summary.outstandingCount === 1 ? 'invoice' : 'invoices'}
            </p>
          </>
        )}
      </div>

      {!isSettled && (
        <>
          <div className="oi-bal-split">
            <div>
              <span className="oi-split-label">Overdue amount</span>
              <strong className="oi-split-val is-overdue tabular-nums">
                {formatInrExact(summary.overdueAmount)}
              </strong>
            </div>
            <div>
              <span className="oi-split-label">Unpaid amount</span>
              <strong className="oi-split-val tabular-nums">
                {formatInrExact(summary.unpaidAmount)}
              </strong>
            </div>
          </div>

          <button
            type="button"
            className="oi-bal-cta"
            onClick={onViewOutstanding}
          >
            <span>View outstanding invoices</span>
            <ArrowRight size={15} className="oi-cta-arrow" aria-hidden="true" />
          </button>
        </>
      )}
    </section>
  )
}
