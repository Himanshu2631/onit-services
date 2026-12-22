import { ArrowRight } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import { ProductActionMenu } from './ProductCard'

export default function ProductTable({
  products = [],
  onView,
  onEdit,
  onCreateTicket,
  onArchivePrompt,
  onRestore,
}) {
  return (
    <div className="opr-table-card">
      <div className="opr-table-wrap">
        <table className="opr-table">
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col">Model / SKU</th>
              <th scope="col" className="is-num">Registered units</th>
              <th scope="col">Warranty</th>
              <th scope="col" className="is-num">Open tickets</th>
              <th scope="col" className="is-num">Completed</th>
              <th scope="col">Status</th>
              <th scope="col" className="is-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="opr-table-row" onClick={() => onView(p, 'overview')}>
                <td>
                  <div className="opr-tbl-prod">
                    <span className="opr-tbl-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={p.serviceId}
                        size={28}
                        className="opr-tbl-img"
                        fallbackClassName="opr-tbl-fallback"
                      />
                    </span>
                    <div>
                      <strong>{p.name}</strong>
                      <small>{p.categoryName}</small>
                    </div>
                  </div>
                </td>
                <td className="tabular-nums">{p.sku}</td>
                <td className="is-num tabular-nums">{p.unitCount}</td>
                <td className="tabular-nums">{p.warrantyShort}</td>
                <td className="is-num tabular-nums">
                  <strong className="opr-teal-txt">{p.openTickets}</strong>
                </td>
                <td className="is-num tabular-nums">{p.completedTickets}</td>
                <td>
                  <span className={'opr-status-badge' + (p.archived ? ' is-archived' : ' is-active')}>
                    {p.archived ? 'Archived' : 'Active'}
                  </span>
                </td>
                <td className="is-right" onClick={(e) => e.stopPropagation()}>
                  <div className="opr-tbl-actions">
                    <button
                      type="button"
                      className="opr-tbl-view-btn"
                      onClick={() => onView(p, 'overview')}
                    >
                      <span>View details</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                    <ProductActionMenu
                      product={p}
                      onView={onView}
                      onEdit={onEdit}
                      onCreateTicket={onCreateTicket}
                      onArchivePrompt={onArchivePrompt}
                      onRestore={onRestore}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
