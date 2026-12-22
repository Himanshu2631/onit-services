// OEM Bulk Ticket CSV builder and validator — reuses RFC-4180 parseCsv / toCsv from csv.js.

import { MAX_BULK_ROWS, toCsv, VALID_PRIORITIES } from './csv.js'
import { assessProductWarranty, VALID_OEM_SERVICE_TYPES } from './oemAnalytics.js'

export const OEM_BULK_HEADERS = [
  'Model',
  'SerialNumber',
  'PurchaseDate',
  'ServiceType',
  'Customer',
  'Pincode',
  'Address',
  'Priority',
  'Issue',
]

function norm(v) {
  return String(v || '').trim().toLowerCase()
}

export function buildSampleOemBulkCsv(products = [], units = []) {
  const active = products.filter((p) => !p.archived)
  const p1 = active[0]
  const p2 = active[1] || p1
  const u1 = units.find((u) => u.productId === p1?.id)
  const u2 = units.find((u) => u.productId === p2?.id)

  const rows = [
    [
      p1?.sku || 'BL-AC15-INV',
      u1?.serialNumber || 'BL15-2026-0091',
      u1?.purchaseDate || '2026-06-15',
      'Repair',
      'Sample Home A',
      '201014',
      'Tower C, Vaibhav Khand, Indirapuram',
      'High',
      'Indoor unit blowing room-temperature air',
    ],
    [
      p2?.sku || 'BL-RO-UV7',
      u2?.serialNumber || 'BLRO-2025-0042',
      u2?.purchaseDate || '2024-08-10',
      'Maintenance',
      'Sample Home B',
      '201309',
      'Sector 62 Block B, Noida',
      'Medium',
      'Annual filter check requested',
    ],
  ]
  return toCsv(OEM_BULK_HEADERS, rows)
}

export function validateOemBulkRows({
  headers = [],
  records = [],
  products = [],
  units = [],
  pincodeCoverage = [],
  now = Date.now(),
}) {
  const lookup = new Map(headers.map((h) => [norm(h), h]))
  const missing = OEM_BULK_HEADERS.filter((req) => !lookup.has(norm(req)))
  if (missing.length > 0) {
    return {
      fatalError: `Missing required CSV column(s): ${missing.join(', ')}.`,
      rows: [],
      validRows: [],
      invalidRows: [],
    }
  }
  if (!records.length) {
    return { fatalError: 'The CSV file contains no data rows.', rows: [], validRows: [], invalidRows: [] }
  }
  if (records.length > MAX_BULK_ROWS) {
    return {
      fatalError: `Too many rows (${records.length}). Maximum allowed is ${MAX_BULK_ROWS}.`,
      rows: [],
      validRows: [],
      invalidRows: [],
    }
  }

  const activeProducts = products.filter((p) => !p.archived)
  const seen = new Set()

  const evaluated = records.map((entry, idx) => {
    const get = (k) => String(entry.data[lookup.get(norm(k))] || '').trim()
    const modelInput = get('Model')
    const serialNumber = get('SerialNumber')
    const purchaseDate = get('PurchaseDate')
    const serviceTypeInput = get('ServiceType')
    const customerName = get('Customer')
    const pincode = get('Pincode').replace(/\s+/g, '')
    const address = get('Address')
    const priorityInput = get('Priority')
    const issue = get('Issue')
    const errors = []

    if (!modelInput) errors.push('Model is required.')
    if (!serialNumber) errors.push('SerialNumber is required.')
    if (!serviceTypeInput) errors.push('ServiceType is required.')
    if (!customerName) errors.push('Customer is required.')
    if (!pincode) errors.push('Pincode is required.')
    if (!address) errors.push('Address is required.')
    if (!priorityInput) errors.push('Priority is required.')
    if (!issue) errors.push('Issue is required.')

    const product = activeProducts.find(
      (p) => norm(p.sku) === norm(modelInput) || norm(p.name) === norm(modelInput),
    )
    if (modelInput && !product) {
      errors.push(`Unknown or archived model "${modelInput}".`)
    }

    const existingUnit = units.find((u) => norm(u.serialNumber) === norm(serialNumber))
    if (existingUnit && product && existingUnit.productId !== product.id) {
      errors.push(`Serial "${serialNumber}" belongs to a different product model.`)
    }

    if (purchaseDate) {
      const ms = Date.parse(purchaseDate)
      if (!Number.isFinite(ms)) {
        errors.push(`Invalid PurchaseDate "${purchaseDate}". Use YYYY-MM-DD.`)
      } else if (ms > now) {
        errors.push(`PurchaseDate "${purchaseDate}" cannot be in the future.`)
      }
    }

    const matchedServiceType = VALID_OEM_SERVICE_TYPES.find(
      (st) => norm(st) === norm(serviceTypeInput),
    )
    if (serviceTypeInput && !matchedServiceType) {
      errors.push(`Unsupported ServiceType "${serviceTypeInput}".`)
    } else if (
      matchedServiceType &&
      product?.supportedServiceTypes?.length &&
      !product.supportedServiceTypes.includes(matchedServiceType)
    ) {
      errors.push(`${matchedServiceType} is not supported for ${product.sku}.`)
    }

    const pinEntry = pincodeCoverage.find((p) => p.pincode === pincode)
    if (pincode && !/^\d{6}$/.test(pincode)) {
      errors.push(`PIN "${pincode}" must be 6 digits.`)
    } else if (pincode && (!pinEntry || !pinEntry.active)) {
      errors.push(`PIN "${pincode}" is not in active service coverage.`)
    }

    const matchedPriority = VALID_PRIORITIES.find((p) => norm(p) === norm(priorityInput))
    if (priorityInput && !matchedPriority) {
      errors.push(`Invalid priority "${priorityInput}".`)
    }

    const sig = [norm(modelInput), norm(serialNumber), norm(matchedServiceType || serviceTypeInput), pincode, norm(issue)].join('|')
    if (errors.length === 0) {
      if (seen.has(sig)) errors.push('Duplicate row in this import batch.')
      else seen.add(sig)
    }

    const warranty = product
      ? assessProductWarranty({ product, purchaseDate, requestDate: now })
      : { status: 'pending_verification', reason: 'Unknown product.' }

    return {
      rowId: `oem-row-${entry.line}-${idx}`,
      line: entry.line,
      modelInput,
      productId: product?.id || '',
      serviceId: product?.serviceId || 'ac-services',
      serialNumber,
      purchaseDate,
      serviceType: matchedServiceType || serviceTypeInput,
      customerName,
      pincode,
      areaIndex: pinEntry?.areaIndex ?? 0,
      address,
      priority: matchedPriority || priorityInput,
      issue,
      warrantyStatus: warranty.status,
      warrantyReason: warranty.reason,
      valid: errors.length === 0,
      errors,
    }
  })

  return {
    fatalError: '',
    rows: evaluated,
    validRows: evaluated.filter((r) => r.valid),
    invalidRows: evaluated.filter((r) => !r.valid),
  }
}
