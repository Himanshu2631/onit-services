import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from '../../components/layout/AdminLayout'
import { ErrorNotice } from '../../components/dashboard/PortalShared'
import { usePlatform } from '../../context/AppContext'
import { ROLE_IDS } from '../../data/roles'
import AdminOverview from './AdminOverview'
import AdminBookings from './AdminBookings'
import {
  AdminClients,
  AdminCustomers,
  AdminOems,
  AdminProviders,
} from './AdminNetwork'
import {
  AdminComplaints,
  AdminReviews,
  AdminServices,
} from './AdminOperations'
import {
  AdminActivityLog,
  AdminPayments,
  AdminReports,
  AdminSettings,
} from './AdminFinanceSystem'

// Prototype navigation guard — NOT production security or server-side authorization.
function AdminRouteGuard({ children }) {
  const { session } = usePlatform()
  if (session?.role !== ROLE_IDS.SUPER_ADMIN) {
    return <Navigate to="/admin/login" replace />
  }
  return children
}

export default function AdminPortal() {
  return (
    <AdminRouteGuard>
      <AdminLayout>
        <ErrorNotice />
        <Routes>
          <Route index element={<AdminOverview />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="clients" element={<AdminClients />} />
          <Route path="oems" element={<AdminOems />} />
          <Route path="providers" element={<AdminProviders />} />
          <Route path="services" element={<AdminServices />} />
          <Route path="complaints" element={<AdminComplaints />} />
          <Route path="reviews" element={<AdminReviews />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="activity" element={<AdminActivityLog />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </AdminLayout>
    </AdminRouteGuard>
  )
}
