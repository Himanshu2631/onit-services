import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  computeAreasSummary,
  enrichProviderAreas,
  filterProviderAreas,
  groupAreasByCity,
  hasAreaCoordinates,
  mergeSelectedPins,
} from '../src/utils/providerAreas.js'
import { buildInitialPlatformState, platformReducer } from '../src/utils/workflow.js'

test('Enrichment separates selected, available and planned areas without fake coordinates', () => {
  const state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]

  assert.equal(hasAreaCoordinates(state.pincodeCoverage), false)

  const enriched = enrichProviderAreas({
    pincodeCoverage: state.pincodeCoverage,
    provider: p1,
  })
  const summary = computeAreasSummary(enriched)

  assert.equal(summary.selectedCount, 3)
  assert.equal(summary.citiesCount, 2) // Ghaziabad + Noida
  assert.equal(summary.plannedCount, 2)
  assert.equal(summary.allActiveCovered, true)

  const groups = groupAreasByCity(enriched)
  assert.ok(groups.length >= 2)

  // Every seeded Delhi NCR PIN gets verified public locality coordinates for the shared SVG map
  for (const area of enriched) {
    assert.equal(area.hasCoordinates, true, `missing map coordinates for ${area.pincode}`)
    assert.ok(Number.isFinite(area.lat) && Number.isFinite(area.lng))
  }

  // Planned tab returns upcoming locations only
  const planned = filterProviderAreas(enriched, { tab: 'planned' })
  assert.equal(planned.length, 2)
  assert.ok(planned.every((a) => a.status === 'planned'))
})

test('Adding areas prevents duplicates and blocks unsupported/planned PIN codes', () => {
  const state = buildInitialPlatformState()
  const merged = mergeSelectedPins(
    ['201014'],
    ['201014', '201010', '201001', '110092', '999999'],
    state.pincodeCoverage,
  )
  assert.deepEqual(merged, ['201014', '201010'])

  const filtered = filterProviderAreas(
    enrichProviderAreas({
      pincodeCoverage: state.pincodeCoverage,
      provider: { pincodes: ['201014'] },
    }),
    { tab: 'available', search: '201010' },
  )
  assert.equal(filtered.length, 1)
  assert.equal(filtered[0].areaName, 'Vaishali')
})

test('Removing an area respects minimum 1 rule, isolates technicians, and preserves accepted jobs', () => {
  let state = buildInitialPlatformState()
  const p1 = state.serviceProviders[0]
  const p2 = state.serviceProviders[1]
  const p1AcceptedBefore = state.jobs.filter(
    (j) => j.assignedProviderId === p1.id && j.status === 'accepted',
  )

  // Attempt removing last area should fail cleanly in reducer
  const onePinState = platformReducer(state, {
    type: 'UPDATE_PROVIDER_AREAS',
    payload: { providerId: p1.id, pincodes: ['201014'] },
  })
  const zeroAttempt = platformReducer(onePinState, {
    type: 'UPDATE_PROVIDER_AREAS',
    payload: { providerId: p1.id, pincodes: [] },
  })
  assert.ok(zeroAttempt.lastError)
  assert.deepEqual(
    zeroAttempt.serviceProviders.find((p) => p.id === p1.id).pincodes,
    ['201014'],
  )

  // Removing a valid PIN keeps accepted jobs intact and leaves other technician untouched
  state = platformReducer(state, {
    type: 'UPDATE_PROVIDER_AREAS',
    payload: { providerId: p1.id, pincodes: ['201309', '201010'] },
  })
  const p1AcceptedAfter = state.jobs.filter(
    (j) => j.assignedProviderId === p1.id && j.status === 'accepted',
  )
  assert.equal(p1AcceptedAfter.length, p1AcceptedBefore.length)
  assert.deepEqual(
    state.serviceProviders.find((p) => p.id === p2.id).pincodes,
    p2.pincodes,
  )
})
