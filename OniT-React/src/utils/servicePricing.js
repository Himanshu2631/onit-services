// Pure pricing, duration, and review summary helpers for consistent display across
// service category cards, booking summary, scheduling, payment breakdown, and invoices.

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
})

/**
 * Formats a non-negative numeric amount in Indian Rupee grouping (e.g. 1399 -> "₹1,399").
 * Returns empty string for invalid/missing amounts.
 */
export function formatInrPrice(amount) {
  if (amount === null || amount === undefined || amount === '') return ''
  const num = Number(amount)
  if (!Number.isFinite(num) || num < 0) return ''
  return `₹${inrFormatter.format(Math.round(num))}`
}

/**
 * Formats duration in minutes to concise human text (e.g. 60 -> "60 mins", 120 -> "2 hrs").
 */
export function formatDuration(durationMinutes, fallback = '') {
  const mins = Number(durationMinutes)
  if (!Number.isFinite(mins) || mins <= 0) {
    return typeof fallback === 'string' ? fallback.trim() : ''
  }
  const rounded = Math.round(mins)
  if (rounded < 90) return `${rounded} mins`
  if (rounded === 90) return '90 mins'
  const hours = Math.floor(rounded / 60)
  const rem = rounded % 60
  if (rem === 0) return `${hours} hr${hours === 1 ? '' : 's'}`
  return `${hours} hr${hours === 1 ? '' : 's'} ${rem} mins`
}

/**
 * Resolves exact display pricing, discount, unit pricing, duration, and inspection fee
 * for a catalogue task. Never fabricates missing prices, never substitutes visiting charges
 * for complete fixed service prices, and never displays ₹0 unless task.isFree === true.
 */
export function getTaskPricing(task) {
  if (!task) {
    return {
      displayPrice: 'Price after diagnosis',
      label: 'Diagnosis required',
      isPriceAfterInspection: true,
      isDiagnosis: true,
      isFree: false,
      numericPrice: null,
      inspectionFee: null,
      inspectionFeeLabel: '',
      originalPriceFormatted: '',
      hasDiscount: false,
      unitPriceFormatted: '',
      durationLabel: '',
      promotionalLabel: '',
    }
  }

  const rawPrice = task.price
  const hasNumeric = rawPrice !== null && rawPrice !== undefined && rawPrice !== ''
  const num = hasNumeric ? Number(rawPrice) : NaN
  const durationLabel = formatDuration(task.durationMinutes, task.duration)
  const promotionalLabel =
    typeof task.promotionalLabel === 'string' ? task.promotionalLabel.trim() : ''

  if (task.isFree === true && Number.isFinite(num) && num === 0) {
    return {
      displayPrice: 'Free',
      label: 'Free service',
      isPriceAfterInspection: false,
      isDiagnosis: false,
      isFree: true,
      numericPrice: 0,
      inspectionFee: null,
      inspectionFeeLabel: '',
      originalPriceFormatted: '',
      hasDiscount: false,
      unitPriceFormatted: '',
      durationLabel,
      promotionalLabel,
    }
  }

  const pricingType = task.pricingType || (task.priceType === 'fixed' ? 'fixed' : '')
  const isQuotationOnly =
    pricingType === 'quotation' ||
    task.priceType === 'quotation' ||
    !Number.isFinite(num) ||
    num <= 0

  if (isQuotationOnly) {
    return {
      displayPrice: 'Price after diagnosis',
      label: 'Final cost confirmed after diagnosis',
      isPriceAfterInspection: true,
      isDiagnosis: true,
      isFree: false,
      numericPrice: null,
      inspectionFee: null,
      inspectionFeeLabel: '',
      originalPriceFormatted: '',
      hasDiscount: false,
      unitPriceFormatted: '',
      durationLabel,
      promotionalLabel,
    }
  }

  const rawOriginal = Number(task.originalPrice)
  const hasDiscount = Number.isFinite(rawOriginal) && rawOriginal > num
  const originalPriceFormatted = hasDiscount ? formatInrPrice(rawOriginal) : ''

  const qty = Number(task.quantity)
  const explicitUnit = Number(task.unitPrice)
  let unitAmount = null
  if (Number.isFinite(explicitUnit) && explicitUnit > 0) {
    unitAmount = explicitUnit
  } else if (Number.isFinite(qty) && qty > 1) {
    unitAmount = Math.round(num / qty)
  }
  const unitSuffix =
    typeof task.unitLabel === 'string' && task.unitLabel.trim()
      ? task.unitLabel.trim()
      : 'unit'
  const unitPriceFormatted = unitAmount ? `${formatInrPrice(unitAmount)} per ${unitSuffix}` : ''

  return {
    displayPrice: formatInrPrice(num),
    label: 'Fixed price',
    isPriceAfterInspection: false,
    isDiagnosis: false,
    isFree: false,
    numericPrice: num,
    inspectionFee: null,
    inspectionFeeLabel: '',
    originalPriceFormatted,
    hasDiscount,
    unitPriceFormatted,
    durationLabel,
    promotionalLabel,
  }
}

/**
 * Computes the minimum price summary label for a service category card.
 * Ignores missing/zero non-free prices and falls back honestly when none exist.
 */
export function getCategoryStartingPriceLabel(service) {
  const list = Array.isArray(service?.tasks) ? service.tasks : []
  const validPrices = list
    .map((task) => Number(task?.price))
    .filter((num) => Number.isFinite(num) && num > 0)

  if (validPrices.length === 0) {
    const hasFree = list.some((t) => t?.isFree === true && Number(t?.price) === 0)
    return hasFree ? 'Free' : 'Price after diagnosis'
  }

  const minPrice = Math.min(...validPrices)
  return `From ${formatInrPrice(minPrice)}`
}

/**
 * Derives honest, approved-only review summary for a specific service task from
 * real platform reviews (plus explicit approved catalogue rating only if present).
 * Never generates random ratings or fabricated review counts.
 */
export function getTaskReviewsSummary(
  task,
  serviceId,
  reviews = [],
  jobs = [],
  customerProfiles = [],
) {
  const taskId = task?.serviceId || task?.id || ''
  const taskName = String(task?.serviceName || task?.name || '').trim().toLowerCase()
  const jobById = new Map((Array.isArray(jobs) ? jobs : []).map((j) => [j.id, j]))
  const customerById = new Map(
    (Array.isArray(customerProfiles) ? customerProfiles : []).map((c) => [c.id, c]),
  )

  const approved = (Array.isArray(reviews) ? reviews : []).filter(
    (rev) => rev && rev.moderationStatus === 'approved' && Number(rev.stars) >= 1 && Number(rev.stars) <= 5,
  )

  // Match strictly to the task when job/review carries task metadata, or to the category
  // only when the review has no narrower task metadata.
  const matched = approved.filter((rev) => {
    const job = jobById.get(rev.jobId)
    const revServiceId = rev.serviceId || job?.serviceId || ''
    if (revServiceId !== serviceId) return false
    const revTaskId = rev.taskId || job?.taskId || ''
    const revTaskName = String(job?.taskLabel || rev.taskName || '').trim().toLowerCase()
    if (revTaskId) return revTaskId === taskId
    if (revTaskName) return revTaskName === taskName
    return true
  })

  if (matched.length === 0) {
    const catRating = Number(task?.averageRating)
    const catCount = Number(task?.reviewCount)
    if (Number.isFinite(catRating) && catRating > 0 && Number.isFinite(catCount) && catCount > 0) {
      return {
        isNew: false,
        averageRating: Number(catRating.toFixed(2)),
        reviewCount: Math.round(catCount),
        items: [],
        distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 })),
      }
    }
    return {
      isNew: true,
      averageRating: null,
      reviewCount: 0,
      items: [],
      distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 })),
    }
  }

  const totalStars = matched.reduce((sum, r) => sum + Number(r.stars), 0)
  const averageRating = Number((totalStars / matched.length).toFixed(2))
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  const items = [...matched]
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0))
    .map((rev) => {
      const s = Math.round(Number(rev.stars))
      counts[s] = (counts[s] || 0) + 1
      const customer = customerById.get(rev.customerId)
      const firstName = customer?.name ? String(customer.name).split(/\s+/)[0] : 'Customer'
      return {
        id: rev.id,
        stars: s,
        comment: String(rev.comment || '').trim(),
        author: firstName,
        createdAt: rev.createdAt || null,
      }
    })

  return {
    isNew: false,
    averageRating,
    reviewCount: matched.length,
    items,
    distribution: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: counts[stars] || 0 })),
  }
}
