import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Bell, AlertCircle, Check } from 'lucide-react'
import { areas, getServiceById, pins, serviceCatalog, slots } from '../../data/catalog'
import { resolveRoleRedirect } from '../../utils/auth'
import { usePlatform } from '../../context/AppContext'
import { DataTable, EmptyState, StatusBadge } from '../common/DashboardUI'

export function RoleGuard({ role, children }) {
  const { session, signingOut } = usePlatform()
  const location = useLocation()
  const result = resolveRoleRedirect({
    session,
    requiredRole: role,
    isSigningOut: signingOut,
  })
  if (!result.allow) {
    return (
      <Navigate
        to={result.redirectTo}
        replace
        state={!session && !signingOut ? { from: location.pathname + location.search } : null}
      />
    )
  }
  return children
}

export function ErrorNotice() {
  const { lastError, actions } = usePlatform()
  if (!lastError) return null
  return (
    <div className="info info-error flex items-center justify-between gap-3 mb-4" role="alert">
      <span className="flex items-center gap-2">
        <AlertCircle size={17} aria-hidden="true" />
        {lastError}
      </span>
      <button type="button" className="action text-sm" onClick={actions.clearError}>
        Dismiss
      </button>
    </div>
  )
}

export function CreateTicketForm({
  source,
  ownerId,
  products = [],
  sites = [],
  initialServiceId = '',
  initialPin = '',
  initialProviderId = '',
  onCreated,
}) {
  const { actions, state } = usePlatform()
  const validInitialService = serviceCatalog.some((s) => s.id === initialServiceId)
    ? initialServiceId
    : serviceCatalog[0].id
  const initialAreaIdx = pins.indexOf(initialPin)
  const [serviceId, setServiceId] = useState(validInitialService)
  const [taskIndex, setTaskIndex] = useState(0)
  const [areaIndex, setAreaIndex] = useState(
    initialAreaIdx >= 0 ? initialAreaIdx : Number.isInteger(state.area) ? state.area : 0,
  )
  const [scheduledSlot, setScheduledSlot] = useState(slots[0])
  const [siteLabel, setSiteLabel] = useState(sites[0] || '')
  const [productId, setProductId] = useState(products[0]?.id || '')
  const [description, setDescription] = useState('')
  const [feedback, setFeedback] = useState('')
  const preferredPro = initialProviderId
    ? state.serviceProviders.find((p) => p.id === initialProviderId)
    : null

  const selectedService = getServiceById(serviceId) || serviceCatalog[0]

  function handleSubmit(e) {
    e.preventDefault()
    const payload = {
      ownerId,
      serviceId,
      taskIndex,
      areaIndex,
      pincode: pins[areaIndex],
      siteLabel: siteLabel.trim() || areas[areaIndex],
      productId: productId || null,
      scheduledDate: 'Tomorrow',
      scheduledSlot,
      description:
        description.trim() ||
        `${selectedService.name} request${preferredPro ? ' (preferred: ' + preferredPro.name + ')' : ''}`,
      originalProviderId: preferredPro?.id || null,
      type: source === 'oem' ? 1 : 0,
    }
    if (source === 'client') actions.createClientTicket(payload)
    else if (source === 'oem') actions.createOemTicket(payload)
    else actions.createBooking(payload)

    setDescription('')
    setFeedback('Created in shared prototype state.')
    if (onCreated) onCreated()
  }

  return (
    <form className="box" onSubmit={handleSubmit}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3>
          {source === 'client'
            ? 'Create corporate ticket'
            : source === 'oem'
              ? 'Create OEM warranty ticket'
              : 'Create demo booking'}
        </h3>
        {preferredPro && (
          <span className="badge badge-assigned">Preferred: {preferredPro.name}</span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-bold">
          Service category
          <select
            className="ds-select"
            value={serviceId}
            onChange={(e) => {
              setServiceId(e.target.value)
              setTaskIndex(0)
            }}
          >
            {serviceCatalog.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-bold">
          Task
          <select
            className="ds-select"
            value={taskIndex}
            onChange={(e) => setTaskIndex(Number(e.target.value))}
          >
            {selectedService.tasks.map((t, idx) => (
              <option key={t.id} value={idx}>
                {t.name} (₹{t.price})
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-bold">
          Area / PIN
          <select
            className="ds-select"
            value={areaIndex}
            onChange={(e) => setAreaIndex(Number(e.target.value))}
          >
            {areas.map((a, idx) => (
              <option key={a} value={idx}>
                {a} ({pins[idx]})
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-1 text-sm font-bold">
          Preferred slot
          <select
            className="ds-select"
            value={scheduledSlot}
            onChange={(e) => setScheduledSlot(e.target.value)}
          >
            {slots.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        {sites.length > 0 && (
          <label className="grid gap-1 text-sm font-bold">
            Site
            <select
              className="ds-select"
              value={siteLabel}
              onChange={(e) => setSiteLabel(e.target.value)}
            >
              {sites.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}

        {products.length > 0 && (
          <label className="grid gap-1 text-sm font-bold">
            Product
            <select
              className="ds-select"
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <label className="grid gap-1 text-sm font-bold">
        Issue description
        <textarea
          rows="2"
          value={description}
          maxLength={250}
          placeholder="Briefly describe the issue…"
          onChange={(e) => {
            setDescription(e.target.value)
            if (feedback) setFeedback('')
          }}
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="submit" className="btn">
          Submit request
        </button>
        {feedback && (
          <span className="text-sm font-bold text-success-fg inline-flex items-center gap-1" role="status">
            <Check size={15} aria-hidden="true" />
            {feedback}
          </span>
        )}
      </div>
    </form>
  )
}

export function NotificationsView({ session }) {
  const { selectors, actions } = usePlatform()
  const items = selectors.notificationsForSession(session)
  const unread = items.filter((n) => !n.read).length

  if (!items.length) {
    return (
      <EmptyState
        icon={Bell}
        title="No notifications yet"
        body="Updates from bookings, assignments and completions appear here."
      />
    )
  }

  return (
    <div className="stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Notifications ({unread} unread)</h2>
        {unread > 0 && (
          <button
            type="button"
            className="outline-btn"
            onClick={() => actions.markAllNotificationsRead(session.role, session.userId)}
          >
            Mark all read
          </button>
        )}
      </div>
      {items.map((n) => (
        <article key={n.id} className={'box ' + (n.read ? 'saved' : '')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>{n.title}</strong>
            <div className="flex items-center gap-2">
              {!n.read && <span className="badge badge-assigned">Unread</span>}
              {!n.read && (
                <button
                  type="button"
                  className="action text-sm"
                  onClick={() => actions.markNotificationRead(n.id, true)}
                >
                  Mark read
                </button>
              )}
            </div>
          </div>
          <p className="text-sm text-ink-secondary">{n.message}</p>
        </article>
      ))}
    </div>
  )
}

export function WarrantiesTable({ warranties, jobs }) {
  const columns = [
    { key: 'id', label: 'Warranty ID' },
    {
      key: 'jobId',
      label: 'Job Ref',
      render: (w) => jobs.find((j) => j.id === w.jobId)?.ref || w.jobId,
    },
    {
      key: 'serviceId',
      label: 'Service',
      render: (w) => getServiceById(w.serviceId)?.name || w.serviceId,
    },
    { key: 'windowDays', label: 'Window', render: (w) => `${w.windowDays} days` },
    {
      key: 'expiresAt',
      label: 'Valid Until',
      render: (w) =>
        new Date(w.expiresAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
    },
    { key: 'status', label: 'Status', render: (w) => <StatusBadge status={w.status} /> },
  ]
  return (
    <DataTable
      caption="Warranty records"
      columns={columns}
      rows={warranties}
      emptyTitle="No warranty records"
      emptyBody="Completed eligible jobs automatically register a sample warranty window here."
    />
  )
}

export function InvoicesTable({ invoices, jobs }) {
  const columns = [
    { key: 'id', label: 'Invoice ID' },
    {
      key: 'jobId',
      label: 'Job Ref',
      render: (inv) => jobs.find((j) => j.id === inv.jobId)?.ref || inv.jobId,
    },
    { key: 'total', label: 'Total', render: (inv) => `₹${inv.total}` },
    { key: 'advancePaid', label: 'Advance', render: (inv) => `₹${inv.advancePaid}` },
    { key: 'balanceDue', label: 'Balance', render: (inv) => `₹${inv.balanceDue}` },
    { key: 'status', label: 'Status', render: (inv) => <StatusBadge status={inv.status} /> },
  ]
  return (
    <DataTable
      caption="Invoices"
      columns={columns}
      rows={invoices}
      emptyTitle="No invoices yet"
      emptyBody="Invoices are generated from completed bookings and tickets."
    />
  )
}

export function ComplaintsPanel({ session, jobs, initialJobId = '' }) {
  const { selectors, actions } = usePlatform()
  const complaints = selectors.complaintsForSession(session)
  const resolvedInitialJobId =
    initialJobId && jobs.some((j) => j.id === initialJobId)
      ? initialJobId
      : jobs[0]?.id || ''
  const [jobId, setJobId] = useState(resolvedInitialJobId)
  const [category, setCategory] = useState('Service quality')
  const [description, setDescription] = useState('')

  function submit(e) {
    e.preventDefault()
    if (!jobId || !description.trim()) return
    actions.raiseComplaint({
      jobId,
      raisedByRole: session.role,
      raisedById: session.userId,
      category,
      description,
    })
    setDescription('')
  }

  return (
    <div className="stack">
      {jobs.length > 0 && (
        <form className="box" onSubmit={submit}>
          <h3>Raise a complaint</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-bold">
              Related job
              <select
                className="ds-select"
                value={jobId}
                onChange={(e) => setJobId(e.target.value)}
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.ref} — {j.taskLabel}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-bold">
              Category
              <select
                className="ds-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="Service quality">Service quality</option>
                <option value="Follow-up check">Follow-up check</option>
                <option value="Billing question">Billing question</option>
                <option value="Scheduling delay">Scheduling delay</option>
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-sm font-bold">
            Details
            <textarea
              rows="2"
              value={description}
              maxLength={300}
              placeholder="Describe the issue…"
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <button type="submit" className="btn self-start" disabled={!description.trim()}>
            Submit complaint
          </button>
        </form>
      )}

      <DataTable
        caption="Complaints"
        columns={[
          { key: 'id', label: 'ID' },
          {
            key: 'jobId',
            label: 'Job Ref',
            render: (c) => jobs.find((j) => j.id === c.jobId)?.ref || c.jobId,
          },
          { key: 'category', label: 'Category' },
          { key: 'description', label: 'Details' },
          { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} /> },
        ]}
        rows={complaints}
        emptyTitle="No complaints raised"
        emptyBody="Any service or billing complaints you raise will appear here."
      />
    </div>
  )
}
