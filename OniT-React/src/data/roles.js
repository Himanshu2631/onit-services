// Client-side demo role registry.
// IMPORTANT: Role switching in this prototype is strictly for frontend demonstration
// and MUST NOT be treated as secure production authentication or authorization.

export const ROLE_IDS = Object.freeze({
  CUSTOMER: 'customer',
  CLIENT: 'client',
  OEM: 'oem',
  PROVIDER: 'provider',
  SUPER_ADMIN: 'super_admin', // Reserved for future implementation (no active dashboard yet)
})

export const ACTIVE_ROLES = Object.freeze([
  ROLE_IDS.CUSTOMER,
  ROLE_IDS.CLIENT,
  ROLE_IDS.OEM,
  ROLE_IDS.PROVIDER,
])

export const ROLE_DEFINITIONS = Object.freeze({
  [ROLE_IDS.CUSTOMER]: {
    id: ROLE_IDS.CUSTOMER,
    label: 'Customer',
    shortLabel: 'Customer',
    description: 'Book home services, track visits, manage warranties, raise complaints and leave reviews.',
    loginPath: '/login/customer',
    basePath: '/customer',
    enabled: true,
    accent: 'teal',
    nav: [
      { to: '/customer', label: 'Overview', end: true },
      { to: '/customer/bookings', label: 'Bookings' },
      { to: '/customer/warranties', label: 'Warranties' },
      { to: '/customer/complaints', label: 'Complaints' },
      { to: '/customer/invoices', label: 'Invoices' },
      { to: '/customer/reviews', label: 'Reviews' },
      { to: '/customer/notifications', label: 'Notifications' },
    ],
  },
  [ROLE_IDS.CLIENT]: {
    id: ROLE_IDS.CLIENT,
    label: 'Corporate Client',
    shortLabel: 'Client',
    description: 'Raise multi-site facility tickets, track SLA visits, review invoices and escalate issues.',
    loginPath: '/login/client',
    basePath: '/client',
    enabled: true,
    accent: 'cyan',
    nav: [
      { to: '/client', label: 'Overview', end: true },
      { to: '/client/tickets', label: 'Tickets' },
      { to: '/client/warranties', label: 'Warranties' },
      { to: '/client/complaints', label: 'Complaints' },
      { to: '/client/invoices', label: 'Invoices' },
      { to: '/client/notifications', label: 'Notifications' },
    ],
  },
  [ROLE_IDS.OEM]: {
    id: ROLE_IDS.OEM,
    label: 'OEM / Manufacturer',
    shortLabel: 'OEM',
    description: 'Log after-sales warranty tickets, inspect product & spare-part mappings and track resolution.',
    loginPath: '/login/oem',
    basePath: '/oem',
    enabled: true,
    accent: 'ink',
    nav: [
      { to: '/oem', label: 'Overview', end: true },
      { to: '/oem/tickets', label: 'Tickets' },
      { to: '/oem/products', label: 'Products & Parts' },
      { to: '/oem/warranties', label: 'Warranties' },
      { to: '/oem/invoices', label: 'Invoices' },
      { to: '/oem/notifications', label: 'Notifications' },
    ],
  },
  [ROLE_IDS.PROVIDER]: {
    id: ROLE_IDS.PROVIDER,
    label: 'Service Provider',
    shortLabel: 'Provider',
    description: 'View assigned jobs, accept or reject requests, start and complete work, and track earnings.',
    loginPath: '/login/provider',
    basePath: '/provider',
    enabled: true,
    accent: 'teal',
    nav: [
      { to: '/provider', label: 'Overview', end: true },
      { to: '/provider/jobs', label: 'Jobs' },
      { to: '/provider/earnings', label: 'Earnings' },
      { to: '/provider/notifications', label: 'Notifications' },
    ],
  },
  [ROLE_IDS.SUPER_ADMIN]: {
    id: ROLE_IDS.SUPER_ADMIN,
    label: 'Super Admin',
    shortLabel: 'Admin',
    description: 'Centralized prototype operations workspace for bookings, network, quality and finance.',
    loginPath: '/admin/login',
    basePath: '/admin',
    enabled: true,
    accent: 'ink',
    nav: [],
  },
})

export const DEMO_AUTH_NOTICE =
  'Demo role access only — simulated in this browser with localStorage. This is not secure production authentication or authorization.'

export function isActiveRole(role) {
  return ACTIVE_ROLES.includes(role)
}

export function canAccessRole(session, requiredRole) {
  if (!session || !requiredRole) return false
  if (session.role === requiredRole) return true
  // Extensibility hook for future super_admin access
  if (session.role === ROLE_IDS.SUPER_ADMIN && ROLE_DEFINITIONS[ROLE_IDS.SUPER_ADMIN].enabled) {
    return true
  }
  return false
}
