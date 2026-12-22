import { test } from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog } from '../src/data/catalog.js'
import {
  buildCoverageDirectoryRows,
  enrichCoverageLocations,
  filterCoverageLocations,
  getCoverageSuggestions,
  getCoverageTabCounts,
  groupCoverageByCity,
  hasGeographicCoordinates,
  resolveCoverageLookup,
  resolveInitialCoveragePin,
} from '../src/utils/corporateCoverage.js'
import {
  COVERAGE_COORDINATES,
  projectLatLngToPercent,
} from '../src/data/coverageCoordinates.js'
import { buildInitialPlatformState } from '../src/utils/workflow.js'

const COVERAGE = [
  { pincode: '201014', areaName: 'Indirapuram', city: 'Ghaziabad', active: true, serviceIds: ['electrician', 'ac-services'] },
  { pincode: '201309', areaName: 'Noida Sector 62', city: 'Noida', active: true, serviceIds: ['electrician'] },
  { pincode: '201001', areaName: 'Raj Nagar', city: 'Ghaziabad', active: false, serviceIds: ['ac-services'] },
]

const PROVIDERS = [
  { id: 'p1', name: 'Pro 1', skills: ['electrician', 'ac-services'], pincodes: ['201014', '201309'], availability: 'available' },
  { id: 'p2', name: 'Pro 2', skills: ['electrician'], pincodes: ['201014'], availability: 'available' },
  { id: 'p3', name: 'Pro 3', skills: ['ac-services'], pincodes: ['201014'], availability: 'unavailable' },
]

test('resolveCoverageLookup handles active, pending, unsupported, invalid PIN, and service_unavailable', () => {
  const invalid = resolveCoverageLookup({ query: '2010', pincodeCoverage: COVERAGE, providers: PROVIDERS, serviceCatalog })
  assert.equal(invalid.status, 'invalid_pin')
  assert.equal(invalid.error, 'Enter a valid 6-digit PIN code.')

  const unsupported = resolveCoverageLookup({ query: '999999', pincodeCoverage: COVERAGE, providers: PROVIDERS, serviceCatalog })
  assert.equal(unsupported.status, 'unsupported')

  const pending = resolveCoverageLookup({ query: '201001', pincodeCoverage: COVERAGE, providers: PROVIDERS, serviceCatalog })
  assert.equal(pending.status, 'pending')

  const active = resolveCoverageLookup({ query: '201014', pincodeCoverage: COVERAGE, providers: PROVIDERS, serviceCatalog })
  assert.equal(active.status, 'active')
  assert.equal(active.eligibleCount, 2) // p3 unavailable excluded
  assert.equal(active.mappedCount, 2)

  // Area name lookup
  const byArea = resolveCoverageLookup({ query: 'Noida Sector 62', pincodeCoverage: COVERAGE, providers: PROVIDERS, serviceCatalog })
  assert.equal(byArea.status, 'active')
  assert.equal(byArea.pincode, '201309')

  // Service unmapped in active area
  const unmapped = resolveCoverageLookup({
    query: '201309',
    serviceId: 'ac-services',
    pincodeCoverage: COVERAGE,
    providers: PROVIDERS,
    serviceCatalog,
  })
  assert.equal(unmapped.status, 'service_unavailable')
})

test('directory rows, suggestions, city grouping, and coordinate check derive strictly from dataset', () => {
  assert.equal(getCoverageSuggestions(COVERAGE, 'ghaziabad').length, 2)
  assert.deepEqual(getCoverageTabCounts(COVERAGE), { all: 3, active: 2, pending: 1 })
  assert.equal(hasGeographicCoordinates(COVERAGE), false)

  const pendingRows = buildCoverageDirectoryRows({ pincodeCoverage: COVERAGE, providers: PROVIDERS, statusTab: 'pending' })
  assert.equal(pendingRows.length, 1)
  assert.equal(pendingRows[0].eligibleCount, null) // pending shows null instead of misleading 0

  const groups = groupCoverageByCity(COVERAGE)
  assert.equal(groups.length, 2)

  const sites = [
    { id: 's1', pincode: '201309', isDefault: true, archived: false },
    { id: 's2', pincode: '201014', isDefault: false, archived: false },
  ]
  assert.equal(resolveInitialCoveragePin({ selectedSiteId: 's2', sites, pincodeCoverage: COVERAGE }), '201014')
  assert.equal(resolveInitialCoveragePin({ selectedSiteId: 'all', sites, pincodeCoverage: COVERAGE }), '201309')
})

test('seeded platform coverage dataset reconciles without fake coordinates', () => {
  const state = buildInitialPlatformState()
  assert.equal(hasGeographicCoordinates(state.pincodeCoverage), false)
  const counts = getCoverageTabCounts(state.pincodeCoverage)
  assert.equal(counts.all, 5)
  assert.equal(counts.active, 3)
  assert.equal(counts.pending, 2)

  const ind = resolveCoverageLookup({
    query: '201014',
    pincodeCoverage: state.pincodeCoverage,
    providers: state.serviceProviders,
    serviceCatalog,
  })
  assert.equal(ind.status, 'active')
  assert.ok(ind.eligibleCount > 0)
  assert.equal(ind.mappedCount, 9)
})

test('enrichCoverageLocations attaches verified Delhi NCR coordinates and deduplicates eligible professionals', () => {
  const state = buildInitialPlatformState()
  const enriched = enrichCoverageLocations({
    pincodeCoverage: state.pincodeCoverage,
    providers: state.serviceProviders,
    serviceCatalog,
    coordinatesByPin: COVERAGE_COORDINATES,
  })

  assert.equal(enriched.length, 5)
  for (const loc of enriched) {
    assert.equal(loc.hasCoordinates, true)
    assert.ok(loc.lat > 28.5 && loc.lat < 28.8)
    assert.ok(loc.lng > 77.2 && loc.lng < 77.6)
  }

  // Pending locations never report fake eligible counts or service breakdowns
  const pending = enriched.filter((l) => !l.active)
  assert.equal(pending.length, 2)
  for (const loc of pending) {
    assert.equal(loc.eligibleCount, null)
    assert.deepEqual(loc.serviceBreakdown, [])
  }

  // Active locations never double-count multi-skill technicians
  const noida = enriched.find((l) => l.pincode === '201309')
  const sumPerService = noida.serviceBreakdown.reduce((s, r) => s + r.eligibleCount, 0)
  assert.ok(noida.eligibleCount <= sumPerService)

  // Synchronized filtering
  assert.equal(filterCoverageLocations({ locations: enriched, statusFilter: 'active' }).length, 3)
  assert.equal(filterCoverageLocations({ locations: enriched, statusFilter: 'pending' }).length, 2)
  assert.equal(filterCoverageLocations({ locations: enriched, serviceId: 'ac-services' }).every((l) => l.active), true)
  assert.deepEqual(
    filterCoverageLocations({ locations: enriched, query: '201001' }).map((l) => l.areaName),
    ['Raj Nagar'],
  )
  assert.equal(
    filterCoverageLocations({ locations: enriched, query: '999999' }).length,
    0,
  )

  // Percentage projection places all 5 localities distinctly within bounds
  const points = enriched.map((l) => ({
    pincode: l.pincode,
    ...projectLatLngToPercent(l.lat, l.lng),
  }))
  for (const pt of points) {
    assert.ok(pt.xPct >= 4 && pt.xPct <= 96)
    assert.ok(pt.yPct >= 6 && pt.yPct <= 94)
  }
  const uniqueKeys = new Set(points.map((p) => `${p.xPct},${p.yPct}`))
  assert.equal(uniqueKeys.size, 5)
})
