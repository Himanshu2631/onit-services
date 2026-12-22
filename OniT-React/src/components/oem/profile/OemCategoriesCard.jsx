import { Link } from 'react-router-dom'
import { ArrowRight, ChevronRight, Layers } from 'lucide-react'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function OemCategoriesCard({ categories = [] }) {
  return (
    <section className="omp-card" aria-labelledby="omp-cats-heading">
      <div className="omp-card-head">
        <div className="omp-card-title-wrap">
          <span className="omp-card-icon" aria-hidden="true">
            <Layers size={18} strokeWidth={2} />
          </span>
          <h2 id="omp-cats-heading" className="omp-card-title">
            Product categories
          </h2>
          <span className="omp-count-pill tabular-nums">{categories.length}</span>
        </div>
      </div>

      {categories.length === 0 ? (
        <p className="omp-muted-note">No product categories registered yet.</p>
      ) : (
        <div className="omp-cat-list">
          {categories.map((cat) => (
            <Link key={cat.serviceId} to="/oem/products" className="omp-cat-row">
              <span className="omp-cat-thumb" aria-hidden="true">
                <ServiceThumbnail
                  serviceId={cat.serviceId}
                  size={30}
                  className="omp-cat-img"
                  fallbackClassName="omp-cat-fallback"
                />
              </span>
              <span className="omp-cat-body">
                <strong>{cat.name}</strong>
                <small className="tabular-nums">
                  {cat.modelCount} registered {cat.modelCount === 1 ? 'model' : 'models'}
                </small>
              </span>
              <ChevronRight size={16} className="omp-cat-chev" aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}

      <div className="omp-cats-foot">
        <Link to="/oem/products" className="omp-manage-link">
          <span>Manage products</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
