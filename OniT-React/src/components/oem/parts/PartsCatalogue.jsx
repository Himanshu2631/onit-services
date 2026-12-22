import { useMemo, useState } from 'react'
import { Cpu, Plus, Search, X } from 'lucide-react'
import { formatInrExact } from '../../../utils/oemParts'

export default function PartsCatalogue({
  catalogue = [],
  models = [],
  onRecordForPart,
}) {
  const [search, setSearch] = useState('')
  const [modelFilter, setModelFilter] = useState('all')
  const [sortBy, setSortBy] = useState('price_asc')

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = catalogue.filter((part) => {
      if (modelFilter !== 'all' && part.productId !== modelFilter) return false
      if (q && !part.searchHaystack.includes(q)) return false
      return true
    })
    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0)
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      return (a.price || 0) - (b.price || 0)
    })
  }, [catalogue, search, modelFilter, sortBy])

  return (
    <section className="opm-section" aria-label="Compatible spare parts catalogue">
      <div className="opm-toolbar-card">
        <div className="opm-search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="opm-search-input"
            placeholder="Search part name or ID"
            aria-label="Search parts catalogue"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="opm-search-clear"
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="opm-filter-fields">
          <label className="opm-field">
            <span>Compatible model</span>
            <select
              className="opm-select"
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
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
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="price_asc">Price: Low to high</option>
              <option value="price_desc">Price: High to low</option>
              <option value="name">Part name</option>
            </select>
          </label>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="opm-empty-box" role="status">
          <h3>No compatible spare parts match your search.</h3>
          <p>Try clearing the search query or selecting another product model.</p>
        </div>
      ) : (
        <div className="opm-cat-grid">
          {visible.map((part) => (
            <article key={part.id} className="opm-cat-card">
              <div className="opm-cat-card-top">
                <span className="opm-cat-component-icon" aria-hidden="true">
                  <Cpu size={22} strokeWidth={1.8} />
                </span>
                <span className="opm-cat-ref tabular-nums">{part.partRef}</span>
              </div>

              <div className="opm-cat-card-body">
                <h3>{part.name}</h3>
                <p className="opm-cat-compat">
                  <span>Compatible with:</span>{' '}
                  <strong>{part.productSku || part.productName || '—'}</strong>
                </p>
                {part.categoryName && (
                  <span className="opm-cat-badge">{part.categoryName}</span>
                )}
              </div>

              <div className="opm-cat-card-foot">
                <div className="opm-cat-price tabular-nums">
                  <strong>{formatInrExact(part.price)}</strong>
                  <span>/ unit</span>
                </div>
                <button
                  type="button"
                  className="opm-cat-record-btn"
                  onClick={() => onRecordForPart(part)}
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Record usage</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
