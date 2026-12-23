import { useEffect, useMemo, useState } from 'react'
import { Route, Routes, useNavigate } from 'react-router-dom'
import ClientLayout from '../../components/layout/ClientLayout'
import NewRequestModal from '../../components/client/NewRequestModal'
import ClientProfilePage from '../../components/client/profile/ClientProfilePage'
import CorporateReportsPage from '../../components/client/reports/CorporateReportsPage'
import CorporateComplaintsPage from '../../components/client/complaints/CorporateComplaintsPage'
import CorporateDirectoryPage from '../../components/client/directory/CorporateDirectoryPage'
import CorporateCoveragePage from '../../components/client/coverage/CorporateCoveragePage'
import CorporateInvoicesPage from '../../components/client/invoices/CorporateInvoicesPage'
import {
  ErrorNotice,
  NotificationsView,
  RoleGuard,
} from '../../components/dashboard/PortalShared'
import { usePlatform } from '../../context/AppContext'
import { ROLE_IDS } from '../../data/roles'
import ClientOverview from './ClientOverview'
import ClientRequests from './ClientRequests'
import ClientBulkBooking from './ClientBulkBooking'

export default function ClientPortal() {
  const { session, state, selectors } = usePlatform()
  const navigate = useNavigate()
  const [selectedSiteId, setSelectedSiteId] = useState('all')
  const [newRequestOpen, setNewRequestOpen] = useState(false)
  const [modalSiteId, setModalSiteId] = useState('')
  const [modalCustomer, setModalCustomer] = useState(null)
  const [modalPincode, setModalPincode] = useState('')
  const [modalServiceId, setModalServiceId] = useState('')
  const [modalKey, setModalKey] = useState(0)

  const isClientSession = session?.role === ROLE_IDS.CLIENT
  const clientId = isClientSession ? session.userId : state.corporateClients[0].id
  const client = state.corporateClients.find((c) => c.id === clientId) || state.corporateClients[0]
  const sites = selectors.sitesForClient(clientId)
  const customers = selectors.customersForClient(clientId)

  function openNewRequest({ siteId = '', customer = null, pincode = '', serviceId = '' } = {}) {
    setModalSiteId(siteId || (selectedSiteId !== 'all' && !pincode ? selectedSiteId : ''))
    setModalCustomer(customer || null)
    setModalPincode(pincode || '')
    setModalServiceId(serviceId || '')
    setModalKey((k) => k + 1)
    setNewRequestOpen(true)
  }
  const allClientJobs = selectors.jobsForSession(session)
  const complaints = selectors.complaintsForSession(session)
  const invoices = selectors.invoicesForSession(session)

  const scopedJobs = useMemo(
    () =>
      selectedSiteId === 'all'
        ? allClientJobs
        : allClientJobs.filter((j) => j.siteId === selectedSiteId),
    [allClientJobs, selectedSiteId],
  )

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('onit:assist-scope', {
        detail: { role: 'client', userId: clientId, siteId: selectedSiteId },
      }),
    )
  }, [clientId, selectedSiteId])

  useEffect(() => {
    const onPortalAction = (e) => {
      if (e?.detail?.role === 'client' && e?.detail?.action === 'new_request') {
        openNewRequest()
      }
    }
    window.addEventListener('onit:portal-action', onPortalAction)
    return () => window.removeEventListener('onit:portal-action', onPortalAction)
  })

  return (
    <RoleGuard role={ROLE_IDS.CLIENT}>
      <ClientLayout
        sites={sites}
        selectedSiteId={selectedSiteId}
        onSelectSite={setSelectedSiteId}
        onNewRequest={() => openNewRequest()}
      >
        <ErrorNotice />
        <Routes>
          <Route
            index
            element={
              <ClientOverview
                orgName={client?.companyName || session?.name}
                sites={sites}
                jobs={scopedJobs}
                invoices={invoices}
                complaints={complaints}
                selectedSiteId={selectedSiteId}
              />
            }
          />
          <Route
            path="tickets"
            element={
              <ClientRequests
                jobs={allClientJobs}
                sites={sites}
                complaints={complaints}
                invoices={invoices}
                selectedSiteId={selectedSiteId}
                onNewRequest={() => openNewRequest()}
              />
            }
          />
          <Route
            path="bulk-booking"
            element={<ClientBulkBooking clientId={clientId} sites={sites} />}
          />
          <Route
            path="sites"
            element={
              <CorporateDirectoryPage
                clientId={clientId}
                sites={sites}
                customers={customers}
                jobs={allClientJobs}
                onSelectSiteFilter={(siteId) => {
                  setSelectedSiteId(siteId)
                  navigate('/client/tickets')
                }}
                onNewRequestForSite={(siteId) => openNewRequest({ siteId })}
                onNewRequestForCustomer={(customer) =>
                  openNewRequest({ siteId: customer?.siteId || '', customer })
                }
              />
            }
          />
          <Route
            path="coverage"
            element={
              <CorporateCoveragePage
                sites={sites}
                customers={customers}
                selectedSiteId={selectedSiteId}
                onRequestService={({ siteId, pincode, serviceId, customer }) =>
                  openNewRequest({ siteId, pincode, serviceId, customer })
                }
              />
            }
          />
          <Route
            path="invoices"
            element={
              <CorporateInvoicesPage
                client={client}
                invoices={invoices}
                jobs={allClientJobs}
                complaints={complaints}
                selectedSiteId={selectedSiteId}
              />
            }
          />
          <Route
            path="complaints"
            element={
              <CorporateComplaintsPage
                session={session}
                jobs={allClientJobs}
                sites={sites}
                selectedSiteId={selectedSiteId}
              />
            }
          />
          <Route
            path="reports"
            element={
              <CorporateReportsPage
                jobs={allClientJobs}
                invoices={invoices}
                sites={sites}
                selectedSiteId={selectedSiteId}
              />
            }
          />
          <Route
            path="profile"
            element={<ClientProfilePage client={client} sites={sites} />}
          />
          <Route path="notifications" element={<NotificationsView session={session} />} />
          <Route
            path="*"
            element={
              <ClientOverview
                orgName={client?.companyName || session?.name}
                sites={sites}
                jobs={scopedJobs}
                invoices={invoices}
              />
            }
          />
        </Routes>

        <NewRequestModal
          key={modalKey}
          open={newRequestOpen}
          onClose={() => {
            setNewRequestOpen(false)
            setModalCustomer(null)
            setModalSiteId('')
            setModalPincode('')
            setModalServiceId('')
          }}
          clientId={clientId}
          sites={sites}
          initialSiteId={modalSiteId}
          initialCustomer={modalCustomer}
          initialPincode={modalPincode}
          initialServiceId={modalServiceId}
        />
      </ClientLayout>
    </RoleGuard>
  )
}
