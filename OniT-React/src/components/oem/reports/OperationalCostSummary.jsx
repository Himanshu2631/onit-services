import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Cpu, Download, Receipt } from 'lucide-react'
import { formatMisInr } from '../../../utils/oemReports'

export default function OperationalCostSummary({
  costs,
  onExportFinancialCsv,
}) {
  return (
    <section className="mis-cost-card" aria-labelledby="mis-cost-heading">
      <svg className="mis-cost-arcs" viewBox="0 0 320 220" fill="none" aria-hidden="true">
        <circle cx="290" cy="18" r="95" stroke="rgba(101, 224, 204, 0.08)" strokeWidth="1.5" />
        <circle cx="290" cy="18" r="145" stroke="rgba(101, 224, 204, 0.06)" strokeWidth="1.5" />
      </svg>

      <div className="mis-cost-head">
        <div>
          <span className="mis-cost-eyebrow">FINANCIAL SUMMARY</span>
          <h2 id="mis-cost-heading" className="mis-cost-title">
            Operational costs
          </h2>
        </div>

        <button
          type="button"
          className="mis-cost-export-btn no-print"
          disabled={!costs.hasAnyFinancialRecords}
          onClick={onExportFinancialCsv}
        >
          <Download size={14} aria-hidden="true" />
          <span>Export financial CSV</span>
        </button>
      </div>

      <div className="mis-cost-grid">
        {/* Column 1: Parts expenditure */}
        <div className="mis-cost-col">
          <span className="mis-cost-label">
            <Cpu size={14} aria-hidden="true" />
            Parts expenditure
          </span>
          <strong className="mis-cost-val tabular-nums">{formatMisInr(costs.partsCost)}</strong>
          <small className="mis-cost-sub tabular-nums">
            {costs.partsUsageCount} logged{' '}
            {costs.partsUsageCount === 1 ? 'consumption entry' : 'consumption entries'}
          </small>
          <Link to="/oem/parts" className="mis-cost-link">
            <span>View parts &amp; materials</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        {/* Column 2: Outstanding invoices */}
        <div className="mis-cost-col">
          <span className="mis-cost-label">
            <Receipt size={14} aria-hidden="true" />
            Outstanding invoices
          </span>
          <strong className="mis-cost-val tabular-nums">
            {formatMisInr(costs.outstandingInvoices)}
          </strong>
          <small className="mis-cost-sub tabular-nums">
            {costs.outstandingInvoiceCount} unpaid{' '}
            {costs.outstandingInvoiceCount === 1 ? 'invoice' : 'invoices'}
          </small>
          <Link to="/oem/invoices" className="mis-cost-link">
            <span>View invoices</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        {/* Column 3: Paid invoices */}
        <div className="mis-cost-col">
          <span className="mis-cost-label">
            <CheckCircle2 size={14} aria-hidden="true" />
            Paid invoices
          </span>
          <strong className="mis-cost-val tabular-nums">
            {formatMisInr(costs.paidInvoicesTotal)}
          </strong>
          <small className="mis-cost-sub tabular-nums">
            {costs.paidInvoiceCount} settled{' '}
            {costs.paidInvoiceCount === 1 ? 'invoice' : 'invoices'}
          </small>
          <Link to="/oem/invoices" className="mis-cost-link">
            <span>Review billing</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <p className="mis-cost-note">
        Parts expenditure and invoices are kept separate — issued invoices may already include
        reconciled parts charges (no combined total shown to avoid double counting).
      </p>
    </section>
  )
}
