import { Component } from 'react'
import {
  AirVent,
  Cctv,
  Droplets,
  Hammer,
  KeyRound,
  Microwave,
  Search,
  Sparkles,
  Truck,
  Wrench,
  Zap,
  Inbox,
  Loader2,
  AlertTriangle,
} from 'lucide-react'
import { Art } from '../UI'

const ICON_MAP = {
  AirVent,
  Cctv,
  Droplets,
  Hammer,
  KeyRound,
  Microwave,
  Sparkles,
  Truck,
  Wrench,
  Zap,
}

// Modular service visual renderer: supports future drop-in raster assets (assetUrl),
// existing approved 3D sprite frames (spriteIndex), and crisp vector icons (iconName).
export function ServiceGlyph({ service, size = 28 }) {
  if (service?.assetUrl) {
    return (
      <span className="service-glyph-asset">
        <img src={service.assetUrl} alt="" width={size * 2} height={size * 2} />
      </span>
    )
  }
  if (service && Number.isInteger(service.spriteIndex)) {
    return (
      <span className="service-glyph-sprite">
        <Art i={service.spriteIndex} />
      </span>
    )
  }
  const Icon = ICON_MAP[service?.iconName] || Wrench
  return (
    <span className="service-glyph-icon" aria-hidden="true">
      <Icon size={size} />
    </span>
  )
}

const STATUS_META = {
  requested: { label: 'Requested', tone: 'pending' },
  under_review: { label: 'Under review', tone: 'review' },
  assigned: { label: 'Assigned', tone: 'assigned' },
  accepted: { label: 'Accepted', tone: 'info' },
  in_progress: { label: 'In progress', tone: 'info' },
  completed: { label: 'Completed', tone: 'completed' },
  cancelled: { label: 'Cancelled', tone: 'cancelled' },
  rejected: { label: 'Rejected', tone: 'cancelled' },
  active: { label: 'Active', tone: 'completed' },
  available: { label: 'Available', tone: 'completed' },
  busy: { label: 'Busy', tone: 'pending' },
  offline: { label: 'Offline', tone: 'cancelled' },
  expired: { label: 'Expired', tone: 'cancelled' },
  open: { label: 'Open', tone: 'pending' },
  investigating: { label: 'Investigating', tone: 'review' },
  resolved: { label: 'Resolved', tone: 'completed' },
  pending: { label: 'Pending', tone: 'pending' },
  settled: { label: 'Settled', tone: 'completed' },
  issued: { label: 'Issued', tone: 'assigned' },
  paid: { label: 'Paid', tone: 'completed' },
  overdue: { label: 'Overdue', tone: 'cancelled' },
  void: { label: 'Void', tone: 'cancelled' },
  draft: { label: 'Draft', tone: 'review' },
}

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: String(status || 'Unknown'), tone: 'pending' }
  return <span className={'badge badge-' + meta.tone}>{meta.label}</span>
}

export function KpiCard({ label, value, hint, icon: Icon }) {
  return (
    <div className="kpi-card">
      <div className="kpi-card-top">
        <span className="kpi-label">{label}</span>
        {Icon && (
          <span className="kpi-icon" aria-hidden="true">
            <Icon size={17} />
          </span>
        )}
      </div>
      <strong className="kpi-value tabular-nums">{value}</strong>
      {hint && <small className="kpi-hint">{hint}</small>}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search records…', label = 'Search' }) {
  return (
    <label className="ds-search">
      <span className="sr-only">{label}</span>
      <Search size={16} aria-hidden="true" />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

export function FilterBar({ options, value, onChange, label = 'Filter records' }) {
  return (
    <div className="ds-filters" role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          className={'ds-filter-btn' + (value === opt.value ? ' is-active' : '')}
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export function DataTable({ columns, rows, emptyTitle = 'No matching records', emptyBody = 'Try adjusting your filter or create a new request.', caption }) {
  if (!rows.length) {
    return <EmptyState title={emptyTitle} body={emptyBody} />
  }
  return (
    <div className="ds-table-wrap">
      <table className="ds-table">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key} scope="col">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row.id || idx}>
              {columns.map((col) => (
                <td key={col.key} data-label={col.label}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function EmptyState({ title, body, action, icon: Icon = Inbox }) {
  return (
    <div className="ds-empty" role="status">
      <span className="ds-empty-icon" aria-hidden="true">
        <Icon size={22} />
      </span>
      <h3>{title}</h3>
      {body && <p>{body}</p>}
      {action}
    </div>
  )
}

export function LoadingState({ label = 'Loading demo data…' }) {
  return (
    <div className="ds-loading" role="status" aria-live="polite">
      <Loader2 size={20} className="ds-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="ds-skeleton-card" aria-hidden="true">
      <div className="ds-skeleton-line w-1/3" />
      <div className="ds-skeleton-line w-1/2 h-7 mt-3" />
      <div className="ds-skeleton-line w-2/3 mt-2" />
    </div>
  )
}

export function SkeletonTable({ rows = 4 }) {
  return (
    <div className="ds-table-wrap p-4 space-y-3" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }, (_, idx) => (
        <div key={idx} className="ds-skeleton-line w-full h-6" />
      ))}
    </div>
  )
}

export function NotificationItem({ title, message, read, onMarkRead }) {
  return (
    <article className={'ds-noti-item' + (read ? ' is-read' : '')}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{title}</strong>
        {!read && onMarkRead && (
          <button type="button" className="action text-sm" onClick={onMarkRead}>
            Mark read
          </button>
        )}
      </div>
      <p className="text-sm text-ink-secondary mt-1">{message}</p>
    </article>
  )
}

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="frame py-12">
          <div className="ds-empty" role="alert">
            <span className="ds-empty-icon" aria-hidden="true">
              <AlertTriangle size={22} />
            </span>
            <h2>Something went wrong</h2>
            <p>A display error occurred. Reload the page to restore your saved demo data.</p>
            <button className="btn mt-2" type="button" onClick={() => window.location.reload()}>
              Reload page
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
