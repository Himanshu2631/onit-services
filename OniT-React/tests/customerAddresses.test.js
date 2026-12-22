import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAddressPayload,
  composeAddressLine,
  createEmptyAddressDraft,
  draftFromAddress,
  formatAddressDisplay,
  isAddressDraftDirty,
  resolveAddressCoverage,
  sortCustomerAddresses,
  validateAddressDraft,
} from '../src/utils/customerAddresses.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectAddressesForCustomer,
} from '../src/utils/workflow.js'

test('resolveAddressCoverage classifies active, pending, outside, and incomplete PINs honestly', () => {
  const { pincodeCoverage } = buildInitialPlatformState()

  const active = resolveAddressCoverage('201014', pincodeCoverage)
  assert.equal(active.status, 'available')
  assert.equal(active.label, 'Service available')
  assert.equal(active.areaName, 'Indirapuram')
  assert.equal(active.city, 'Ghaziabad')

  const pending = resolveAddressCoverage('201001', pincodeCoverage)
  assert.equal(pending.status, 'pending')
  assert.equal(pending.label, 'Service not yet available')

  const outside = resolveAddressCoverage('560001', pincodeCoverage)
  assert.equal(outside.status, 'outside')
  assert.equal(outside.label, 'Outside current coverage')

  assert.equal(resolveAddressCoverage('2010', pincodeCoverage).status, 'incomplete')
  assert.equal(resolveAddressCoverage('', pincodeCoverage).status, 'incomplete')
})

test('formatAddressDisplay eliminates duplicate locality/city without modifying stored records', () => {
  const { pincodeCoverage, savedAddresses } = buildInitialPlatformState()
  const home = savedAddresses.find((a) => a.id === 'addr-101')
  const work = savedAddresses.find((a) => a.id === 'addr-102')
  const homeBefore = home.addressLine

  const homeFmt = formatAddressDisplay(home, pincodeCoverage)
  assert.equal(homeFmt.primaryLine, 'Tower B, Flat 804, Sample Residency')
  assert.equal(homeFmt.locationLine, 'Indirapuram, Ghaziabad – 201014')
  assert.equal(home.addressLine, homeBefore)

  const workFmt = formatAddressDisplay(work, pincodeCoverage)
  assert.equal(workFmt.primaryLine, 'Suite 210, Sample Tech Park')
  assert.equal(workFmt.locationLine, 'Noida Sector 62 – 201309')

  const unknownFmt = formatAddressDisplay(
    { addressLine: '12 MG Road, Bengaluru', pincode: '560001' },
    pincodeCoverage,
  )
  assert.equal(unknownFmt.primaryLine, '12 MG Road, Bengaluru')
  assert.equal(unknownFmt.locationLine, '560001')
  assert.equal(unknownFmt.coverage.status, 'outside')
})

test('empty draft has no hardcoded 201014 and validation allows valid outside-coverage PINs', () => {
  const empty = createEmptyAddressDraft()
  assert.equal(empty.pincode, '')
  assert.equal(empty.label, 'Home')
  assert.equal(validateAddressDraft(empty).valid, false)

  const validOutside = {
    label: 'Other',
    pincode: '560001',
    unit: 'Flat 12',
    building: 'Palm Grove',
    street: 'MG Road',
    landmark: 'Metro Gate 2',
    isDefault: false,
  }
  assert.equal(validateAddressDraft(validOutside).valid, true)
  assert.equal(
    composeAddressLine(validOutside),
    'Flat 12, Palm Grove, MG Road, Near Metro Gate 2',
  )
  assert.equal(isAddressDraftDirty(validOutside, empty), true)
  assert.equal(isAddressDraftDirty(empty, empty), false)
})

test('address lifecycle persists, promotes default, isolates owners, and preserves booking history', () => {
  let state = buildInitialPlatformState()
  const cust1 = state.customers[0].id
  const cust2 = state.customers[1].id
  const jobsSnapshot = structuredClone(state.jobs)

  // Add outside-coverage address without defaulting to areaIndex 0
  const addPayload = buildAddressPayload(
    {
      label: 'Other',
      pincode: '560001',
      unit: '4B',
      building: 'Oak Residency',
      street: 'Indiranagar',
      landmark: '',
      isDefault: true,
    },
    { ownerId: cust1, pinCoverage: state.pincodeCoverage },
  )
  assert.equal(addPayload.areaIndex, null)
  state = platformReducer(state, { type: 'ADD_ADDRESS', payload: addPayload })
  const cust1AfterAdd = sortCustomerAddresses(selectAddressesForCustomer(state, cust1))
  assert.equal(cust1AfterAdd[0].label, 'Other')
  assert.equal(cust1AfterAdd[0].isDefault, true)
  assert.equal(cust1AfterAdd[0].areaIndex, null)

  // Customer 2 remains strictly isolated
  assert.equal(selectAddressesForCustomer(state, cust2).some((a) => a.pincode === '560001'), false)

  // Edit Work address and promote to default
  const work = cust1AfterAdd.find((a) => a.id === 'addr-102')
  const editDraft = { ...draftFromAddress(work, state.pincodeCoverage), isDefault: true, landmark: 'Gate 3' }
  const editPayload = buildAddressPayload(editDraft, {
    ownerId: cust1,
    editingId: work.id,
    pinCoverage: state.pincodeCoverage,
  })
  state = platformReducer(state, { type: 'UPDATE_ADDRESS', payload: editPayload })
  const cust1AfterEdit = sortCustomerAddresses(selectAddressesForCustomer(state, cust1))
  assert.equal(cust1AfterEdit[0].id, 'addr-102')
  assert.equal(cust1AfterEdit[0].isDefault, true)
  assert.equal(cust1AfterEdit.filter((a) => a.isDefault).length, 1)

  // Delete current default -> automatically promotes a replacement default
  state = platformReducer(state, {
    type: 'DELETE_ADDRESS',
    payload: { id: 'addr-102', ownerId: cust1 },
  })
  const cust1AfterDelete = selectAddressesForCustomer(state, cust1)
  assert.equal(cust1AfterDelete.some((a) => a.id === 'addr-102'), false)
  assert.equal(cust1AfterDelete.filter((a) => a.isDefault).length, 1)

  // Historical bookings remain 100% untouched
  assert.deepEqual(state.jobs, jobsSnapshot)
})
