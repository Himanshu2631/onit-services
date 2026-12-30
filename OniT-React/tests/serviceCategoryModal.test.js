import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getServiceById, serviceCatalog } from '../src/data/catalog.js'
import {
  SERVICE_THUMB_MAP,
  TASK_ICON_MAP,
  TASK_IMAGE_BY_SERVICE_TASK,
  TASK_IMAGE_MAP,
  getTaskIconName,
  getTaskImageSrc,
  groupTasksForModal,
} from '../src/utils/taskMedia.js'
import {
  buildBookingHandoffPayload,
  getMissingRequiredFields,
  mergeBookingDraftOnTaskChange,
  resolveTaskIndex,
  revalidatePreferredProvider,
} from '../src/utils/serviceDetails.js'
import { getSearchSuggestions } from '../src/utils/servicesPage.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC_TASK_IMAGES_DIR = path.resolve(__dirname, '../public/task-images')

test('all 9 categories and all 27 tasks have centralized media, icon, and disk-verified WebP mappings', () => {
  assert.equal(serviceCatalog.length, 9)
  const diskFiles = new Set(
    fs.readdirSync(PUBLIC_TASK_IMAGES_DIR).filter((f) => /\.(webp|jpg|png)$/.test(f)),
  )
  const usedFiles = new Set()
  let totalTasks = 0

  for (const svc of serviceCatalog) {
    assert.ok(SERVICE_THUMB_MAP[svc.id], `missing thumb map for ${svc.id}`)
    for (const task of svc.tasks) {
      totalTasks += 1
      const compositeKey = `${svc.id}:${task.id}`
      assert.ok(compositeKey in TASK_IMAGE_BY_SERVICE_TASK, `missing composite key ${compositeKey}`)
      assert.ok(task.id in TASK_IMAGE_MAP, `missing TASK_IMAGE_MAP slot for ${task.id}`)
      const src = getTaskImageSrc(task.id, svc.id)
      assert.match(src, /^\/task-images\/[a-z0-9-]+\.(webp|jpg|png)$/)
      const filename = src.replace('/task-images/', '')
      assert.ok(diskFiles.has(filename), `missing file on disk: ${filename}`)
      usedFiles.add(filename)

      assert.ok(TASK_ICON_MAP[task.id], `missing TASK_ICON_MAP icon for ${task.id}`)
      assert.equal(getTaskIconName(task.id), TASK_ICON_MAP[task.id])
      assert.ok(Number.isFinite(task.price) && task.price > 0)
    }
  }

  for (const svc of serviceCatalog) {
    for (const task of svc.tasks) {
      for (const opt of task.repairOptions || []) {
        const optFile = String(opt.image || '').replace('/task-images/', '')
        assert.ok(diskFiles.has(optFile), `missing repair option image on disk: ${optFile}`)
        usedFiles.add(optFile)
      }
    }
  }

  assert.equal(totalTasks, 29)
  assert.equal(usedFiles.size, 33, 'every task and repair option should map to a unique image file')
  assert.equal(diskFiles.size, 33, 'no orphan unused task images on disk')
})

test('getTaskImageSrc enforces composite serviceId:taskId pairing and returns empty fallback when missing', () => {
  assert.equal(getTaskImageSrc('ac-cleaning', 'ac-services'), '/task-images/ac-clean.webp')
  assert.equal(getTaskImageSrc('ac-cleaning'), '/task-images/ac-clean.webp')
  // Mismatched serviceId must return empty string to trigger Lucide fallback
  assert.equal(getTaskImageSrc('ac-cleaning', 'plumber'), '')
  // Unknown or blank task IDs return empty string
  assert.equal(getTaskImageSrc('does-not-exist', 'electrician'), '')
  assert.equal(getTaskImageSrc(''), '')
  assert.equal(getTaskIconName('does-not-exist'), 'Wrench')
})

test('non-first task selection preserves exact task ID, price, PIN and preferred provider', () => {
  const electrician = getServiceById('electrician')
  const socketIdx = electrician.tasks.findIndex((t) => t.id === 'elec-socket')
  assert.equal(socketIdx, 1)
  assert.equal(electrician.tasks[socketIdx].price, 149)

  const payload = buildBookingHandoffPayload({
    service: electrician,
    taskIndex: resolveTaskIndex(electrician, { taskId: 'elec-socket' }),
    pin: '201309',
    areaIndex: 1,
    preferredProviderId: 'prov-405',
    autoAssign: false,
    query: 'Switch or socket',
  })

  assert.equal(payload.serviceId, 'electrician')
  assert.equal(payload.taskId, 'elec-socket')
  assert.equal(payload.taskIndex, 1)
  assert.equal(payload.initialStep, 1) // Skips repeated service/task selection
  assert.equal(payload.pin, '201309')
  assert.equal(payload.preferredProviderId, 'prov-405')
})

test('mergeBookingDraftOnTaskChange preserves compatible booking state and chosen provider', () => {
  const ac = getServiceById('ac-services')
  const acInstall = ac.tasks.find((t) => t.id === 'ac-install')
  const existingDraft = {
    serviceId: 'ac-services',
    taskId: 'ac-cooling',
    taskIndex: 0,
    areaIndex: 1,
    pinCode: '201309',
    description: 'Split AC making rattling sound',
    formValues: { acType: 'Split AC', units: '2' },
    dayOffset: 1,
    slotIndex: 2,
    custName: 'Aarav Sharma',
    custMobile: '9876543210',
    addressLine: 'Tower B, Sector 62, Noida',
    selectedAddressId: 'addr-2',
    preferredProviderId: 'prov-401',
    autoAssign: false,
  }

  // Same category task change preserves formValues and preferred provider
  const sameCatPayload = mergeBookingDraftOnTaskChange(existingDraft, {
    service: ac,
    task: acInstall,
    taskIndex: 2,
    pin: '201309',
    areaIndex: 1,
  })
  assert.equal(sameCatPayload.serviceId, 'ac-services')
  assert.equal(sameCatPayload.taskId, 'ac-install')
  assert.equal(sameCatPayload.taskIndex, 2)
  assert.equal(sameCatPayload.initialStep, 1)
  assert.equal(sameCatPayload.preferredProviderId, 'prov-401')
  assert.deepEqual(sameCatPayload.draft.formValues, { acType: 'Split AC', units: '2' })
  assert.equal(sameCatPayload.draft.dayOffset, 1)
  assert.equal(sameCatPayload.draft.slotIndex, 2)
  assert.equal(sameCatPayload.draft.addressLine, 'Tower B, Sector 62, Noida')

  // Cross-category change resets service-specific formValues while keeping schedule/contact/pro
  const plumber = getServiceById('plumber')
  const drainTask = plumber.tasks.find((t) => t.id === 'plumb-drain')
  const crossCatPayload = mergeBookingDraftOnTaskChange(existingDraft, {
    service: plumber,
    task: drainTask,
    taskIndex: 1,
    pin: '201309',
    areaIndex: 1,
  })
  assert.equal(crossCatPayload.serviceId, 'plumber')
  assert.equal(crossCatPayload.taskId, 'plumb-drain')
  assert.deepEqual(crossCatPayload.draft.formValues, {})
  assert.equal(crossCatPayload.preferredProviderId, 'prov-401') // never silently replaced
  assert.equal(crossCatPayload.draft.custName, 'Aarav Sharma')
})

test('getMissingRequiredFields detects only unfilled mandatory fields', () => {
  const customService = {
    id: 'test-svc',
    formFields: [
      { id: 'brand', label: 'Brand', required: true },
      { id: 'model', label: 'Model', required: false },
      { id: 'units', label: 'Units', required: true },
    ],
  }
  const missingInitial = getMissingRequiredFields(customService, {})
  assert.deepEqual(
    missingInitial.map((f) => f.id),
    ['brand', 'units'],
  )

  const missingPartial = getMissingRequiredFields(customService, { brand: 'LG', units: '   ' })
  assert.deepEqual(
    missingPartial.map((f) => f.id),
    ['units'],
  )

  const missingNone = getMissingRequiredFields(customService, { brand: 'LG', units: '2' })
  assert.deepEqual(missingNone, [])
})

test('revalidatePreferredProvider preserves eligible pro and warns for ineligible pro', () => {
  const pinCoverage = [{ pincode: '201014', areaName: 'Indirapuram', active: true }]
  const providers = [
    {
      id: 'prov-1',
      name: 'Arjun Mehta',
      skills: ['ac-services'],
      pincodes: ['201014'],
      availability: 'available',
      baseOpenJobs: 0,
      maxOpenJobs: 3,
    },
    {
      id: 'prov-2',
      name: 'Vikram Rao',
      skills: ['plumber'],
      pincodes: ['201014'],
      availability: 'available',
      baseOpenJobs: 0,
      maxOpenJobs: 3,
    },
  ]

  assert.equal(
    revalidatePreferredProvider({
      provider: providers[0],
      serviceId: 'ac-services',
      pincode: '201014',
      pinCoverage,
      providers,
      jobs: [],
    }).valid,
    true,
  )

  const wrongSkill = revalidatePreferredProvider({
    provider: providers[1],
    serviceId: 'ac-services',
    pincode: '201014',
    pinCoverage,
    providers,
    jobs: [],
  })
  assert.equal(wrongSkill.valid, false)
  assert.match(wrongSkill.reason, /does not offer/i)
})

test('direct task autocomplete bypasses category modal and jumps straight to booking step 1', () => {
  const sug = getSearchSuggestions(serviceCatalog, 'AC cleaning', 5)
  assert.ok(sug.length >= 1)
  const hit = sug.find((s) => s.label === 'AC cleaning')
  assert.ok(hit)
  assert.equal(hit.serviceId, 'ac-services')
  assert.equal(hit.price, 599)

  const svc = getServiceById(hit.serviceId)
  const payload = buildBookingHandoffPayload({
    service: svc,
    taskIndex: hit.taskIndex,
    pin: '201014',
    areaIndex: 0,
    query: hit.label,
  })
  assert.equal(payload.serviceId, 'ac-services')
  assert.equal(payload.taskId, 'ac-cleaning')
  assert.equal(payload.initialStep, 1)
})

test('groupTasksForModal scales to 15+ tasks and omits empty groups cleanly', () => {
  const scalable = {
    id: 'test-cat',
    name: 'Test Service',
    tasks: Array.from({ length: 16 }, (_, i) => ({
      id: `t-${i}`,
      name: `Task ${i + 1}`,
      price: 100 + i * 50,
      group: i < 8 ? 'Repairs' : 'Installations',
    })),
  }
  const groups = groupTasksForModal(scalable)
  assert.equal(groups.length, 2)
  assert.equal(groups[0].label, 'Repairs')
  assert.equal(groups[0].items.length, 8)
  assert.equal(groups[1].label, 'Installations')
  assert.equal(groups[1].items[7].taskIndex, 15) // Original index preserved

  // Ungrouped service returns single unlabeled group
  const ungrouped = groupTasksForModal(getServiceById('electrician'))
  assert.equal(ungrouped.length, 1)
  assert.equal(ungrouped[0].label, '')
  assert.equal(ungrouped[0].items.length, 3)

  // Empty service returns empty array
  assert.deepEqual(groupTasksForModal({ id: 'empty', tasks: [] }), [])
})
