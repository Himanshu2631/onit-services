// Pure helpers for Customer Dashboard → Saved Addresses.
// Reuses existing pincodeCoverage data strictly — never fabricates coverage,
// localities, cities, or hardcoded default PIN codes.

export const ADDRESS_LABELS = Object.freeze(['Home', 'Work', 'Other'])

const MAX_ADDRESS_LINE = 240

export function cleanPinInput(raw) {
  return String(raw ?? '').replace(/\D/g, '').slice(0, 6)
}

export function resolveAddressCoverage(pincode, pinCoverage = []) {
  const clean = cleanPinInput(pincode)
  if (clean.length !== 6) {
    return {
      status: 'incomplete',
      label: '',
      areaName: '',
      city: '',
      serviceCount: 0,
      entry: null,
    }
  }

  const list = Array.isArray(pinCoverage) ? pinCoverage : []
  const entry = list.find((item) => item?.pincode === clean) || null

  if (!entry) {
    return {
      status: 'outside',
      label: 'Outside current coverage',
      areaName: '',
      city: '',
      serviceCount: 0,
      entry: null,
    }
  }

  if (entry.active) {
    return {
      status: 'available',
      label: 'Service available',
      areaName: entry.areaName || '',
      city: entry.city || '',
      serviceCount: Array.isArray(entry.serviceIds) ? entry.serviceIds.length : 0,
      entry,
    }
  }

  return {
    status: 'pending',
    label: 'Service not yet available',
    areaName: entry.areaName || '',
    city: entry.city || '',
    serviceCount: 0,
    entry,
  }
}

function normalizeToken(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function stripTrailingLocation(addressLine, areaName, city) {
  const parts = String(addressLine || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)

  if (parts.length <= 1) return parts.join(', ')

  const areaNorm = normalizeToken(areaName)
  const cityNorm = normalizeToken(city)
  const areaShort = areaNorm && cityNorm && areaNorm.startsWith(cityNorm + ' ')
    ? areaNorm.slice(cityNorm.length + 1).trim()
    : ''

  while (parts.length > 1) {
    const last = normalizeToken(parts[parts.length - 1])
    const matchesCity = cityNorm && last === cityNorm
    const matchesArea =
      areaNorm && (last === areaNorm || (areaShort && last === areaShort))
    if (matchesCity || matchesArea) {
      parts.pop()
    } else {
      break
    }
  }

  return parts.join(', ')
}

export function formatAddressDisplay(address, pinCoverage = []) {
  const coverage = resolveAddressCoverage(address?.pincode, pinCoverage)
  const cleanPin = cleanPinInput(address?.pincode)
  const locationParts = []

  if (coverage.areaName) locationParts.push(coverage.areaName)
  if (
    coverage.city &&
    normalizeToken(coverage.city) !== normalizeToken(coverage.areaName) &&
    !normalizeToken(coverage.areaName).includes(normalizeToken(coverage.city))
  ) {
    locationParts.push(coverage.city)
  }

  const areaCity = locationParts.join(', ')
  const locationLine = areaCity && cleanPin
    ? `${areaCity} – ${cleanPin}`
    : areaCity || cleanPin || 'PIN not set'

  const parts = address?.parts
  let primaryLine = ''
  if (parts && typeof parts === 'object') {
    primaryLine = [parts.unit, parts.building].filter((s) => String(s || '').trim()).join(', ')
    const extraStreet = String(parts.street || '').trim()
    const streetRepeatsArea =
      extraStreet &&
      (normalizeToken(extraStreet) === normalizeToken(coverage.areaName) ||
        normalizeToken(extraStreet) === normalizeToken(areaCity))
    const streetPieces = []
    if (extraStreet && !streetRepeatsArea) streetPieces.push(extraStreet)
    if (parts.landmark && String(parts.landmark).trim()) {
      streetPieces.push(`Near ${String(parts.landmark).trim()}`)
    }
    if (streetPieces.length > 0) {
      primaryLine = [primaryLine, streetPieces.join(', ')].filter(Boolean).join(', ')
    }
  }

  if (!primaryLine) {
    primaryLine = stripTrailingLocation(
      address?.addressLine || '',
      coverage.areaName,
      coverage.city,
    )
  }

  return {
    primaryLine: primaryLine || String(address?.addressLine || '').trim(),
    locationLine,
    coverage,
  }
}

export function createEmptyAddressDraft() {
  return {
    label: 'Home',
    pincode: '',
    unit: '',
    building: '',
    street: '',
    landmark: '',
    isDefault: false,
  }
}

export function draftFromAddress(address, pinCoverage = []) {
  if (!address) return createEmptyAddressDraft()
  const label = ADDRESS_LABELS.includes(address.label) ? address.label : 'Other'
  const pincode = cleanPinInput(address.pincode)

  if (address.parts && typeof address.parts === 'object') {
    return {
      label,
      pincode,
      unit: String(address.parts.unit || ''),
      building: String(address.parts.building || ''),
      street: String(address.parts.street || ''),
      landmark: String(address.parts.landmark || ''),
      isDefault: Boolean(address.isDefault),
    }
  }

  const coverage = resolveAddressCoverage(pincode, pinCoverage)
  const rawParts = String(address.addressLine || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  let landmark = ''
  const filteredParts = rawParts.filter((p) => {
    const nearMatch = p.match(/^near\s+(.+)$/i)
    if (nearMatch && !landmark) {
      landmark = nearMatch[1].trim()
      return false
    }
    return true
  })

  let unit = ''
  let building = ''
  let street = ''

  if (filteredParts.length >= 4) {
    // e.g. "Tower B, Flat 804, Sample Residency, Indirapuram, Ghaziabad"
    unit = `${filteredParts[0]}, ${filteredParts[1]}`
    building = filteredParts[2]
    street = filteredParts.slice(3).join(', ')
  } else if (filteredParts.length === 3) {
    unit = filteredParts[0]
    building = filteredParts[1]
    street = filteredParts[2]
  } else if (filteredParts.length === 2) {
    unit = filteredParts[0]
    building = filteredParts[1]
    street = coverage.areaName || filteredParts[1]
  } else if (filteredParts.length === 1) {
    unit = filteredParts[0]
    building = filteredParts[0]
    street = coverage.areaName || ''
  }

  return {
    label,
    pincode,
    unit,
    building,
    street,
    landmark,
    isDefault: Boolean(address.isDefault),
  }
}

export function composeAddressLine(draft = {}) {
  const cleanUnit = String(draft.unit || '').trim()
  const cleanBuilding = String(draft.building || '').trim()
  const cleanStreet = String(draft.street || '').trim()
  const cleanLandmark = String(draft.landmark || '').trim()

  const seen = new Set()
  const segments = []
  for (const seg of [cleanUnit, cleanBuilding, cleanStreet]) {
    if (!seg) continue
    const key = normalizeToken(seg)
    if (seen.has(key)) continue
    seen.add(key)
    segments.push(seg)
  }
  if (cleanLandmark) {
    const landmarkSeg = /^near\s+/i.test(cleanLandmark) ? cleanLandmark : `Near ${cleanLandmark}`
    segments.push(landmarkSeg)
  }
  return segments.join(', ').slice(0, MAX_ADDRESS_LINE)
}

export function validateAddressDraft(draft = {}) {
  const errors = {}
  const pin = cleanPinInput(draft.pincode)
  if (!pin) {
    errors.pincode = 'Enter a 6-digit PIN code.'
  } else if (!/^[1-9]\d{5}$/.test(pin)) {
    errors.pincode = 'Enter a valid 6-digit PIN code.'
  }

  if (!String(draft.unit || '').trim()) {
    errors.unit = 'Enter your house, flat or suite number.'
  }

  if (String(draft.building || '').trim().length < 2) {
    errors.building = 'Enter the building or apartment name.'
  }

  if (String(draft.street || '').trim().length < 2) {
    errors.street = 'Enter the street or locality.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function isAddressDraftDirty(draft, initialDraft) {
  if (!draft || !initialDraft) return false
  return (
    draft.label !== initialDraft.label ||
    cleanPinInput(draft.pincode) !== cleanPinInput(initialDraft.pincode) ||
    String(draft.unit || '').trim() !== String(initialDraft.unit || '').trim() ||
    String(draft.building || '').trim() !== String(initialDraft.building || '').trim() ||
    String(draft.street || '').trim() !== String(initialDraft.street || '').trim() ||
    String(draft.landmark || '').trim() !== String(initialDraft.landmark || '').trim() ||
    Boolean(draft.isDefault) !== Boolean(initialDraft.isDefault)
  )
}

export function sortCustomerAddresses(addresses = []) {
  return [...(Array.isArray(addresses) ? addresses : [])].sort((a, b) => {
    if (Boolean(a?.isDefault) === Boolean(b?.isDefault)) return 0
    return a?.isDefault ? -1 : 1
  })
}

export function buildAddressPayload(draft, { ownerId, editingId = '', pinCoverage = [] } = {}) {
  const pincode = cleanPinInput(draft?.pincode)
  const coverage = resolveAddressCoverage(pincode, pinCoverage)
  const areaIndex = Number.isInteger(coverage.entry?.areaIndex) ? coverage.entry.areaIndex : null
  const parts = {
    unit: String(draft?.unit || '').trim(),
    building: String(draft?.building || '').trim(),
    street: String(draft?.street || '').trim(),
    landmark: String(draft?.landmark || '').trim(),
  }

  return {
    ...(editingId ? { id: editingId } : {}),
    ownerId,
    label: ADDRESS_LABELS.includes(draft?.label) ? draft.label : 'Other',
    addressLine: composeAddressLine(parts),
    parts,
    pincode,
    areaIndex,
    isDefault: Boolean(draft?.isDefault),
  }
}
