import { useState } from 'react'
import { Link, Route, Routes, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Info,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
  UserRound,
} from 'lucide-react'
import CustomerLayout from '../../components/layout/CustomerLayout'
import CustomerOverview from '../../components/customer/overview/CustomerOverview'
import CustomerNotificationsView from './CustomerNotificationsView'
import CustomerBookingsView from './CustomerBookingsView'
import CustomerReviewsView from './CustomerReviewsView'
import ActiveTrackingCard from '../../components/customer/ActiveTrackingCard'
import {
  ComplaintsPanel,
  ErrorNotice,
  RoleGuard,
} from '../../components/dashboard/PortalShared'
import { EmptyState } from '../../components/common/DashboardUI'
import { usePlatform } from '../../context/AppContext'
import { areas, pins } from '../../data/catalog'
import { ROLE_IDS } from '../../data/roles'

function CustomerTrackView() {
  const { jobId } = useParams()
  const { session, selectors, actions, open } = usePlatform()
  const jobs = selectors.jobsForSession(session)
  const selected = jobs.find((j) => j.id === jobId) || jobs[0] || null

  if (!selected) {
    return (
      <EmptyState
        title="No bookings to track"
        body="Create a service booking to follow its real-time status timeline."
        action={
          <button type="button" className="btn mt-2" onClick={() => open('booking')}>
            Book a Service
          </button>
        }
      />
    )
  }

  return (
    <div className="cust-stack">
      <h1>Track Service</h1>
      {jobs.length > 1 && (
        <div className="ds-filters" role="group" aria-label="Choose booking to track">
          {jobs.slice(0, 6).map((j) => (
            <Link
              key={j.id}
              to={'/customer/track/' + j.id}
              className={'ds-filter-btn inline-flex items-center' + (j.id === selected.id ? ' is-active' : '')}
            >
              #{j.ref}
            </Link>
          ))}
        </div>
      )}
      <ActiveTrackingCard
        job={selected}
        onCancel={
          !['completed', 'cancelled'].includes(selected.status)
            ? (j) => actions.cancelBooking(j.id, 'Cancelled from tracking view')
            : undefined
        }
        onRepeat={
          selected.status === 'completed'
            ? (j) => open('booking', { previous: j, q: 'Same issue after my last visit' })
            : undefined
        }
      />
    </div>
  )
}

function CustomerSupportView() {
  const { session, selectors } = usePlatform()
  const [searchParams] = useSearchParams()
  const initialJobId = searchParams.get('jobId') || ''
  return (
    <div className="cust-stack">
      <div>
        <h1>Support &amp; Complaints</h1>
        <p className="text-sm text-muted mt-1">
          Raise a complaint linked to any booking, request repeat-service help or contact OniT
          support directly.
        </p>
      </div>
      <ComplaintsPanel
        session={session}
        jobs={selectors.jobsForSession(session)}
        initialJobId={initialJobId}
      />
    </div>
  )
}

function CustomerAddressesView() {
  const { session, selectors, actions } = usePlatform()
  const addresses = selectors.addressesForCustomer(session.userId)
  const [editingId, setEditingId] = useState('')
  const [label, setLabel] = useState('Home')
  const [addressLine, setAddressLine] = useState('')
  const [pincode, setPincode] = useState('201014')
  const [error, setError] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState('')

  function startEdit(addr) {
    setEditingId(addr.id)
    setLabel(addr.label)
    setAddressLine(addr.addressLine)
    setPincode(addr.pincode)
    setError('')
  }

  function handleSave(e) {
    e.preventDefault()
    if (!addressLine.trim() || !/^\d{6}$/.test(pincode)) {
      setError('Enter a full address and a 6-digit PIN code.')
      return
    }
    const areaIndex = Math.max(0, pins.indexOf(pincode))
    if (editingId) {
      actions.updateAddress({ id: editingId, label, addressLine, pincode, areaIndex })
    } else {
      actions.addAddress({
        ownerId: session.userId,
        label,
        addressLine,
        pincode,
        areaIndex,
        isDefault: addresses.length === 0,
      })
    }
    setEditingId('')
    setAddressLine('')
    setPincode('201014')
    setLabel('Home')
    setError('')
  }

  return (
    <div className="cust-stack">
      <div>
        <h1>Saved Addresses</h1>
        <p className="text-sm text-muted mt-1">
          Changes apply to future bookings only. Existing bookings keep their original address.
        </p>
      </div>

      <form className="box" onSubmit={handleSave} noValidate>
        <h3>{editingId ? 'Edit address' : 'Add new address'}</h3>
        <div className="grid gap-3 sm:grid-cols-[140px_140px_1fr]">
          <label className="grid gap-1 text-sm font-bold">
            Label
            <select className="ds-select" value={label} onChange={(e) => setLabel(e.target.value)}>
              <option value="Home">Home</option>
              <option value="Work">Work</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold">
            PIN code
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="ds-select tabular-nums"
              value={pincode}
              onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Address
            <input
              type="text"
              className="ds-select"
              placeholder="House/Flat, building, locality"
              value={addressLine}
              onChange={(e) => setAddressLine(e.target.value)}
            />
          </label>
        </div>
        {error && (
          <p className="text-xs font-bold text-error-fg" role="alert">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          <button type="submit" className="btn">
            {editingId ? 'Update address' : 'Save address'}
          </button>
          {editingId && (
            <button
              type="button"
              className="outline-btn"
              onClick={() => {
                setEditingId('')
                setAddressLine('')
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="grid gap-3 md:grid-cols-2">
        {addresses.map((addr) => (
          <article key={addr.id} className="box">
            <div className="flex items-center justify-between gap-2">
              <strong className="inline-flex items-center gap-1.5">
                <MapPin size={15} className="text-brand" aria-hidden="true" />
                {addr.label}
              </strong>
              {addr.isDefault && <span className="badge badge-completed">Default</span>}
            </div>
            <p className="text-sm text-ink-secondary">{addr.addressLine}</p>
            <small className="tabular-nums">
              {areas[addr.areaIndex] || 'NCR'} · {addr.pincode}
            </small>

            {confirmDeleteId === addr.id ? (
              <div className="info info-error flex items-center justify-between gap-2 text-xs mt-1">
                <span>Delete this address?</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="danger-btn py-1 px-2.5 min-h-[32px] text-xs"
                    onClick={() => {
                      actions.deleteAddress(addr.id, session.userId)
                      setConfirmDeleteId('')
                    }}
                  >
                    Delete
                  </button>
                  <button
                    type="button"
                    className="outline-btn py-1 px-2.5 min-h-[32px] text-xs"
                    onClick={() => setConfirmDeleteId('')}
                  >
                    Keep
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-line text-sm">
                {!addr.isDefault && (
                  <button
                    type="button"
                    className="action text-xs"
                    onClick={() => actions.setDefaultAddress(addr.id, session.userId)}
                  >
                    Set default
                  </button>
                )}
                <button type="button" className="action text-xs" onClick={() => startEdit(addr)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="text-xs font-bold text-error-fg inline-flex items-center gap-1 ml-auto"
                  onClick={() => setConfirmDeleteId(addr.id)}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Delete
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}

function getInitials(fullName) {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function validateProfileFields({ name, phone, email }) {
  const errs = {}
  const cleanName = String(name || '').trim()
  if (cleanName.length < 2) errs.name = 'Enter your full name (at least 2 characters).'
  const phoneDigits = String(phone || '').replace(/\D/g, '')
  if (phoneDigits.length < 10) errs.phone = 'Enter a valid 10-digit mobile number.'
  const cleanEmail = String(email || '').trim()
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errs.email = 'Enter a valid email address.'
  }
  return errs
}

function CustomerProfileView() {
  const { session, state, selectors, actions } = usePlatform()
  const customer = state.customers.find((c) => c.id === session.userId) || state.customers[0]
  const savedAddresses = selectors.addressesForCustomer(customer.id)
  const defaultAddress =
    savedAddresses.find((a) => a.isDefault) || savedAddresses[0] || null

  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(customer?.name || '')
  const [phone, setPhone] = useState(customer?.phone || '')
  const [email, setEmail] = useState(customer?.email || '')
  const [errors, setErrors] = useState({})
  const [saved, setSaved] = useState(false)

  const displayName = editing ? name : (customer?.name || '')
  const initials = getInitials(displayName || customer?.name)

  const isDirty =
    name.trim() !== (customer?.name || '').trim() ||
    phone.trim() !== (customer?.phone || '').trim() ||
    email.trim() !== (customer?.email || '').trim()

  function startEditing() {
    setName(customer?.name || '')
    setPhone(customer?.phone || '')
    setEmail(customer?.email || '')
    setErrors({})
    setSaved(false)
    setEditing(true)
  }

  function handleCancel() {
    setName(customer?.name || '')
    setPhone(customer?.phone || '')
    setEmail(customer?.email || '')
    setErrors({})
    setEditing(false)
  }

  function handleSave(e) {
    e.preventDefault()
    if (!isDirty) return
    const nextErrors = validateProfileFields({ name, phone, email })
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    setErrors({})
    actions.updateCustomerProfile({
      customerId: customer.id,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      address: customer?.address || '',
    })
    setEditing(false)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 3500)
  }

  return (
    <div className="cust-stack">
      <div className="prof-page-head">
        <div>
          <h1>My Profile</h1>
          <p className="text-sm text-muted mt-1">
            Review your contact information and default service address.
          </p>
        </div>
      </div>

      <div className="prof-layout-grid">
        {/* Left column (~65%) — Identity header + Personal information */}
        <div className="prof-col-main">
          <section className="prof-hero-card" aria-label="Customer identity">
            <div className="prof-hero-identity">
              <div className="prof-avatar" aria-hidden="true">
                {initials}
              </div>
              <div className="min-w-0">
                <h2 className="prof-hero-name">{customer?.name || 'Customer'}</h2>
                <p className="prof-hero-label">Customer account · Demo</p>
              </div>
            </div>
            {!editing && (
              <button
                type="button"
                className="outline-btn prof-edit-btn"
                onClick={startEditing}
              >
                <Pencil size={15} aria-hidden="true" />
                Edit Profile
              </button>
            )}
          </section>

          {saved && (
            <div className="prof-saved-banner" role="status">
              <CheckCircle2 size={17} className="shrink-0" aria-hidden="true" />
              <span>Your profile changes have been saved locally in this browser.</span>
            </div>
          )}

          <section className="prof-card" aria-labelledby="personal-info-heading">
            <div className="prof-card-head">
              <div>
                <h2 id="personal-info-heading" className="prof-card-title">
                  Personal information
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  {editing
                    ? 'Update your details below and save to apply changes.'
                    : 'Used to prefill booking requests and service updates.'}
                </p>
              </div>
            </div>

            {!editing ? (
              <dl className="prof-info-list">
                <div className="prof-info-row">
                  <dt className="prof-info-label">
                    <UserRound size={15} className="text-brand" aria-hidden="true" />
                    <span>Full name</span>
                  </dt>
                  <dd className="prof-info-val">{customer?.name || '—'}</dd>
                </div>
                <div className="prof-info-row">
                  <dt className="prof-info-label">
                    <Phone size={15} className="text-brand" aria-hidden="true" />
                    <span>Mobile number</span>
                  </dt>
                  <dd className="prof-info-val tabular-nums">{customer?.phone || '—'}</dd>
                </div>
                <div className="prof-info-row">
                  <dt className="prof-info-label">
                    <Mail size={15} className="text-brand" aria-hidden="true" />
                    <span>Email address</span>
                  </dt>
                  <dd className="prof-info-val break-words">{customer?.email || '—'}</dd>
                </div>
              </dl>
            ) : (
              <form className="prof-form" onSubmit={handleSave} noValidate>
                <div className="prof-field-grid">
                  <label className="prof-field">
                    <span className="prof-field-label">Full name</span>
                    <input
                      type="text"
                      className={'ds-select prof-input' + (errors.name ? ' is-invalid' : '')}
                      maxLength={80}
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        if (errors.name) setErrors((prev) => ({ ...prev, name: '' }))
                      }}
                    />
                    {errors.name && (
                      <small className="prof-field-error" role="alert">
                        {errors.name}
                      </small>
                    )}
                  </label>

                  <label className="prof-field">
                    <span className="prof-field-label">Mobile number</span>
                    <input
                      type="tel"
                      className={'ds-select prof-input tabular-nums' + (errors.phone ? ' is-invalid' : '')}
                      maxLength={20}
                      autoComplete="tel"
                      aria-invalid={Boolean(errors.phone)}
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value)
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }))
                      }}
                    />
                    {errors.phone && (
                      <small className="prof-field-error" role="alert">
                        {errors.phone}
                      </small>
                    )}
                  </label>
                </div>

                <label className="prof-field">
                  <span className="prof-field-label">Email address</span>
                  <input
                    type="email"
                    className={'ds-select prof-input' + (errors.email ? ' is-invalid' : '')}
                    maxLength={120}
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email)}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (errors.email) setErrors((prev) => ({ ...prev, email: '' }))
                    }}
                  />
                  {errors.email && (
                    <small className="prof-field-error" role="alert">
                      {errors.email}
                    </small>
                  )}
                </label>

                <div className="prof-form-actions">
                  <button
                    type="submit"
                    className="btn prof-save-btn"
                    disabled={!isDirty}
                  >
                    Save Changes
                  </button>
                  <button
                    type="button"
                    className="outline-btn prof-cancel-btn"
                    onClick={handleCancel}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>

        {/* Right column (~35%) — Default address + Local storage disclosure */}
        <aside className="prof-col-side" aria-label="Default address and storage info">
          <section className="prof-card">
            <div className="prof-card-head">
              <h2 className="prof-card-title inline-flex items-center gap-2">
                <MapPin size={18} className="text-brand shrink-0" aria-hidden="true" />
                Default address
              </h2>
              {defaultAddress && (
                <span className="badge badge-completed">{defaultAddress.label}</span>
              )}
            </div>

            {defaultAddress ? (
              <div className="prof-address-body">
                <p className="text-sm text-ink leading-relaxed break-words">
                  {defaultAddress.addressLine}
                </p>
                <p className="text-xs font-bold text-muted mt-2 tabular-nums">
                  {areas[defaultAddress.areaIndex] || 'NCR'} · PIN {defaultAddress.pincode}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted">
                No saved address yet. Add one to speed up future bookings.
              </p>
            )}

            <Link
              to="/customer/addresses"
              className="outline-btn prof-manage-btn"
            >
              <span>Manage addresses</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </section>

          <div className="prof-storage-note" role="note">
            <Info size={16} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-muted leading-relaxed">
              This is a frontend prototype. Profile edits stay in your browser&apos;s local
              storage — please use fictional demo details only.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default function CustomerPortal() {
  const { session, selectors } = usePlatform()
  return (
    <RoleGuard role={ROLE_IDS.CUSTOMER}>
      <CustomerLayout>
        <ErrorNotice />
        <Routes>
          <Route index element={<CustomerOverview />} />
          <Route path="bookings" element={<CustomerBookingsView />} />
          <Route path="track" element={<CustomerTrackView />} />
          <Route path="track/:jobId" element={<CustomerTrackView />} />
          <Route path="reviews" element={<CustomerReviewsView />} />
          <Route path="addresses" element={<CustomerAddressesView />} />
          <Route path="support" element={<CustomerSupportView />} />
          <Route
            path="complaints"
            element={<ComplaintsPanel session={session} jobs={selectors.jobsForSession(session)} />}
          />
          <Route path="notifications" element={<CustomerNotificationsView />} />
          <Route path="profile" element={<CustomerProfileView />} />
          <Route path="*" element={<CustomerOverview />} />
        </Routes>
      </CustomerLayout>
    </RoleGuard>
  )
}
