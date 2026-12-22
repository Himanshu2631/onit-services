import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Info, MapPinHouse, Plus } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import { buildAddressPayload, sortCustomerAddresses } from '../../../utils/customerAddresses'
import AddressCard from './AddressCard'
import AddressDrawer from './AddressDrawer'
import DeleteAddressModal from './DeleteAddressModal'
import './customerAddresses.css'

export default function CustomerAddressesPage() {
  const { session, state, selectors, actions } = usePlatform()
  const toastTimerRef = useRef(null)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingAddress, setEditingAddress] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toast, setToast] = useState('')

  const rawAddresses = selectors.addressesForCustomer(session.userId)
  const addresses = useMemo(() => sortCustomerAddresses(rawAddresses), [rawAddresses])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleOpenAdd() {
    setEditingAddress(null)
    setDrawerOpen(true)
  }

  function handleOpenEdit(addr) {
    setEditingAddress(addr)
    setDrawerOpen(true)
  }

  function handleSave(draft, existing) {
    const payload = buildAddressPayload(draft, {
      ownerId: session.userId,
      editingId: existing?.id || '',
      pinCoverage: state.pincodeCoverage,
    })

    if (existing) {
      actions.updateAddress(payload)
      setDrawerOpen(false)
      setEditingAddress(null)
      showToast('Address updated successfully.')
    } else {
      actions.addAddress(payload)
      setDrawerOpen(false)
      setEditingAddress(null)
      showToast('Address saved successfully.')
    }
  }

  function handleSetDefault(addr) {
    actions.setDefaultAddress(addr.id, session.userId)
    showToast('Default address changed.')
  }

  function handleConfirmDelete(addr) {
    actions.deleteAddress(addr.id, session.userId)
    setDeleteTarget(null)
    showToast('Address removed.')
  }

  return (
    <div className="addr-page">
      {/* Page Header */}
      <header className="addr-header">
        <div className="min-w-0">
          <div className="addr-title-row">
            <h1>Saved Addresses</h1>
            {addresses.length > 0 && (
              <span className="addr-count-badge tabular-nums" aria-label={`${addresses.length} saved`}>
                {addresses.length}
              </span>
            )}
          </div>
          <p className="addr-subtitle">Manage your locations for faster service bookings.</p>
        </div>

        <button type="button" className="btn addr-add-btn" onClick={handleOpenAdd}>
          <Plus size={17} strokeWidth={2.2} aria-hidden="true" />
          <span>Add address</span>
        </button>
      </header>

      {toast && (
        <div className="addr-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Address Grid or Empty State */}
      {addresses.length === 0 ? (
        <div className="addr-empty">
          <span className="addr-empty-icon" aria-hidden="true">
            <MapPinHouse size={28} strokeWidth={1.8} />
          </span>
          <h2>Save your first address</h2>
          <p>Add your home or work address to make future bookings faster.</p>
          <button type="button" className="btn addr-add-btn" onClick={handleOpenAdd}>
            <Plus size={17} strokeWidth={2.2} aria-hidden="true" />
            <span>Add address</span>
          </button>
        </div>
      ) : (
        <div className="addr-grid">
          {addresses.map((addr) => (
            <AddressCard
              key={addr.id}
              address={addr}
              pinCoverage={state.pincodeCoverage}
              onEdit={handleOpenEdit}
              onSetDefault={handleSetDefault}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {/* Secondary Historical Snapshot Notice */}
      <p className="addr-info-note" role="note">
        <Info size={16} aria-hidden="true" />
        <span>
          Changes to saved addresses apply only to future bookings. Existing bookings keep their
          original address.
        </span>
      </p>

      {/* Right-Side Add / Edit Drawer */}
      <AddressDrawer
        open={drawerOpen}
        editingAddress={editingAddress}
        pinCoverage={state.pincodeCoverage}
        onSave={handleSave}
        onClose={() => {
          setDrawerOpen(false)
          setEditingAddress(null)
        }}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteAddressModal
        address={deleteTarget}
        pinCoverage={state.pincodeCoverage}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
