import { test } from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog } from '../src/data/catalog.js'
import {
  buildSampleBulkCsv,
  csvEscape,
  parseCsv,
  validateBulkCsvRows,
} from '../src/utils/csv.js'
import {
  computeClientKpis,
  computeReportSummary,
  getInvoiceDisplayStatus,
} from '../src/utils/clientAnalytics.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectInvoicesForSession,
  selectJobsForSession,
  selectSitesForClient,
} from '../src/utils/workflow.js'

test('Corporate client record isolation keeps client-201 separate from other clients and roles', () => {
  const state = buildInitialPlatformState()
  const client1 = { role: 'client', userId: 'client-201' }
  const client2 = { role: 'client', userId: 'client-202' }
  const jobs1 = selectJobsForSession(state, client1)
  const jobs2 = selectJobsForSession(state, client2)
  assert.ok(jobs1.length >= 4)
  assert.ok(jobs1.every((j) => j.ownerRole === 'client' && j.ownerId === 'client-201'))
  assert.ok(jobs2.every((j) => j.ownerId === 'client-202'))
})

test('Site filtering, KPI calculations and invoice display statuses derive accurately from shared data', () => {
  const state = buildInitialPlatformState()
  const now = new Date('2026-12-21T12:00:00+05:30').getTime()
  const clientSession = { role: 'client', userId: 'client-201' }
  const allJobs = selectJobsForSession(state, clientSession)
  const invoices = selectInvoicesForSession(state, clientSession)

  const kpisAll = computeClientKpis(allJobs, invoices, now)
  assert.equal(kpisAll.total, allJobs.length)
  assert.equal(kpisAll.active + kpisAll.resolved + kpisAll.cancelled, allJobs.length)
  assert.equal(kpisAll.outstandingAmount, 249 + 349)
  assert.equal(kpisAll.overdueCount, 1)

  const siteAJobs = allJobs.filter((j) => j.siteId === 'site-201-a')
  const kpisA = computeClientKpis(siteAJobs, invoices, now)
  assert.ok(kpisA.total < kpisAll.total)
  assert.equal(kpisA.outstandingAmount, 249)

  assert.equal(getInvoiceDisplayStatus(invoices.find((i) => i.id === 'inv-1004'), now), 'paid')
  assert.equal(getInvoiceDisplayStatus(invoices.find((i) => i.id === 'inv-1002'), now), 'unpaid')
  assert.equal(getInvoiceDisplayStatus(invoices.find((i) => i.id === 'inv-1005'), now), 'overdue')
})

test('Confirmation ID lookup via submissionKey resolves exact created corporate ticket ID', () => {
  let state = buildInitialPlatformState()
  const submissionKey = 'test-unique-sub-key-77'
  state = platformReducer(state, {
    type: 'CREATE_CLIENT_TICKET',
    payload: {
      ownerId: 'client-201',
      siteId: 'site-201-a',
      siteLabel: 'Sector 62 HQ — Floor 3',
      serviceId: 'ac-services',
      taskIndex: 0,
      pincode: '201309',
      areaIndex: 1,
      priority: 'High',
      description: 'Server room cooling check',
      submissionKey,
    },
    now: 1000,
  })
  const created = state.jobs.find((j) => j.submissionKey === submissionKey)
  assert.ok(created)
  assert.equal(created.source, 'client')
  assert.equal(created.priority, 'High')

  // Replaying same submissionKey never duplicates the ticket
  const count = state.jobs.length
  state = platformReducer(state, {
    type: 'CREATE_CLIENT_TICKET',
    payload: {
      ownerId: 'client-201',
      serviceId: 'ac-services',
      submissionKey,
    },
    now: 2000,
  })
  assert.equal(state.jobs.length, count)
})

test('CSV parser handles UTF-8 BOM, quoted commas, CRLF and neutralizes formula injection on export', () => {
  const raw = '\uFEFFSite,Service,Pincode,Priority,Issue\r\n"Sector 62 HQ — Floor 3","AC Services",201309,High,"Low cooling, check filter"\r\n\r\n'
  const parsed = parseCsv(raw)
  assert.equal(parsed.unclosedQuote, false)
  assert.equal(parsed.records.length, 1)
  assert.equal(parsed.records[0].data.Issue, 'Low cooling, check filter')
  assert.equal(csvEscape('=SUM(A1:A2)'), "'=SUM(A1:A2)")
})

test('Sample CSV validates cleanly and invalid rows report exact errors including PIN mismatch and duplicates', () => {
  const state = buildInitialPlatformState()
  const sites = selectSitesForClient(state, 'client-201')
  const sampleCsv = buildSampleBulkCsv(sites, serviceCatalog)
  const parsedSample = parseCsv(sampleCsv)
  const checkedSample = validateBulkCsvRows({
    headers: parsedSample.headers,
    records: parsedSample.records,
    sites,
    serviceCatalog,
    pincodeCoverage: state.pincodeCoverage,
  })
  assert.equal(checkedSample.fatalError, '')
  assert.equal(checkedSample.validRows.length, 3)
  assert.equal(checkedSample.invalidRows.length, 0)

  const dirtyCsv = [
    'Site,Service,Pincode,Priority,Issue',
    'Sector 62 HQ — Floor 3,AC Services,201014,High,PIN mismatch test',
    'Unknown Site,AC Services,201014,High,Missing site test',
    'Vaishali Annex,Plumber,201010,Low,Duplicate leak',
    'Vaishali Annex,Plumber,201010,Low,Duplicate leak',
    'Vaishali Annex,Bad Service,201010,Extreme,Invalid service & priority',
  ].join('\n')
  const parsedDirty = parseCsv(dirtyCsv)
  const checkedDirty = validateBulkCsvRows({
    headers: parsedDirty.headers,
    records: parsedDirty.records,
    sites,
    serviceCatalog,
    pincodeCoverage: state.pincodeCoverage,
  })
  assert.equal(checkedDirty.validRows.length, 1)
  assert.equal(checkedDirty.invalidRows.length, 4)
})

test('Bulk import creates unique tickets, prevents duplicate batches and syncs with providers', () => {
  let state = buildInitialPlatformState()
  const sites = selectSitesForClient(state, 'client-201')
  const checked = validateBulkCsvRows({
    ...parseCsv(buildSampleBulkCsv(sites, serviceCatalog)),
    sites,
    serviceCatalog,
    pincodeCoverage: state.pincodeCoverage,
  })
  const beforeCount = state.jobs.length
  const batchKey = 'batch-test-001'

  state = platformReducer(state, {
    type: 'BULK_CREATE_CLIENT_TICKETS',
    payload: { batchKey, ownerId: 'client-201', rows: checked.validRows },
    now: 5000,
  })
  assert.equal(state.jobs.length, beforeCount + 3)
  assert.equal(state.lastBatchResult?.count, 3)
  assert.equal(new Set(state.lastBatchResult?.createdIds).size, 3)

  // Replay exact batchKey — must NOT duplicate tickets!
  state = platformReducer(state, {
    type: 'BULK_CREATE_CLIENT_TICKETS',
    payload: { batchKey, ownerId: 'client-201', rows: checked.validRows },
    now: 6000,
  })
  assert.equal(state.jobs.length, beforeCount + 3)
  assert.ok(state.lastError)

  // Assign first imported ticket to eligible provider -> updates both dashboards
  const firstId = state.lastBatchResult.createdIds[0]
  state = platformReducer(state, {
    type: 'ASSIGN_TECHNICIAN',
    payload: { jobId: firstId, providerId: 'prov-401' },
    now: 7000,
  })
  assert.ok(
    selectJobsForSession(state, { role: 'provider', userId: 'prov-401' }).some(
      (j) => j.id === firstId,
    ),
  )
})

test('Archiving or editing a corporate site preserves historical ticket snapshots', () => {
  let state = buildInitialPlatformState()
  const originalJob = state.jobs.find((j) => j.id === 'job-301')
  state = platformReducer(state, {
    type: 'UPDATE_CLIENT_SITE',
    payload: {
      id: 'site-201-a',
      name: 'Renamed HQ Tower',
      city: 'Noida',
      address: 'New Street 123',
      pincode: '201014',
      areaIndex: 0,
    },
  })
  state = platformReducer(state, {
    type: 'ARCHIVE_CLIENT_SITE',
    payload: { id: 'site-201-a', clientId: 'client-201', archived: true },
  })
  const afterJob = state.jobs.find((j) => j.id === 'job-301')
  assert.equal(afterJob.siteLabel, originalJob.siteLabel)
  assert.equal(afterJob.pincode, originalJob.pincode)
  assert.equal(
    selectSitesForClient(state, 'client-201').find((s) => s.id === 'site-201-a')?.archived,
    true,
  )
})

test('Report calculations handle zero denominators and genuine timestamps accurately', () => {
  const empty = computeReportSummary([], [])
  assert.equal(empty.total, 0)
  assert.equal(empty.completionRate, null)
  assert.equal(empty.avgResolutionHours, null)

  const jobs = [
    { id: 'a', serviceId: 'ac-services', status: 'completed', createdAt: 0, completedAt: 3600000 * 4 },
    { id: 'b', serviceId: 'ac-services', status: 'completed', createdAt: 0, completedAt: 3600000 * 8 },
    { id: 'c', serviceId: 'plumber', status: 'requested', createdAt: 0, completedAt: null },
  ]
  const summary = computeReportSummary(jobs, [])
  assert.equal(summary.total, 3)
  assert.equal(summary.completionRate, 67)
  assert.equal(summary.avgResolutionHours, 6)
  assert.equal(summary.resolutionSampleCount, 2)
})
