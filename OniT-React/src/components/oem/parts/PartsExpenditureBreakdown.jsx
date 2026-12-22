import { useState } from 'react'
import { computeExpenditureBreakdown, formatInrExact } from '../../../utils/oemParts'

export default function PartsExpenditureBreakdown({
  entries = [],
  onFilterByModel,
}) {
  const [mode, setMode] = useState('category')
  const { total, rows } = computeExpenditureBreakdown(entries, mode)

  return (
    <section className="opm-exp-card" aria-labelledby="opm-exp-heading">
      <div className="opm-exp-head">
        <div>
          <h2 id="opm-exp-heading">Parts expenditure</h2>
          <p>Understand material costs across your product portfolio.</p>
        </div>

        <div className="opm-seg" role="tablist" aria-label="Expenditure grouping">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'category'}
            className={'opm-seg-btn' + (mode === 'category' ? ' is-active' : '')}
            onClick={() => setMode('category')}
          >
            By category
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'model'}
            className={'opm-seg-btn' + (mode === 'model' ? ' is-active' : '')}
            onClick={() => setMode('model')}
          >
            By model
          </button>
        </div>
      </div>

      {total === 0 || rows.length === 0 ? (
        <div className="opm-inline-empty">
          No recorded parts expenditure in the current scope.
        </div>
      ) : (
        <>
          <ul className="opm-exp-list">
            {rows.map((row) => {
              const clickable = mode === 'model' && row.key !== 'unassigned' && onFilterByModel
              return (
                <li key={row.key}>
                  <button
                    type="button"
                    className="opm-exp-row"
                    disabled={!clickable}
                    onClick={() => clickable && onFilterByModel(row.key)}
                  >
                    <div className="opm-exp-row-top">
                      <span className="opm-exp-label">
                        <strong>{row.label}</strong>
                        {row.sublabel && <small>{row.sublabel}</small>}
                      </span>
                      <span className="opm-exp-vals tabular-nums">
                        <strong>{formatInrExact(row.amount)}</strong>
                        <small>{row.pct}%</small>
                      </span>
                    </div>
                    <div className="opm-exp-track" aria-hidden="true">
                      <span
                        className="opm-exp-fill"
                        style={{ width: `${row.pct}%`, background: row.color }}
                      />
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="opm-exp-total">
            <span>Total expenditure</span>
            <strong className="tabular-nums">{formatInrExact(total)}</strong>
          </div>
        </>
      )}
    </section>
  )
}
