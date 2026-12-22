// RFC-4180 compliant local CSV parser, formula-safe exporter, and bulk-booking validator.
// Zero external dependencies; runs strictly inside the browser or Node test runner.

export const BULK_CSV_HEADERS = ['Site', 'Service', 'Pincode', 'Priority', 'Issue']
export const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']
export const MAX_BULK_ROWS = 200
export const MAX_BULK_FILE_BYTES = 1024 * 1024 // 1 MB

export function parseCsv(rawText) {
  const input = String(rawText || '').replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false
  let lineNum = 1
  let rowStartLine = 1

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]
    const next = input[i + 1]

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"'
        i += 1
      } else if (ch === '"') {
        inQuotes = false
      } else {
        if (ch === '\n') lineNum += 1
        field += ch
      }
      continue
    }

    if (ch === '"' && field.length === 0) {
      inQuotes = true
    } else if (ch === ',') {
      row.push(field.trim())
      field = ''
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim())
      rows.push({ line: rowStartLine, cells: row })
      row = []
      field = ''
      i += 1
      lineNum += 1
      rowStartLine = lineNum
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim())
      rows.push({ line: rowStartLine, cells: row })
      row = []
      field = ''
      lineNum += 1
      rowStartLine = lineNum
    } else {
      field += ch
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim())
    rows.push({ line: rowStartLine, cells: row })
  }

  const nonEmpty = rows.filter((r) => r.cells.some((c) => c !== ''))
  if (!nonEmpty.length) return { headers: [], records: [], unclosedQuote: inQuotes }

  const [headerRow, ...dataRows] = nonEmpty
  const headers = headerRow.cells.map((h) => h.trim())
  const records = dataRows.map((entry) => {
    const obj = {}
    headers.forEach((h, idx) => {
      obj[h] = entry.cells[idx] ?? ''
    })
    return { line: entry.line, data: obj }
  })

  return { headers, records, unclosedQuote: inQuotes }
}

function normalizeText(value) {
  return String(value || '').trim().toLowerCase()
}

export function validateBulkCsvRows({
  headers = [],
  records = [],
  sites = [],
  serviceCatalog = [],
  pincodeCoverage = [],
}) {
  const requiredHeaders = BULK_CSV_HEADERS
  const headerLookup = new Map(headers.map((h) => [normalizeText(h), h]))
  const missingHeaders = requiredHeaders.filter((req) => !headerLookup.has(normalizeText(req)))
  if (missingHeaders.length > 0) {
    return {
      fatalError: `Missing required CSV column(s): ${missingHeaders.join(', ')}.`,
      rows: [],
      validRows: [],
      invalidRows: [],
    }
  }

  if (records.length === 0) {
    return {
      fatalError: 'The CSV file contains no data rows.',
      rows: [],
      validRows: [],
      invalidRows: [],
    }
  }

  if (records.length > MAX_BULK_ROWS) {
    return {
      fatalError: `Too many rows (${records.length}). Maximum allowed per import is ${MAX_BULK_ROWS}.`,
      rows: [],
      validRows: [],
      invalidRows: [],
    }
  }

  const activeSites = sites.filter((s) => !s.archived)
  const seenSignatures = new Set()

  const evaluated = records.map((entry, idx) => {
    const get = (key) => String(entry.data[headerLookup.get(normalizeText(key))] || '').trim()
    const siteName = get('Site')
    const serviceInput = get('Service')
    const pincode = get('Pincode').replace(/\s+/g, '')
    const priorityInput = get('Priority')
    const issue = get('Issue')
    const errors = []

    if (!siteName) errors.push('Site is required.')
    if (!serviceInput) errors.push('Service is required.')
    if (!pincode) errors.push('Pincode is required.')
    if (!priorityInput) errors.push('Priority is required.')
    if (!issue) errors.push('Issue description is required.')

    const matchedSite = activeSites.find((s) => normalizeText(s.name) === normalizeText(siteName))
    if (siteName && !matchedSite) {
      errors.push(`Unknown or archived site "${siteName}".`)
    }

    const matchedService = serviceCatalog.find(
      (svc) =>
        normalizeText(svc.id) === normalizeText(serviceInput) ||
        normalizeText(svc.name) === normalizeText(serviceInput),
    )
    if (serviceInput && !matchedService) {
      errors.push(`Unknown service category "${serviceInput}".`)
    }

    const matchedPin = pincodeCoverage.find((p) => p.pincode === pincode)
    if (pincode && !/^\d{6}$/.test(pincode)) {
      errors.push(`PIN "${pincode}" must be 6 digits.`)
    } else if (pincode && (!matchedPin || !matchedPin.active)) {
      errors.push(`PIN "${pincode}" is not supported in active coverage.`)
    }

    if (matchedSite && pincode && /^\d{6}$/.test(pincode) && matchedSite.pincode !== pincode) {
      errors.push(`PIN ${pincode} does not match site "${matchedSite.name}" (${matchedSite.pincode}).`)
    }

    const matchedPriority = VALID_PRIORITIES.find(
      (p) => normalizeText(p) === normalizeText(priorityInput),
    )
    if (priorityInput && !matchedPriority) {
      errors.push(`Invalid priority "${priorityInput}". Use Low, Medium, High or Urgent.`)
    }

    const signature = [
      normalizeText(siteName),
      normalizeText(matchedService?.id || serviceInput),
      pincode,
      normalizeText(matchedPriority || priorityInput),
      normalizeText(issue),
    ].join('|')

    if (errors.length === 0) {
      if (seenSignatures.has(signature)) {
        errors.push('Duplicate row in this import batch.')
      } else {
        seenSignatures.add(signature)
      }
    }

    return {
      rowId: `row-${entry.line}-${idx}`,
      line: entry.line,
      siteName,
      serviceInput,
      pincode,
      priority: matchedPriority || priorityInput,
      issue,
      siteId: matchedSite?.id || '',
      address: matchedSite?.address || '',
      areaIndex: matchedSite?.areaIndex ?? matchedPin?.areaIndex ?? 0,
      serviceId: matchedService?.id || '',
      serviceName: matchedService?.name || serviceInput,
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

export function csvEscape(value) {
  let str = value === null || value === undefined ? '' : String(value)
  // Neutralize spreadsheet formula injection on exported CSV cells
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function toCsv(headers, rows) {
  const lines = [headers.map(csvEscape).join(',')]
  for (const row of rows) {
    lines.push(row.map(csvEscape).join(','))
  }
  return lines.join('\r\n')
}

export function buildSampleBulkCsv(sites = [], serviceCatalog = []) {
  const activeSites = sites.filter((s) => !s.archived)
  const s1 = activeSites[0] || { name: 'Sector 62 HQ — Floor 3', pincode: '201309' }
  const s2 = activeSites[1] || s1
  const s3 = activeSites[2] || s1
  const sampleRows = [
    [s1.name, serviceCatalog[5]?.name || 'AC Services', s1.pincode, 'High', 'Boardroom split AC low cooling'],
    [s2.name, serviceCatalog[0]?.name || 'Electrician', s2.pincode, 'Medium', 'Reception LED panel flickering'],
    [s3.name, serviceCatalog[1]?.name || 'Plumber', s3.pincode, 'Low', 'Pantry sink tap minor drip, check washer'],
  ]
  return toCsv(BULK_CSV_HEADERS, sampleRows)
}

export function triggerCsvDownload(filename, csvContent) {
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
