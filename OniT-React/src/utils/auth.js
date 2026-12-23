// Pure frontend demo authentication helpers.
// IMPORTANT: Strictly simulated authentication for prototype exploration.
// Never store, transmit, or treat demo passwords / OTP codes as real security credentials.

import { canAccessRole, isActiveRole, ROLE_DEFINITIONS, ROLE_IDS } from '../data/roles.js'

export const DEMO_OTP = '123456'

export const DEMO_CREDENTIALS = Object.freeze({
  client: {
    email: 'facilities@northgate.demo.example',
    passwordHint: 'Demo@1234',
    accountId: 'client-201',
    displayName: 'Northgate Workspace Pvt. Ltd.',
  },
  oem: {
    email: 'service@breezeline.demo.example',
    passwordHint: 'Demo@1234',
    accountId: 'oem-301',
    displayName: 'Breezeline Appliances',
  },
  customer: {
    mobile: '9810010011',
    accountId: 'cust-101',
    displayName: 'Priya Nair',
  },
  provider: {
    mobile: '9840040001',
    accountId: 'prov-401',
    displayName: 'Arjun Mehta',
  },
})

const VALID_ROLES = new Set([
  ROLE_IDS.CUSTOMER,
  ROLE_IDS.CLIENT,
  ROLE_IDS.OEM,
  ROLE_IDS.PROVIDER,
  ROLE_IDS.SUPER_ADMIN,
])

const CUSTOMER_PUBLIC_RETURN_PREFIXES = ['/reviews', '/services', '/contact']

// Normalises an Indian mobile number to its 10-digit subscriber number without ever
// truncating digits or stripping "91" from a legitimate 10-digit number like 9123456789.
export function cleanMobile(raw) {
  const str = String(raw || '').trim()
  if (!str) return ''

  // Strip explicit +91 or 0091 international prefix when present
  const strippedPrefix = str.replace(/^(?:\+\s*91[\s-]*|0091[\s-]*)/, '')
  let digits = strippedPrefix.replace(/\D/g, '')

  // If no explicit prefix was found, only strip country code 91 on 12-digit inputs
  // or trunk prefix 0 on 11-digit inputs.
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2)
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1)
  }

  return digits.slice(0, 10)
}

export function formatIndianMobile(raw) {
  const digits = cleanMobile(raw)
  if (!digits) return ''
  return `+91 ${digits}`
}

export function validateIndianMobile(raw) {
  const digits = cleanMobile(raw)
  if (!digits) return 'Enter a 10-digit mobile number.'
  if (digits.length !== 10) return 'Mobile number must be exactly 10 digits.'
  if (!/^[6-9]\d{9}$/.test(digits)) return 'Enter a valid Indian mobile number starting with 6–9.'
  return ''
}

export function validateOtp(raw) {
  const digits = String(raw || '').replace(/\D/g, '').slice(0, 6)
  if (digits.length !== 6) return 'Enter all 6 digits of the demo OTP.'
  if (digits !== DEMO_OTP) return `Use demo code ${DEMO_OTP} to verify in this prototype.`
  return ''
}

export function validateBusinessEmail(raw) {
  const trimmed = String(raw || '').trim()
  if (!trimmed) return 'Enter a business email address.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Enter a valid email address.'
  return ''
}

export function validateDemoPassword(raw) {
  const value = String(raw || '')
  if (!value) return 'Enter a demo password.'
  if (value.length < 6) return 'Password must be at least 6 characters.'
  return ''
}

export function resolveRoleOrFallback(role) {
  return isActiveRole(role) ? role : null
}

export function getDashboardPathForRole(role) {
  const def = role ? ROLE_DEFINITIONS[role] : null
  return def?.enabled ? def.basePath : null
}

export function getLoginPathForRole(role) {
  const def = role ? ROLE_DEFINITIONS[role] : null
  return def?.loginPath || '/login'
}

export function isSessionIdValidForRole(session, state) {
  if (!session || typeof session !== 'object') return false
  if (!VALID_ROLES.has(session.role)) return false
  if (typeof session.userId !== 'string' || !session.userId.trim()) return false
  if (typeof session.name !== 'string' || !session.name.trim()) return false
  if (!state || typeof state !== 'object') return true

  switch (session.role) {
    case ROLE_IDS.CUSTOMER:
      return Array.isArray(state.customers)
        ? state.customers.some((c) => c.id === session.userId)
        : true
    case ROLE_IDS.CLIENT:
      return Array.isArray(state.corporateClients)
        ? state.corporateClients.some((c) => c.id === session.userId)
        : true
    case ROLE_IDS.OEM:
      return Array.isArray(state.oemCompanies)
        ? state.oemCompanies.some((o) => o.id === session.userId)
        : true
    case ROLE_IDS.PROVIDER:
      return Array.isArray(state.serviceProviders)
        ? state.serviceProviders.some((p) => p.id === session.userId)
        : true
    case ROLE_IDS.SUPER_ADMIN:
      return session.userId.trim().length > 0
    default:
      return false
  }
}

export function buildDemoSessionForRole(role, state) {
  if (!VALID_ROLES.has(role)) return null
  if (state && typeof state === 'object') {
    if (role === ROLE_IDS.CUSTOMER && Array.isArray(state.customers) && state.customers[0]) {
      return { role, userId: state.customers[0].id, name: state.customers[0].name }
    }
    if (role === ROLE_IDS.CLIENT && Array.isArray(state.corporateClients) && state.corporateClients[0]) {
      return { role, userId: state.corporateClients[0].id, name: state.corporateClients[0].companyName }
    }
    if (role === ROLE_IDS.OEM && Array.isArray(state.oemCompanies) && state.oemCompanies[0]) {
      return { role, userId: state.oemCompanies[0].id, name: state.oemCompanies[0].companyName }
    }
    if (role === ROLE_IDS.PROVIDER && Array.isArray(state.serviceProviders) && state.serviceProviders[0]) {
      return { role, userId: state.serviceProviders[0].id, name: state.serviceProviders[0].name }
    }
  }
  const creds = DEMO_CREDENTIALS[role]
  if (creds) {
    return { role, userId: creds.accountId, name: creds.displayName }
  }
  if (role === ROLE_IDS.SUPER_ADMIN) {
    return { role: ROLE_IDS.SUPER_ADMIN, userId: 'admin-001', name: 'Ananya Rao (Demo Admin)' }
  }
  return null
}

// Evaluates route access cleanly:
// - While signing out, always go to the main /login role selection page.
// - Signed-out users hitting a protected route directly go to that role's login page.
// - Authenticated users attempting a different role's dashboard return to their own.
export function resolveRoleRedirect({ session, requiredRole, isSigningOut = false } = {}) {
  if (canAccessRole(session, requiredRole)) {
    return { allow: true, redirectTo: null }
  }
  if (isSigningOut && !session) {
    return { allow: false, redirectTo: '/login' }
  }
  if (!session) {
    return { allow: false, redirectTo: getLoginPathForRole(requiredRole) }
  }
  if (isActiveRole(session.role)) {
    const activeBase = getDashboardPathForRole(session.role)
    return {
      allow: false,
      redirectTo: activeBase || getLoginPathForRole(requiredRole),
    }
  }
  return { allow: false, redirectTo: getLoginPathForRole(requiredRole) }
}

export function resolveSafeReturnPath(rawPath, role) {
  if (typeof rawPath !== 'string') return ''
  const trimmed = rawPath.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) return ''
  if (/^\/login(\/|\?|$)/.test(trimmed)) return ''

  const pathname = trimmed.split(/[?#]/)[0]
  const basePath = getDashboardPathForRole(role)
  if (!basePath) return ''

  if (pathname === basePath || pathname.startsWith(basePath + '/')) {
    return trimmed
  }
  if (
    role === ROLE_IDS.CUSTOMER &&
    CUSTOMER_PUBLIC_RETURN_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'))
  ) {
    return trimmed
  }
  return ''
}

export function resolveLoginDestination(
  role,
  { searchString = '', bookingContext = null, stateFrom = '' } = {},
) {
  const basePath = getDashboardPathForRole(role)
  if (!basePath) return '/login'

  if (role === ROLE_IDS.CUSTOMER && bookingContext?.hasContext) {
    return buildCustomerDestination(bookingContext)
  }

  const params = new URLSearchParams(searchString || '')
  const nextCandidate = params.get('next') || ''
  const safeNext = resolveSafeReturnPath(nextCandidate, role)
  if (safeNext) return safeNext

  const safeFrom = resolveSafeReturnPath(stateFrom, role)
  if (safeFrom) return safeFrom

  return basePath
}

// Validates incoming booking query params (?service=...&pin=...&provider=...)
// against actual catalog, PIN coverage, and provider datasets.
export function parseBookingContext(searchString, serviceCatalog = [], pincodeCoverage = [], serviceProviders = []) {
  const params = new URLSearchParams(searchString || '')
  const rawService = params.get('service') || ''
  const rawPin = params.get('pin') || ''
  const rawProvider = params.get('provider') || ''

  const matchedService = serviceCatalog.find((s) => s.id === rawService) || null
  const matchedPin = pincodeCoverage.find((p) => p.pincode === rawPin && p.active) || null
  const matchedProvider = serviceProviders.find((p) => p.id === rawProvider) || null

  return {
    service: matchedService ? matchedService.id : '',
    serviceName: matchedService ? matchedService.name : '',
    pin: matchedPin ? matchedPin.pincode : '',
    areaName: matchedPin ? matchedPin.areaName : '',
    provider: matchedProvider ? matchedProvider.id : '',
    providerName: matchedProvider ? matchedProvider.name : '',
    hasContext: Boolean(matchedService || matchedPin || matchedProvider),
  }
}

export function buildCustomerDestination(context) {
  if (!context || !context.hasContext) return '/customer'
  const params = new URLSearchParams()
  if (context.service) params.set('service', context.service)
  if (context.pin) params.set('pin', context.pin)
  if (context.provider) params.set('provider', context.provider)
  const qs = params.toString()
  return qs ? `/customer/bookings?${qs}` : '/customer'
}
