import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceCatalog } from '../src/data/catalog.js'
import {
  formatDuration,
  formatInrPrice,
  getCategoryStartingPriceLabel,
  getTaskPricing,
  getTaskReviewsSummary,
} from '../src/utils/servicePricing.js'
import { getServiceDurationHours } from '../src/utils/scheduling.js'

test('formatInrPrice applies Indian Rupee formatting accurately', () => {
  assert.equal(formatInrPrice(299), '₹299')
  assert.equal(formatInrPrice(1399), '₹1,399')
  assert.equal(formatInrPrice(125000), '₹1,25,000')
  assert.equal(formatInrPrice(0), '₹0')
  assert.equal(formatInrPrice(null), '')
  assert.equal(formatInrPrice(undefined), '')
  assert.equal(formatInrPrice(-50), '')
})

test('formatDuration formats minutes consistently', () => {
  assert.equal(formatDuration(45), '45 mins')
  assert.equal(formatDuration(60), '60 mins')
  assert.equal(formatDuration(90), '90 mins')
  assert.equal(formatDuration(120), '2 hrs')
  assert.equal(formatDuration(150), '2 hrs 30 mins')
  assert.equal(formatDuration(null, '60 mins'), '60 mins')
})

test('getTaskPricing handles fixed, diagnosis, discount, unit pricing, missing and zero rules honestly', () => {
  const diag = getTaskPricing({
    name: 'Cooling check',
    price: 299,
    inspectionFee: 299,
    pricingType: 'diagnosis',
    durationMinutes: 60,
  })
  assert.equal(diag.displayPrice, '₹299')
  assert.equal(diag.isDiagnosis, false)
  assert.equal(diag.isPriceAfterInspection, false)
  assert.equal(diag.numericPrice, 299)
  assert.equal(diag.durationLabel, '60 mins')

  const fixed = getTaskPricing({
    name: 'AC installation',
    price: 1399,
    pricingType: 'fixed',
    durationMinutes: 120,
  })
  assert.equal(fixed.displayPrice, '₹1,399')
  assert.equal(fixed.label, 'Fixed price')
  assert.equal(fixed.isDiagnosis, false)
  assert.equal(fixed.durationLabel, '2 hrs')

  const bundle = getTaskPricing({
    name: 'Foam-jet service (2 ACs)',
    price: 1150,
    originalPrice: 1250,
    pricingType: 'fixed',
    durationMinutes: 120,
    quantity: 2,
    unitLabel: 'AC',
    promotionalLabel: 'Free gas check',
  })
  assert.equal(bundle.hasDiscount, true)
  assert.equal(bundle.originalPriceFormatted, '₹1,250')
  assert.equal(bundle.unitPriceFormatted, '₹575 per AC')
  assert.equal(bundle.promotionalLabel, 'Free gas check')

  const quote = getTaskPricing({ name: 'Custom wiring', price: null, priceType: 'quotation' })
  assert.equal(quote.displayPrice, 'Price after diagnosis')
  assert.equal(quote.isPriceAfterInspection, true)

  const zeroNonFree = getTaskPricing({ name: 'Unknown', price: 0 })
  assert.equal(zeroNonFree.displayPrice, 'Price after diagnosis')
  assert.equal(zeroNonFree.isFree, false)

  const freeTask = getTaskPricing({ name: 'Promo check', price: 0, isFree: true })
  assert.equal(freeTask.displayPrice, 'Free')
  assert.equal(freeTask.isFree, true)
})

test('All nine service categories expose extended schema fields and valid pricing', () => {
  assert.equal(serviceCatalog.length, 9)
  const expectedIds = [
    'electrician',
    'plumber',
    'carpenter',
    'ro-services',
    'kitchen-appliances',
    'ac-services',
    'cctv',
    'digital-lock',
    'pick-and-drop',
  ]
  for (const id of expectedIds) {
    const svc = serviceCatalog.find((s) => s.id === id)
    assert.ok(svc, `Missing service category: ${id}`)
    assert.ok(Array.isArray(svc.tasks) && svc.tasks.length > 0, `Category ${id} has no tasks`)
    const startingLabel = getCategoryStartingPriceLabel(svc)
    assert.match(startingLabel, /^From ₹[\d,]+$/)
    for (const task of svc.tasks) {
      assert.equal(task.serviceId, task.id)
      assert.equal(task.serviceName, task.name)
      assert.equal(task.categoryId, id)
      assert.ok(task.serviceGroup)
      assert.ok(['fixed', 'diagnosis', 'quotation'].includes(task.pricingType))
      assert.ok(Number(task.durationMinutes) > 0)
      assert.ok(Array.isArray(task.inclusions) && task.inclusions.length > 0)
      assert.ok(Array.isArray(task.exclusions) && task.exclusions.length > 0)
      const pricing = getTaskPricing(task)
      assert.ok(pricing.displayPrice !== '₹0', `Task ${task.id} must not display ₹0`)
      assert.ok(pricing.durationLabel.length > 0)
      assert.equal(getServiceDurationHours(svc, task), task.durationMinutes / 60)
    }
  }
})

test('AC Services configures the three ordered service groups with valid tasks', () => {
  const ac = serviceCatalog.find((s) => s.id === 'ac-services')
  assert.ok(ac)
  assert.deepEqual(
    ac.serviceGroups.map((g) => g.name),
    ['Repairs', 'Services & Cleaning', 'Installation/Uninstallation'],
  )
  for (const group of ac.serviceGroups) {
    const groupTasks = group.taskIds.map((tid) => ac.tasks.find((t) => t.id === tid)).filter(Boolean)
    assert.ok(groupTasks.length > 0, `Group ${group.id} must map to at least one approved task`)
    assert.match(getCategoryStartingPriceLabel({ tasks: groupTasks }), /^From ₹[\d,]+$/)
  }
})

test('getCategoryStartingPriceLabel falls back when no positive prices exist', () => {
  assert.equal(getCategoryStartingPriceLabel({ tasks: [{ price: null }] }), 'Price after diagnosis')
  assert.equal(getCategoryStartingPriceLabel({ tasks: [{ price: 0, isFree: true }] }), 'Free')
})

test('getTaskReviewsSummary uses only approved reviews and reports New service when empty', () => {
  const empty = getTaskReviewsSummary(
    { id: 'elec-fan', name: 'Fan or light repair' },
    'electrician',
    [],
    [],
    [],
  )
  assert.equal(empty.isNew, true)
  assert.equal(empty.reviewCount, 0)
  assert.equal(empty.averageRating, null)

  const summary = getTaskReviewsSummary(
    { id: 'ac-cleaning', name: 'AC cleaning' },
    'ac-services',
    [
      { id: 'r1', jobId: 'j1', serviceId: 'ac-services', customerId: 'c1', stars: 5, comment: 'Great', moderationStatus: 'approved', createdAt: 100 },
      { id: 'r2', jobId: 'j2', serviceId: 'ac-services', customerId: 'c1', stars: 4, comment: 'Good', moderationStatus: 'approved', createdAt: 200 },
      { id: 'r3', jobId: 'j3', serviceId: 'ac-services', customerId: 'c1', stars: 1, comment: 'Pending', moderationStatus: 'pending', createdAt: 300 },
    ],
    [
      { id: 'j1', serviceId: 'ac-services', taskId: 'ac-cleaning' },
      { id: 'j2', serviceId: 'ac-services', taskId: 'ac-cleaning' },
      { id: 'j3', serviceId: 'ac-services', taskId: 'ac-cleaning' },
    ],
    [{ id: 'c1', name: 'Aarav Sharma' }],
  )
  assert.equal(summary.isNew, false)
  assert.equal(summary.reviewCount, 2)
  assert.equal(summary.averageRating, 4.5)
  assert.equal(summary.items[0].author, 'Aarav')
})
