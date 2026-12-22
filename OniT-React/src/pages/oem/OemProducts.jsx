import { useState } from 'react'
import { Archive, Plus, RotateCcw, X } from 'lucide-react'
import { getServiceById, serviceCatalog } from '../../data/catalog'
import { usePlatform } from '../../context/AppContext'
import { SearchInput, StatusBadge } from '../../components/common/DashboardUI'

export default function OemProducts({ oemId, products, units, jobs, onCreateTicketForProduct }) {
  const { actions } = usePlatform()
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [editingId, setEditingId] = useState('')
  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [serviceId, setServiceId] = useState('ac-services')
  const [warrantyMonths, setWarrantyMonths] = useState(12)
  const [error, setError] = useState('')
  const [selectedProdId, setSelectedProdId] = useState('')

  const visible = products.filter((p) => {
    if (catFilter !== 'all' && p.serviceId !== catFilter) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
  })

  const selectedProduct = products.find((p) => p.id === selectedProdId) || null

  function handleSave(e) {
    e.preventDefault()
    if (!name.trim() || !sku.trim()) {
      setError('Enter product name and model/SKU.')
      return
    }
    if (editingId) {
      actions.updateOemProduct({ id: editingId, name, sku, warrantyMonths })
    } else {
      actions.addOemProduct({ oemId, name, sku, serviceId, warrantyMonths })
    }
    setEditingId('')
    setName('')
    setSku('')
    setWarrantyMonths(12)
    setError('')
  }

  return (
    <div className="b2b-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Products</h1>
          <small>Historical tickets retain their product snapshot when models are edited or archived.</small>
        </div>
        <div className="flex flex-wrap gap-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Search model or SKU…" />
          <select className="ds-select min-h-[42px]" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
            <option value="all">All categories</option>
            {serviceCatalog.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form className="box" onSubmit={handleSave} noValidate>
        <h3>{editingId ? 'Edit product model' : 'Add product model'}</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-sm font-bold">
            Product name
            <input className="ds-select" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Breezeline Air Purifier" />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Model / SKU
            <input className="ds-select" value={sku} onChange={(e) => setSku(e.target.value)} placeholder="e.g. BL-AP-200" />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Category
            <select className="ds-select" value={serviceId} disabled={Boolean(editingId)} onChange={(e) => setServiceId(e.target.value)}>
              {serviceCatalog.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Warranty (months)
            <input type="number" min="0" className="ds-select tabular-nums" value={warrantyMonths} onChange={(e) => setWarrantyMonths(e.target.value)} />
          </label>
        </div>
        {error && <p className="text-xs font-bold text-error-fg">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn b2b-action-btn">
            {editingId ? 'Update product' : 'Add product'}
          </button>
          {editingId && (
            <button type="button" className="outline-btn b2b-action-btn" onClick={() => { setEditingId(''); setName(''); setSku('') }}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="ds-table-wrap">
        <table className="ds-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Model / SKU</th>
              <th>Category</th>
              <th>Units</th>
              <th>Warranty</th>
              <th>Open</th>
              <th>Completed</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((p) => {
              const pUnits = units.filter((u) => u.productId === p.id)
              const pJobs = jobs.filter((j) => j.productId === p.id)
              const openCount = pJobs.filter((j) => !['completed', 'cancelled'].includes(j.status)).length
              const doneCount = pJobs.filter((j) => j.status === 'completed').length
              return (
                <tr key={p.id}>
                  <td className="font-bold">{p.name}</td>
                  <td className="tabular-nums">{p.sku}</td>
                  <td>{getServiceById(p.serviceId)?.name || p.serviceId}</td>
                  <td className="tabular-nums">{pUnits.length}</td>
                  <td className="tabular-nums">{p.warrantyMonths} mo</td>
                  <td className="tabular-nums">{openCount}</td>
                  <td className="tabular-nums">{doneCount}</td>
                  <td><StatusBadge status={p.archived ? 'cancelled' : 'active'} /></td>
                  <td>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button type="button" className="action" onClick={() => setSelectedProdId(p.id)}>Details</button>
                      {!p.archived && (
                        <button type="button" className="action" onClick={() => { setEditingId(p.id); setName(p.name); setSku(p.sku); setServiceId(p.serviceId); setWarrantyMonths(p.warrantyMonths) }}>
                          Edit
                        </button>
                      )}
                      <button type="button" className="inline-flex items-center gap-1 font-bold text-muted hover:text-ink" onClick={() => actions.archiveOemProduct(p.id, !p.archived)}>
                        {p.archived ? <><RotateCcw size={12} /> Restore</> : <><Archive size={12} /> Archive</>}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {selectedProduct && (
        <div className="pro-drawer-layer" role="dialog" aria-modal="true" aria-label="Product details">
          <button type="button" className="pro-drawer-backdrop" onClick={() => setSelectedProdId('')} />
          <aside className="pro-drawer-panel b2b-drawer">
            <div className="pro-drawer-head">
              <div>
                <h2 className="text-lg">{selectedProduct.name}</h2>
                <small>{selectedProduct.sku} · {selectedProduct.warrantyMonths} mo warranty</small>
              </div>
              <button type="button" className="close" aria-label="Close" onClick={() => setSelectedProdId('')}>
                <X size={18} />
              </button>
            </div>
            <div className="pro-drawer-body">
              {!selectedProduct.archived && (
                <button type="button" className="btn w-fit" onClick={() => { setSelectedProdId(''); onCreateTicketForProduct(selectedProduct.id) }}>
                  <Plus size={15} /> Create service ticket
                </button>
              )}
              <div className="box">
                <strong className="text-sm">Registered units ({units.filter((u) => u.productId === selectedProduct.id).length})</strong>
                {units.filter((u) => u.productId === selectedProduct.id).map((u) => (
                  <div key={u.id} className="text-xs pt-2 border-t border-line first:border-0">
                    <strong className="tabular-nums">{u.serialNumber}</strong>
                    <span className="block text-muted">Purchased: {u.purchaseDate} · {u.customerLabel} ({u.pincode})</span>
                  </div>
                ))}
              </div>
              <div className="box">
                <strong className="text-sm">Service history ({jobs.filter((j) => j.productId === selectedProduct.id).length})</strong>
                {jobs.filter((j) => j.productId === selectedProduct.id).map((j) => (
                  <div key={j.id} className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-line first:border-0">
                    <span><strong>#{j.ref}</strong> · {j.serviceType || 'Repair'}</span>
                    <StatusBadge status={j.status} />
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
