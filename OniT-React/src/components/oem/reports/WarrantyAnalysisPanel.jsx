import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck, X } from 'lucide-react'

export default function WarrantyAnalysisPanel({
  analysis,
  activeWarranty = 'all',
  activeCategory = 'all',
  topWarrantyInsight = null,
  onSelectWarranty,
  onSelectCategory,
}) {
  const maxCatTotal = Math.max(
    ...(analysis.byCategory || []).map((c) => c.total),
    1,
  )

  return (
    <section className="mis-panel-card" aria-labelledby="mis-wty-heading">
      <div className="mis-panel-head">
        <div className="mis-panel-title-wrap">
          <span className="mis-panel-icon is-amber" aria-hidden="true">
            <ShieldCheck size={17} strokeWidth={2} />
          </span>
          <div>
            <h2 id="mis-wty-heading" className="mis-chart-title">
              Warranty analysis
            </h2>
            <p className="mis-chart-sub">
              Ticket-level snapshots · click any bar to filter
            </p>
          </div>
        </div>

        {activeWarranty !== 'all' && onSelectWarranty && (
          <button
            type="button"
            className="mis-inline-clear"
            onClick={() => onSelectWarranty('all')}
          >
            <X size={12} aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {analysis.total === 0 ? (
        <div className="mis-inline-empty">
          No warranty records found for the selected filters.
        </div>
      ) : (
        <>
          {/* Canonical status breakdown */}
          <ul className="mis-wty-list" aria-label="Warranty status distribution">
            {analysis.buckets.map((bucket) => {
              const selected = activeWarranty === bucket.key
              const filterable = bucket.key !== 'not_applicable'
              return (
                <li key={bucket.key}>
                  <button
                    type="button"
                    className={'mis-wty-row' + (selected ? ' is-selected' : '')}
                    aria-pressed={selected}
                    disabled={!filterable}
                    onClick={() => {
                      if (!onSelectWarranty || !filterable) return
                      onSelectWarranty(selected ? 'all' : bucket.key)
                    }}
                    title={`${bucket.label}: ${bucket.value} tickets (${bucket.pct}%)`}
                  >
                    <div className="mis-wty-row-top">
                      <span className="mis-wty-label">
                        <i style={{ background: bucket.color }} aria-hidden="true" />
                        <span>{bucket.label}</span>
                      </span>
                      <span className="mis-wty-num tabular-nums">
                        <strong>{bucket.value}</strong>
                        <small>{bucket.pct}%</small>
                      </span>
                    </div>
                    <div className="mis-wty-track" aria-hidden="true">
                      <span
                        className="mis-wty-fill"
                        style={{ width: `${bucket.pct}%`, background: bucket.color }}
                      />
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>

          {/* Category-wise warranty demand */}
          {analysis.byCategory.length > 0 && (
            <div className="mis-wty-cats">
              <h3 className="mis-subhead">In-warranty demand by category</h3>
              <ul className="mis-wty-cat-list">
                {analysis.byCategory.map((cat) => {
                  const selected = activeCategory === cat.serviceId
                  const totalWidth = Math.round((cat.total / maxCatTotal) * 100)
                  const inPct = cat.total > 0 ? Math.round((cat.inWarranty / cat.total) * 100) : 0
                  return (
                    <li key={cat.serviceId}>
                      <button
                        type="button"
                        className={'mis-wty-cat-row' + (selected ? ' is-selected' : '')}
                        aria-pressed={selected}
                        onClick={() => {
                          if (!onSelectCategory) return
                          onSelectCategory(selected ? 'all' : cat.serviceId)
                        }}
                        title={`${cat.name}: ${cat.inWarranty} in warranty, ${cat.outOfWarranty} out of warranty, ${cat.pending} pending check`}
                      >
                        <div className="mis-wty-cat-top">
                          <span className="mis-wty-cat-name">{cat.name}</span>
                          <span className="mis-wty-cat-count tabular-nums">
                            {cat.inWarranty} in warranty · {cat.total} total
                          </span>
                        </div>
                        <div className="mis-wty-track" aria-hidden="true">
                          <span
                            className="mis-wty-fill is-muted-base"
                            style={{ width: `${totalWidth}%` }}
                          >
                            <span
                              className="mis-wty-fill-inner"
                              style={{ width: `${inPct}%` }}
                            />
                          </span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {topWarrantyInsight && <p className="mis-panel-insight">{topWarrantyInsight}</p>}
        </>
      )}

      <div className="mis-panel-foot">
        <small className="mis-foot-note">
          Warranty status uses each ticket&apos;s historical assessment snapshot.
        </small>
        <Link to="/oem/warranty" className="mis-panel-link">
          <span>Manage warranty</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
