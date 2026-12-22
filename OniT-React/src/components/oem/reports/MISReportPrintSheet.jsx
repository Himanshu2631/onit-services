import { formatMisInr, formatMisTatHours } from '../../../utils/oemReports'
import OniTLogo from '../../common/OniTLogo'

export default function MISReportPrintSheet({
  companyName,
  rangeLabel,
  appliedFiltersText,
  kpis,
  costs,
  tat,
  perfModeLabel,
  perfRows = [],
}) {
  const generatedOn = new Date().toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <article id="onit-printable-mis-report" className="mis-print-sheet" aria-hidden="true">
      <header className="mis-print-head">
        <div className="mis-print-brand">
          <OniTLogo variant="light" size="dashboard" alt="OniT Services" />
          <div>
            <strong>OniT Services</strong>
            <small>OEM &amp; Manufacturer Analytics</small>
          </div>
        </div>
        <div className="mis-print-meta">
          <h1>MIS Reports &amp; Analytics</h1>
          <p>{companyName || 'Manufacturer Workspace'}</p>
          <small>Generated: {generatedOn}</small>
        </div>
      </header>

      <div className="mis-print-filters">
        <div>
          <strong>Date range:</strong> {rangeLabel}
        </div>
        <div>
          <strong>Applied filters:</strong> {appliedFiltersText}
        </div>
      </div>

      <section className="mis-print-kpis">
        <div>
          <span>Total service requests</span>
          <strong>{kpis.total}</strong>
          <small>
            {kpis.installations} installations · {kpis.repairs} repairs
          </small>
        </div>
        <div>
          <span>Completion rate</span>
          <strong>{kpis.completionRate !== null ? `${kpis.completionRate}%` : '—'}</strong>
          <small>
            {kpis.completed} of {kpis.total} completed
          </small>
        </div>
        <div>
          <span>Average TAT</span>
          <strong>{formatMisTatHours(kpis.avgTatHours)}</strong>
          <small>
            {tat.withinTargetPct !== null ? `${tat.withinTargetPct}% within target` : 'No data'}
          </small>
        </div>
        <div>
          <span>Warranty calls</span>
          <strong>{kpis.warrantyCalls}</strong>
          <small>
            {kpis.warrantyPct !== null ? `${kpis.warrantyPct}% of requests` : '—'}
          </small>
        </div>
      </section>

      <section className="mis-print-section">
        <h2>Operational costs</h2>
        <div className="mis-print-costs">
          <div>
            <span>Parts expenditure</span>
            <strong>{formatMisInr(costs.partsCost)}</strong>
          </div>
          <div>
            <span>Outstanding invoices</span>
            <strong>{formatMisInr(costs.outstandingInvoices)}</strong>
          </div>
          <div>
            <span>Paid invoices</span>
            <strong>{formatMisInr(costs.paidInvoicesTotal)}</strong>
          </div>
        </div>
        <small>
          Parts charges may already be included in issued invoices; metrics are shown separately
          to prevent double counting.
        </small>
      </section>

      <section className="mis-print-section">
        <h2>Performance breakdown ({perfModeLabel})</h2>
        <table className="mis-print-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Total</th>
              <th>Completed</th>
              <th>Warranty</th>
              <th>Avg TAT</th>
              <th>Completion rate</th>
            </tr>
          </thead>
          <tbody>
            {perfRows.map((row) => (
              <tr key={row.id}>
                <td>
                  <strong>{row.name}</strong>
                  <small> — {row.subtitle}</small>
                </td>
                <td>{row.total}</td>
                <td>{row.completed}</td>
                <td>{row.warrantyCount}</td>
                <td>{formatMisTatHours(row.avgTatHours)}</td>
                <td>
                  {row.completionRate !== null ? `${Math.round(row.completionRate)}%` : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <footer className="mis-print-foot">
        <p>
          Sample demonstration data — figures reflect local prototype records persisted in this
          browser and do not represent official commitments, audited financials, or defect rates.
        </p>
      </footer>
    </article>
  )
}
