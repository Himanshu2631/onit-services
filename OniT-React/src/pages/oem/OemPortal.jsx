import { useEffect, useMemo, useState } from 'react'
import { Route, Routes } from 'react-router-dom'
import OemLayout from '../../components/layout/OemLayout'
import OemTicketWizard from '../../components/oem/OemTicketWizard'
import OemProfilePage from '../../components/oem/profile/OemProfilePage'
import OEMMISReports from '../../components/oem/reports/OEMMISReports'
import OemInvoicesPage from '../../components/oem/invoices/OemInvoicesPage'
import OEMTATMonitoring from '../../components/oem/tat/OEMTATMonitoring'
import OEMServiceCoverage from '../../components/oem/coverage/OEMServiceCoverage'
import OEMPartsMaterials from '../../components/oem/parts/OEMPartsMaterials'
import OEMTechnicianAllocation from '../../components/oem/allocation/OEMTechnicianAllocation'
import OEMWarrantyManagement from '../../components/oem/warranty/OEMWarrantyManagement'
import OEMServiceTickets from '../../components/oem/tickets/OEMServiceTickets'
import OEMProducts from '../../components/oem/products/OEMProducts'
import { ErrorNotice, NotificationsView, RoleGuard } from '../../components/dashboard/PortalShared'
import { usePlatform } from '../../context/AppContext'
import { ROLE_IDS } from '../../data/roles'
import OEMOverview from '../../components/oem/overview/OEMOverview'
import OemBulkTickets from './OemBulkTickets'

export default function OemPortal() {
  const { session, state, selectors } = usePlatform()
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [rangeDays, setRangeDays] = useState(30)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardProductId, setWizardProductId] = useState('')
  const [wizardPincode, setWizardPincode] = useState('')
  const [wizardServiceType, setWizardServiceType] = useState('')

  const isOemSession = session?.role === ROLE_IDS.OEM
  const oemId = isOemSession ? session.userId : state.oemCompanies[0].id
  const oem = state.oemCompanies.find((o) => o.id === oemId) || state.oemCompanies[0]
  const products = useMemo(() => state.products.filter((p) => p.oemId === oemId), [state.products, oemId])
  const units = useMemo(() => (state.registeredUnits || []).filter((u) => u.oemId === oemId), [state.registeredUnits, oemId])
  const parts = useMemo(() => {
    const pids = new Set(products.map((p) => p.id))
    return state.spareParts.filter((sp) => pids.has(sp.productId))
  }, [state.spareParts, products])
  const partsUsage = useMemo(() => (state.partsUsage || []).filter((u) => u.oemId === oemId), [state.partsUsage, oemId])
  const allJobs = selectors.jobsForSession(session)
  const invoices = selectors.invoicesForSession(session)

  const scopedJobs = useMemo(
    () => (selectedCategory === 'all' ? allJobs : allJobs.filter((j) => j.serviceId === selectedCategory)),
    [allJobs, selectedCategory],
  )

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('onit:assist-scope', {
        detail: { role: 'oem', userId: oemId, category: selectedCategory },
      }),
    )
  }, [oemId, selectedCategory])

  useEffect(() => {
    const onPortalAction = (e) => {
      if (e?.detail?.role === 'oem' && e?.detail?.action === 'create_ticket') {
        setWizardProductId('')
        setWizardPincode('')
        setWizardServiceType('')
        setWizardOpen(true)
      }
    }
    window.addEventListener('onit:portal-action', onPortalAction)
    return () => window.removeEventListener('onit:portal-action', onPortalAction)
  }, [])

  return (
    <RoleGuard role={ROLE_IDS.OEM}>
      <OemLayout
        oem={oem}
        categories={oem?.categories || []}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        rangeDays={rangeDays}
        onRangeDaysChange={setRangeDays}
        onCreateTicket={() => {
          setWizardProductId('')
          setWizardOpen(true)
        }}
      >
        <ErrorNotice />
        <Routes>
          <Route
            index
            element={
              <OEMOverview
                oemName={oem?.companyName || session?.name}
                products={products}
                jobs={scopedJobs}
                partsUsage={partsUsage}
                invoices={invoices}
                selectedCategory={selectedCategory}
                rangeDays={rangeDays}
                onRangeDaysChange={setRangeDays}
              />
            }
          />
          <Route
            path="products"
            element={
              <OEMProducts
                oem={oem}
                oemId={oemId}
                products={products}
                units={units}
                jobs={allJobs}
                parts={parts}
                selectedCategory={selectedCategory}
                onCreateTicketForProduct={(pid) => {
                  setWizardProductId(pid)
                  setWizardPincode('')
                  setWizardServiceType('')
                  setWizardOpen(true)
                }}
              />
            }
          />
          <Route
            path="tickets"
            element={
              <OEMServiceTickets
                jobs={allJobs}
                products={products}
                partsUsage={partsUsage}
                invoices={invoices}
                selectedCategory={selectedCategory}
              />
            }
          />
          <Route path="bulk-tickets" element={<OemBulkTickets oemId={oemId} products={products} units={units} />} />
          <Route
            path="warranty"
            element={
              <OEMWarrantyManagement
                jobs={scopedJobs}
                products={products}
                partsUsage={partsUsage}
                invoices={invoices}
                selectedCategory={selectedCategory}
              />
            }
          />
          <Route
            path="allocation"
            element={
              <OEMTechnicianAllocation
                oem={oem}
                jobs={scopedJobs}
                products={products}
                partsUsage={partsUsage}
                invoices={invoices}
              />
            }
          />
          <Route
            path="parts"
            element={
              <OEMPartsMaterials
                oemId={oemId}
                jobs={allJobs}
                products={products}
                parts={parts}
                partsUsage={partsUsage}
                invoices={invoices}
                selectedCategory={selectedCategory}
              />
            }
          />
          <Route
            path="coverage"
            element={
              <OEMServiceCoverage
                oem={oem}
                products={products}
                selectedCategory={selectedCategory}
                onCreateTicketPrefill={({ pincode, productId, serviceType } = {}) => {
                  setWizardProductId(productId || '')
                  setWizardPincode(pincode || '')
                  setWizardServiceType(serviceType || '')
                  setWizardOpen(true)
                }}
              />
            }
          />
          <Route
            path="tat"
            element={
              <OEMTATMonitoring
                jobs={scopedJobs}
                products={products}
                partsUsage={partsUsage}
                invoices={invoices}
                selectedCategory={selectedCategory}
              />
            }
          />
          <Route
            path="invoices"
            element={
              <OemInvoicesPage
                oem={oem}
                invoices={invoices}
                jobs={allJobs}
                products={products}
                partsUsage={partsUsage}
                selectedCategory={selectedCategory}
              />
            }
          />
          <Route
            path="reports"
            element={
              <OEMMISReports
                oem={oem}
                jobs={allJobs}
                products={products}
                partsUsage={partsUsage}
                invoices={invoices}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
              />
            }
          />
          <Route
            path="profile"
            element={
              <OemProfilePage
                oem={oem}
                products={products}
                jobs={allJobs}
                selectedCategory={selectedCategory}
              />
            }
          />
          <Route path="notifications" element={<NotificationsView session={session} />} />
          <Route
            path="*"
            element={
              <OEMOverview
                oemName={oem?.companyName || session?.name}
                products={products}
                jobs={scopedJobs}
                partsUsage={partsUsage}
                invoices={invoices}
                selectedCategory={selectedCategory}
                rangeDays={rangeDays}
                onRangeDaysChange={setRangeDays}
              />
            }
          />
        </Routes>

        <OemTicketWizard
          open={wizardOpen}
          onClose={() => setWizardOpen(false)}
          oemId={oemId}
          products={products}
          initialProductId={wizardProductId}
          initialPincode={wizardPincode}
          initialServiceType={wizardServiceType}
        />
      </OemLayout>
    </RoleGuard>
  )
}
