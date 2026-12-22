// Pure frontend demo authentication helpers.
// IMPORTANT: Strictly simulated authentication for prototype exploration.
// Never store, transmit, or treat demo passwords / OTP codes as real security credentials.

import { isActiveRole } from '../data/roles.js'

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

export function cleanMobile(raw) {
  return String(raw || '').replace(/\D/g, '').slice(0, 10)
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
