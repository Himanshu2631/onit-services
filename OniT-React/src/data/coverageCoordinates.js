// Verified public locality-centre reference coordinates for Delhi NCR coverage PIN codes.
// Used with MAP_BOUNDS to position markers proportionally on the local illustrative SVG map.
// NOTE: Public locality centres for orientation only — never exact customer addresses or GPS.

export const COVERAGE_COORDINATES = Object.freeze({
  '201014': Object.freeze({
    lat: 28.6415,
    lng: 77.3714,
    state: 'Uttar Pradesh',
    reference: 'Indirapuram locality centre',
    labelPlacement: 'right',
  }),
  '201309': Object.freeze({
    lat: 28.6229,
    lng: 77.364,
    state: 'Uttar Pradesh',
    reference: 'Noida Sector 62 locality centre',
    labelPlacement: 'bottom',
  }),
  '201010': Object.freeze({
    lat: 28.6484,
    lng: 77.3448,
    state: 'Uttar Pradesh',
    reference: 'Vaishali locality centre',
    labelPlacement: 'top',
  }),
  '201001': Object.freeze({
    lat: 28.6806,
    lng: 77.446,
    state: 'Uttar Pradesh',
    reference: 'Raj Nagar locality centre',
    labelPlacement: 'left',
  }),
  '110092': Object.freeze({
    lat: 28.6325,
    lng: 77.2772,
    state: 'New Delhi',
    reference: 'Laxmi Nagar locality centre',
    labelPlacement: 'bottom',
  }),
})

export const MAP_VIEWBOX = Object.freeze({ width: 1000, height: 440 })

export const MAP_BOUNDS = Object.freeze({
  minLng: 77.24,
  maxLng: 77.485,
  minLat: 28.598,
  maxLat: 28.705,
})

export function projectLatLngToPercent(lat, lng, bounds = MAP_BOUNDS) {
  const xPct = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100
  const yPct = ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * 100
  return {
    xPct: Number(Math.max(4, Math.min(96, xPct)).toFixed(2)),
    yPct: Number(Math.max(6, Math.min(94, yPct)).toFixed(2)),
  }
}

export function getCoverageCoordinates(pincode) {
  const key = String(pincode || '').trim()
  return COVERAGE_COORDINATES[key] || null
}
