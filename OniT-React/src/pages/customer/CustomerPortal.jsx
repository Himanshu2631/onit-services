import { useState } from 'react'
import { Link, Route, Routes, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Info,
  Mail,
  MapPin,
  Phone,
  UserRound,
} from 'lucide-react'
import CustomerLayout from '../../components/layout/CustomerLayout'
import CustomerOverview from '../../components/customer/overview/CustomerOverview'
import CustomerNotificationsView from './CustomerNotificationsView'
import CustomerBookingsView from './CustomerBookingsView'
import CustomerReviewsView from './CustomerReviewsView'
import CustomerAddressesPage from '../../components/customer/addresses/CustomerAddressesPage'
import CustomerSupportPage from '../../components/customer/support/CustomerSupportPage'
import ActiveTrackingCard from '../../components/customer/ActiveTrackingCard'
import DashboardProfileBanner from '../../components/common/DashboardProfileBanner'
import {
  ErrorNotice,
  RoleGuard,
} from '../../components/dashboard/PortalShared'
import { EmptyState } from '../../components/common/DashboardUI'
import { usePlatform } from '../../context/AppContext'
import { areas } from '../../data/catalog'
import { ROLE_IDS } from '../../data/roles'
import { formatIndianMobile, validateIndianMobile } from '../../utils/auth'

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
  const [searchParams] = useSearchParams()
  const initialJobId = searchParams.get('jobId') || ''
  const initialStatus = searchParams.get('status') || ''
  return <CustomerSupportPage initialJobId={initialJobId} initialStatus={initialStatus} />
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
  const mobileErr = validateIndianMobile(phone)
  if (mobileErr) errs.phone = mobileErr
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
  const savedAddressCount = savedAddresses.length
  const defaultAreaName =
    defaultAddress && Number.isInteger(defaultAddress.areaIndex)
      ? areas[defaultAddress.areaIndex] || ''
      : ''
  const defaultPincode = defaultAddress?.pincode ? String(defaultAddress.pincode).trim() : ''
  const locationLabel =
    defaultAreaName && defaultPincode
      ? `${defaultAreaName} · ${defaultPincode}`
      : defaultAreaName || (defaultPincode ? `PIN ${defaultPincode}` : '')
  const addressCountLabel =
    savedAddressCount > 0
      ? `${savedAddressCount} saved ${savedAddressCount === 1 ? 'address' : 'addresses'}`
      : ''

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
      phone: formatIndianMobile(phone),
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

      <DashboardProfileBanner
        ariaLabel="Customer identity"
        name={customer?.name || 'Customer'}
        initials={initials}
        badge="Demo account"
        roleLabel="Customer"
        metaItems={addressCountLabel ? [addressCountLabel] : []}
        locationLabel={locationLabel}
        showEdit={!editing}
        onEdit={startEditing}
      />

      {saved && (
        <div className="prof-saved-banner" role="status">
          <CheckCircle2 size={17} className="shrink-0" aria-hidden="true" />
          <span>Your profile changes have been saved locally in this browser.</span>
        </div>
      )}

      <div className="prof-layout-grid">
        {/* Left column (~65%) — Personal information */}
        <div className="prof-col-main">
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
                  <dd className="prof-info-val tabular-nums">
                    {formatIndianMobile(customer?.phone) || customer?.phone || '—'}
                  </dd>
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
          <Route path="addresses" element={<CustomerAddressesPage />} />
          <Route path="support" element={<CustomerSupportView />} />
          <Route path="complaints" element={<CustomerSupportView />} />
          <Route path="notifications" element={<CustomerNotificationsView />} />
          <Route path="profile" element={<CustomerProfileView />} />
          <Route path="*" element={<CustomerOverview />} />
        </Routes>
      </CustomerLayout>
    </RoleGuard>
  )
}
