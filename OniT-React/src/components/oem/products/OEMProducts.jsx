import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, LayoutGrid, List, Plus, RotateCcw, Search, X } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  computePortfolioSummary,
  enrichOemProducts,
  filterAndSortOemProducts,
} from '../../../utils/oemProducts'
import ProductPortfolioSummary from './ProductPortfolioSummary'
import ProductCard from './ProductCard'
import ProductTable from './ProductTable'
import ProductDetailsDrawer from './ProductDetailsDrawer'
import ProductFormDrawer from './ProductFormDrawer'
import './oemProducts.css'

export default function OEMProducts({
  oem,
  oemId,
  products = [],
  units = [],
  jobs = [],
  parts = [],
  selectedCategory = 'all',
  onCreateTicketForProduct,
}) {
  const { actions } = usePlatform()
  const toastTimerRef = useRef(null)

  const [viewMode, setViewMode] = useState('grid')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('active')
  const [sortBy, setSortBy] = useState('name_asc')

  const [detailsState, setDetailsState] = useState({ id: '', tab: 'overview' })
  const [formOpen, setFormOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [archiveTarget, setArchiveTarget] = useState(null)
  const [toast, setToast] = useState('')

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const allowedCategories = useMemo(
    () => (Array.isArray(oem?.categories) ? oem.categories : []),
    [oem],
  )

  const enrichedAll = useMemo(
    () =>
      enrichOemProducts({
        products,
        units,
        jobs,
        parts,
        selectedCategory,
      }),
    [products, units, jobs, parts, selectedCategory],
  )

  const summary = useMemo(() => computePortfolioSummary(enrichedAll), [enrichedAll])

  const visible = useMemo(
    () =>
      filterAndSortOemProducts(enrichedAll, {
        search,
        statusFilter,
        sortBy,
      }),
    [enrichedAll, search, statusFilter, sortBy],
  )

  const selectedProduct = detailsState.id
    ? enrichedAll.find((p) => p.id === detailsState.id) || null
    : null

  const isFiltered = Boolean(search.trim()) || statusFilter !== 'active'

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleSaveProduct(normalized, editingId) {
    if (editingId) {
      actions.updateOemProduct({
        id: editingId,
        name: normalized.name,
        sku: normalized.sku,
        warrantyMonths: normalized.warrantyMonths,
      })
      showToast('Product model updated. Historical tickets retain their snapshot.')
    } else {
      actions.addOemProduct({
        oemId,
        name: normalized.name,
        sku: normalized.sku,
        serviceId: normalized.serviceId,
        warrantyMonths: normalized.warrantyMonths,
      })
      showToast('Product model added to catalogue.')
    }
  }

  function handleConfirmArchive() {
    if (!archiveTarget) return
    actions.archiveOemProduct(archiveTarget.id, true)
    showToast(`${archiveTarget.sku} archived. Historical tickets are preserved.`)
    setArchiveTarget(null)
  }

  function handleRestore(product) {
    actions.archiveOemProduct(product.id, false)
    showToast(`${product.sku} restored to active catalogue.`)
  }

  return (
    <div className="oem-products">
      {/* 1. Page Header */}
      <header className="opr-page-head">
        <div>
          <h1 className="opr-page-title">Product Catalogue</h1>
          <p className="opr-page-subtitle">
            Manage product models, registered units, warranties and service history.
          </p>
        </div>

        <button
          type="button"
          className="opr-add-btn"
          onClick={() => {
            setEditingProduct(null)
            setFormOpen(true)
          }}
        >
          <Plus size={17} aria-hidden="true" />
          <span>Add product</span>
        </button>
      </header>

      {toast && (
        <div className="opr-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Compact Mint Statistics Strip */}
      <ProductPortfolioSummary summary={summary} />

      {/* 3. Toolbar */}
      <section className="opr-toolbar-card" aria-label="Product catalogue filters">
        <div className="opr-toolbar-left">
          <div className="opr-search-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="opr-search-input"
              placeholder="Search product, model or SKU"
              aria-label="Search product, model or SKU"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className="opr-search-clear"
                aria-label="Clear search"
                onClick={() => setSearch('')}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <select
            className="opr-select"
            aria-label="Filter by product status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="active">Active products</option>
            <option value="archived">Archived products</option>
            <option value="all">All products</option>
          </select>

          <select
            className="opr-select"
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="name_asc">Product name A–Z</option>
            <option value="name_desc">Product name Z–A</option>
            <option value="units">Most registered units</option>
            <option value="open_tickets">Most open tickets</option>
            <option value="warranty">Warranty duration</option>
          </select>

          {isFiltered && (
            <button
              type="button"
              className="opr-clear-btn"
              onClick={() => {
                setSearch('')
                setStatusFilter('active')
                setSortBy('name_asc')
              }}
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        <div className="opr-view-switch" role="tablist" aria-label="Catalogue view mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'grid'}
            className={'opr-view-seg' + (viewMode === 'grid' ? ' is-active' : '')}
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            <span>Grid</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            className={'opr-view-seg' + (viewMode === 'list' ? ' is-active' : '')}
            onClick={() => setViewMode('list')}
          >
            <List size={15} aria-hidden="true" />
            <span>List</span>
          </button>
        </div>
      </section>

      {/* 4 & 7. Visual Product Grid / List Table */}
      {visible.length === 0 ? (
        <div className="opr-empty-box" role="status">
          <h3>No product models match your filters.</h3>
          <p>Try switching status to &ldquo;All products&rdquo; or clearing your search query.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="opr-grid">
          {visible.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onView={(prod, tab) => setDetailsState({ id: prod.id, tab: tab || 'overview' })}
              onEdit={(prod) => {
                setEditingProduct(prod)
                setFormOpen(true)
              }}
              onCreateTicket={onCreateTicketForProduct}
              onArchivePrompt={setArchiveTarget}
              onRestore={handleRestore}
            />
          ))}
        </div>
      ) : (
        <ProductTable
          products={visible}
          onView={(prod, tab) => setDetailsState({ id: prod.id, tab: tab || 'overview' })}
          onEdit={(prod) => {
            setEditingProduct(prod)
            setFormOpen(true)
          }}
          onCreateTicket={onCreateTicketForProduct}
          onArchivePrompt={setArchiveTarget}
          onRestore={handleRestore}
        />
      )}

      {/* 8. Details Drawer */}
      <ProductDetailsDrawer
        product={selectedProduct}
        initialTab={detailsState.tab}
        onClose={() => setDetailsState({ id: '', tab: 'overview' })}
        onEdit={(prod) => {
          setEditingProduct(prod)
          setFormOpen(true)
        }}
        onCreateTicket={onCreateTicketForProduct}
      />

      {/* 13. Add / Edit Product Drawer */}
      <ProductFormDrawer
        open={formOpen}
        editingProduct={editingProduct}
        existingProducts={products}
        allowedCategories={allowedCategories}
        onClose={() => setFormOpen(false)}
        onSave={handleSaveProduct}
      />

      {/* Archive Confirmation Modal */}
      {archiveTarget && (
        <div className="opr-drawer-layer is-center" role="dialog" aria-modal="true" aria-label="Confirm product archival">
          <button
            type="button"
            className="opr-drawer-backdrop"
            aria-label="Cancel archival"
            onClick={() => setArchiveTarget(null)}
          />
          <div className="opr-confirm-card">
            <h3>Archive this product model?</h3>
            <p>
              <strong>{archiveTarget.name} ({archiveTarget.sku})</strong> will no longer be
              available for new requests. Historical service tickets and their recorded product
              details will be preserved.
            </p>
            <div className="opr-confirm-actions">
              <button type="button" className="opr-btn-outline" onClick={() => setArchiveTarget(null)}>
                Cancel
              </button>
              <button type="button" className="opr-btn-danger" onClick={handleConfirmArchive}>
                Archive product
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
