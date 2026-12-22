// Pure helpers for the redesigned Corporate Client Company Profile page.
// Derives all display metadata strictly from existing corporateClient and clientSites records.

const LEGAL_SUFFIXES = new Set([
  'pvt',
  'pvt.',
  'private',
  'ltd',
  'ltd.',
  'limited',
  'llp',
  'inc',
  'inc.',
  'corp',
  'corp.',
  'co',
  'co.',
])

export function getCompanyInitials(companyName) {
  const tokens = String(companyName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!tokens.length) return 'CO'
  const core = tokens.filter((t) => !LEGAL_SUFFIXES.has(t.toLowerCase()))
  const list = core.length >= 2 ? core : tokens
  if (list.length === 1) return list[0].slice(0, 2).toUpperCase()
  return (list[0][0] + list[1][0]).toUpperCase()
}

export function getPersonInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return 'PC'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function resolveDefaultSite(client, activeSites = []) {
  if (!Array.isArray(activeSites) || activeSites.length === 0) return null
  if (client?.defaultSiteId) {
    const byId = activeSites.find((s) => s.id === client.defaultSiteId)
    if (byId) return byId
  }
  return activeSites.find((s) => s.isDefault) || activeSites[0] || null
}

export function deriveProfilePincode(client) {
  if (client?.pincode && /^\d{6}$/.test(String(client.pincode).trim())) {
    return String(client.pincode).trim()
  }
  const addr = String(client?.registeredAddress || '')
  const match = /\b(\d{6})\b\s*$/.exec(addr.trim())
  return match ? match[1] : ''
}

export function getBannerLocationLabel(client, defaultSite) {
  const city = String(defaultSite?.city || '').trim()
  const sitePin = defaultSite?.pincode ? String(defaultSite.pincode).trim() : ''
  const profilePin = deriveProfilePincode(client)
  const pin = city ? sitePin : profilePin || sitePin
  if (city && pin) return `${city} · ${pin}`
  if (city) return city
  if (pin) return `PIN ${pin}`
  return ''
}

export function buildActiveSiteCountLabel(count) {
  const n = Math.max(0, Number(count) || 0)
  if (n === 0) return 'No active business sites'
  return `${n} active business ${n === 1 ? 'site' : 'sites'}`
}

export function createProfileDraft(client, activeSites = []) {
  const defaultSite = resolveDefaultSite(client, activeSites)
  return {
    companyName: String(client?.companyName || ''),
    contactName: String(client?.contactName || ''),
    email: String(client?.email || ''),
    phone: String(client?.phone || ''),
    registeredAddress: String(client?.registeredAddress || ''),
    defaultSiteId: defaultSite?.id || '',
  }
}

export function isProfileDirty(draft, saved) {
  if (!draft || !saved) return false
  return (
    String(draft.companyName || '').trim() !== String(saved.companyName || '').trim() ||
    String(draft.contactName || '').trim() !== String(saved.contactName || '').trim() ||
    String(draft.email || '').trim() !== String(saved.email || '').trim() ||
    String(draft.phone || '').trim() !== String(saved.phone || '').trim() ||
    String(draft.registeredAddress || '').trim() !== String(saved.registeredAddress || '').trim() ||
    String(draft.defaultSiteId || '') !== String(saved.defaultSiteId || '')
  )
}

export function validateClientProfile(draft = {}, activeSites = []) {
  const errors = {}
  const companyName = String(draft.companyName || '').trim()
  if (companyName.length < 2) {
    errors.companyName = 'Enter a valid company name (at least 2 characters).'
  } else if (companyName.length > 100) {
    errors.companyName = 'Company name must be 100 characters or fewer.'
  }

  const contactName = String(draft.contactName || '').trim()
  if (contactName.length < 2) {
    errors.contactName = 'Enter the primary contact person name.'
  } else if (contactName.length > 80) {
    errors.contactName = 'Contact name must be 80 characters or fewer.'
  }

  const email = String(draft.email || '').trim()
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid business email address.'
  }

  const phone = String(draft.phone || '').trim()
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 10) {
    errors.phone = 'Enter a valid contact number (at least 10 digits).'
  }

  const registeredAddress = String(draft.registeredAddress || '').trim()
  if (registeredAddress.length < 6) {
    errors.registeredAddress = 'Enter the registered office address.'
  }

  if (Array.isArray(activeSites) && activeSites.length > 0 && !draft.defaultSiteId) {
    errors.defaultSiteId = 'Select a default business site.'
  }

  return errors
}

export function normalizeProfilePayload(clientId, draft) {
  return {
    clientId,
    companyName: String(draft.companyName || '').trim(),
    contactName: String(draft.contactName || '').trim(),
    email: String(draft.email || '').trim(),
    phone: String(draft.phone || '').trim(),
    registeredAddress: String(draft.registeredAddress || '').trim(),
    defaultSiteId: draft.defaultSiteId || '',
  }
}
