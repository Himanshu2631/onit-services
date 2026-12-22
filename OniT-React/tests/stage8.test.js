import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  assessProductWarranty,
  computeOemInvoiceBreakdown,
  computeOemMisReport,
  computeTicketTat,
} from '../src/utils/oemAnalytics.js'
import { parseCsv } from '../src/utils/csv.js'
import { buildSampleOemBulkCsv, validateOemBulkRows } from '../src/utils/oemCsv.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectJobsForSession,
} from '../src/utils/workflow.js'
import { daysLeft, seed } from '../src/data/catalog.js'

test('OEM data isolation separates oem-301 from oem-302, corporate and customer records', () => {
  const state = buildInitialPlatformState()
  const oem1Jobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const oem2Jobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-302' })
  assert.ok(oem1Jobs.length >= 6)
  assert.ok(oem1Jobs.every((j) => j.ownerRole === 'oem' && j.ownerId === 'oem-301'))
  assert.ok(oem2Jobs.every((j) => j.ownerId === 'oem-302'))
})

test('Product registration, editing and archiving preserve historical ticket snapshots', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'ADD_OEM_PRODUCT',
    payload: {
      oemId: 'oem-301',
      name: 'Breezeline Air Purifier',
      sku: 'bl-ap-200',
      serviceId: 'kitchen-appliances',
      warrantyMonths: 18,
    },
  })
  const added = state.products.find((p) => p.sku === 'BL-AP-200')
  assert.ok(added)

  state = platformReducer(state, {
    type: 'UPDATE_OEM_PRODUCT',
    payload: { id: 'prod-501', name: 'Renamed Split AC', sku: 'BL-AC15-INV', warrantyMonths: 24 },
  })
  state = platformReducer(state, {
    type: 'ARCHIVE_OEM_PRODUCT',
    payload: { id: 'prod-501', archived: true },
  })
  // Historical ticket serial & warranty assessment stay preserved!
  const hist = state.jobs.find((j) => j.id === 'job-405')
  assert.equal(hist.serialNumber, 'BL15-2026-0091')
  assert.equal(hist.warrantyStatus, 'in_warranty')
})

test('Warranty calculator handles boundaries, missing/future dates and stays distinct from 30-day repeat window', () => {
  const prod = { id: 'p1', warrantyMonths: 12 }
  const req = Date.parse('2026-06-15T00:00:00Z')
  assert.equal(
    assessProductWarranty({ product: prod, purchaseDate: '2025-06-15', requestDate: req }).status,
    'in_warranty',
  )
  assert.equal(
    assessProductWarranty({ product: prod, purchaseDate: '2025-06-14', requestDate: req }).status,
    'out_of_warranty',
  )
  assert.equal(
    assessProductWarranty({ product: prod, purchaseDate: '', requestDate: req }).status,
    'pending_verification',
  )
  assert.equal(
    assessProductWarranty({ product: prod, purchaseDate: '2027-01-01', requestDate: req }).status,
    'pending_verification',
  )
  assert.equal(
    assessProductWarranty({ product: { id: 'p2', warrantyMonths: 0 }, purchaseDate: '2026-01-01', requestDate: req }).status,
    'pending_verification',
  )
  // Customer 30-day repeat window remains independent from 12-month OEM product warranty
  assert.equal(daysLeft(seed), 22)
})

test('TAT calculations freeze completed tickets, exclude cancelled and flag on-track/at-risk/overdue', () => {
  const H = 3600000
  const base = 1000000000000
  assert.equal(computeTicketTat({ status: 'cancelled', createdAt: base }, base + 100 * H).state, 'excluded')
  assert.equal(computeTicketTat({ status: 'requested', priority: 'High', createdAt: base }, base + 10 * H).state, 'on_track')
  assert.equal(computeTicketTat({ status: 'requested', priority: 'High', createdAt: base }, base + 20 * H).state, 'at_risk')
  assert.equal(computeTicketTat({ status: 'requested', priority: 'Urgent', createdAt: base }, base + 15 * H).state, 'overdue')

  // Completed within target MUST remain resolved_within_target even 1000h later (frozen!)
  const doneWithin = computeTicketTat(
    { status: 'completed', priority: 'High', createdAt: base, completedAt: base + 12 * H },
    base + 1000 * H,
  )
  assert.equal(doneWithin.state, 'resolved_within_target')
  assert.equal(doneWithin.elapsedHours, 12)

  // Completed late stays resolved_late with frozen overdueHours
  const doneLate = computeTicketTat(
    { status: 'completed', priority: 'High', createdAt: base, completedAt: base + 30 * H },
    base + 1000 * H,
  )
  assert.equal(doneLate.state, 'resolved_late')
  assert.equal(doneLate.overdueHours, 6)
})

test('OEM bulk CSV validates serial-product consistency, future dates, service types and prevents duplicate batches', () => {
  let state = buildInitialPlatformState()
  const products = state.products.filter((p) => p.oemId === 'oem-301')
  const units = state.registeredUnits.filter((u) => u.oemId === 'oem-301')
  const now = Date.parse('2026-12-21T12:00:00Z')

  const validSample = validateOemBulkRows({
    ...parseCsv(buildSampleOemBulkCsv(products, units)),
    products,
    units,
    pincodeCoverage: state.pincodeCoverage,
    now,
  })
  assert.equal(validSample.fatalError, '')
  assert.equal(validSample.validRows.length, 2)

  const dirtyCsv = [
    'Model,SerialNumber,PurchaseDate,ServiceType,Customer,Pincode,Address,Priority,Issue',
    'BL-AC15-INV,BLRO-2026-0042,2026-06-01,Repair,Home A,201014,Addr 1,High,Wrong serial for model',
    'BL-AC15-INV,NEW-001,2029-01-01,Repair,Home B,201014,Addr 2,High,Future purchase date',
  ].join('\n')
  const dirty = validateOemBulkRows({
    ...parseCsv(dirtyCsv),
    products,
    units,
    pincodeCoverage: state.pincodeCoverage,
    now,
  })
  assert.equal(dirty.validRows.length, 0)
  assert.equal(dirty.invalidRows.length, 2)

  const countBefore = state.jobs.length
  state = platformReducer(state, {
    type: 'BULK_CREATE_OEM_TICKETS',
    payload: { batchKey: 'oem-b-1', ownerId: 'oem-301', rows: validSample.validRows },
    now,
  })
  assert.equal(state.jobs.length, countBefore + 2)
  state = platformReducer(state, {
    type: 'BULK_CREATE_OEM_TICKETS',
    payload: { batchKey: 'oem-b-1', ownerId: 'oem-301', rows: validSample.validRows },
    now,
  })
  assert.equal(state.jobs.length, countBefore + 2)
})

test('Parts consumption enforces compatibility, non-negative cost and reconciles OEM invoices without double-counting', () => {
  let state = buildInitialPlatformState()
  // Incompatible part (RO filter on AC ticket job-405) must be rejected
  state = platformReducer(state, {
    type: 'ADD_PARTS_USAGE',
    payload: { oemId: 'oem-301', jobId: 'job-405', partId: 'part-603', quantity: 1, unitCost: 890 },
  })
  assert.ok(state.lastError)

  // Negative cost rejected
  state = platformReducer(state, {
    type: 'ADD_PARTS_USAGE',
    payload: { oemId: 'oem-301', jobId: 'job-405', partId: 'part-602', quantity: 1, unitCost: -50 },
  })
  assert.ok(state.lastError)

  // Compatible AC sensor (part-602, ₹620) added to job-405 (existing parts: ₹450, service: ₹299)
  state = platformReducer(state, {
    type: 'ADD_PARTS_USAGE',
    payload: { oemId: 'oem-301', jobId: 'job-405', partId: 'part-602', quantity: 1, unitCost: 620 },
    now: 5000,
  })
  const inv = state.invoices.find((i) => i.jobId === 'job-405')
  assert.equal(inv.partsCost, 450 + 620)
  assert.equal(inv.total, 299 + 450 + 620)
  assert.deepEqual(computeOemInvoiceBreakdown(299, 1070), {
    serviceCharge: 299,
    partsCost: 1070,
    total: 1369,
  })
})

test('OEM ticket assignment syncs to provider and MIS report handles zero denominators safely', () => {
  let state = buildInitialPlatformState()
  state = platformReducer(state, {
    type: 'ASSIGN_TECHNICIAN',
    payload: { jobId: 'job-403', providerId: 'prov-401' },
    now: 9000,
  })
  assert.ok(
    selectJobsForSession(state, { role: 'provider', userId: 'prov-401' }).some(
      (j) => j.id === 'job-403',
    ),
  )

  const emptyMis = computeOemMisReport({ jobs: [], partsUsage: [], invoices: [] })
  assert.equal(emptyMis.completionRate, null)
  assert.equal(emptyMis.avgTatHours, null)
  assert.equal(emptyMis.withinTargetPct, null)

  const oemJobs = selectJobsForSession(state, { role: 'oem', userId: 'oem-301' })
  const mis = computeOemMisReport({
    jobs: oemJobs,
    partsUsage: state.partsUsage,
    invoices: state.invoices,
  })
  assert.equal(mis.total, oemJobs.length)
  assert.equal(mis.partsCost, 450 + 890)
})
