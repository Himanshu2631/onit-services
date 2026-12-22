import { useEffect, useMemo } from 'react'
import { Check, Clock, Plus, X } from 'lucide-react'
import {
  COVERAGE_COORDINATES,
  MAP_VIEWBOX,
  projectLatLngToPercent,
} from '../../../data/coverageCoordinates'
import './delhiNcrCoverageMap.css'

// Locally rendered illustrative cartographic map of East Delhi, Ghaziabad & Noida (Delhi NCR).
// Zero external API calls, zero API keys, zero live tile failures — renders instantly offline & on Vercel.
function DelhiNcrBackdrop() {
  return (
    <svg
      className="ccv-svg-map"
      viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <pattern id="ccv-grid" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#e9ede7" strokeWidth="0.8" />
        </pattern>
      </defs>

      <rect width="1000" height="440" fill="#f5f6f2" />
      <rect width="1000" height="440" fill="url(#ccv-grid)" />

      {/* Soft green parks & green belts */}
      <path d="M 108 160 C 145 140, 185 162, 198 205 C 165 224, 128 216, 108 188 Z" fill="#e3eee1" />
      <path d="M 210 342 C 258 328, 304 345, 315 390 C 275 415, 224 405, 206 376 Z" fill="#e3eee1" />
      <path d="M 480 218 C 512 208, 540 218, 550 238 C 525 250, 495 245, 478 232 Z" fill="#dfece0" />
      <path d="M 555 292 C 598 278, 636 294, 646 322 C 618 338, 578 336, 555 316 Z" fill="#e3eee1" />
      <path d="M 758 128 C 805 110, 855 128, 868 168 C 832 186, 782 178, 756 154 Z" fill="#dfece0" />
      <path d="M 880 270 C 928 258, 972 276, 985 322 C 948 342, 902 332, 880 302 Z" fill="#e3eee1" />
      <path d="M 380 42 C 428 28, 470 46, 480 78 C 446 95, 405 90, 382 66 Z" fill="#e3eee1" />
      <path
        d="M 0 0 L 122 0 C 110 92, 92 176, 108 258 C 122 330, 104 390, 82 440 L 0 440 Z"
        fill="#e8f1e6"
        opacity="0.7"
      />

      {/* Yamuna River */}
      <path
        d="M 74 -10 C 62 72, 42 152, 58 236 C 72 308, 52 380, 34 452"
        fill="none"
        stroke="#c9e2f2"
        strokeWidth="34"
        strokeLinecap="round"
      />
      <path
        d="M 74 -10 C 62 72, 42 152, 58 236 C 72 308, 52 380, 34 452"
        fill="none"
        stroke="#b4d6ec"
        strokeWidth="2"
        opacity="0.6"
      />

      {/* Hindon River */}
      <path
        d="M 712 -10 C 696 74, 672 152, 680 232 C 688 308, 658 378, 628 452"
        fill="none"
        stroke="#cfe6f4"
        strokeWidth="16"
        strokeLinecap="round"
      />

      {/* Hindon Canal */}
      <path
        d="M 410 -8 C 402 88, 396 176, 408 272 C 418 340, 404 398, 392 452"
        fill="none"
        stroke="#d7ebf6"
        strokeWidth="5"
        strokeLinecap="round"
      />

      {/* Delhi / UP state border */}
      <path
        d="M 294 -6 L 288 125 L 314 218 L 308 320 L 296 446"
        fill="none"
        stroke="#c5cbc3"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />

      {/* Secondary roads */}
      <g fill="none" stroke="#e2e5df" strokeWidth="2.4" strokeLinecap="round">
        <path d="M 110 220 L 296 226 L 445 208 L 598 228 L 760 205 L 990 198" />
        <path d="M 122 368 L 318 352 L 502 362 L 690 342 L 995 335" />
        <path d="M 162 40 L 178 440" />
        <path d="M 244 20 L 238 430" />
        <path d="M 358 0 L 354 440" />
        <path d="M 456 20 L 468 435" />
        <path d="M 575 18 L 560 440" />
        <path d="M 744 0 L 734 440" />
        <path d="M 852 10 L 842 440" />
        <path d="M 928 0 L 920 430" />
        <path d="M 130 120 L 310 112 L 500 104 L 680 86 L 995 44" />
        <path d="M 390 250 L 580 246 L 685 215" />
        <path d="M 498 260 L 486 410" />
      </g>

      {/* Primary arterial roads */}
      <g fill="none" stroke="#ffffff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M -10 318 L 152 298 L 318 286 L 456 280 L 560 278 L 695 264 L 1010 222" />
        <path d="M -10 198 L 288 182 L 560 152 L 735 126 L 841 100 L 1010 58" />
        <path d="M 318 286 L 506 338 L 685 372 L 1010 388" />
        <path d="M 326 286 L 428 233 L 520 172 L 664 114 L 780 18" />
        <path d="M 28 278 L 152 298 L 245 342 L 320 448" />
      </g>

      <g fill="none" stroke="#d5d9d2" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M -10 318 L 152 298 L 318 286 L 456 280 L 560 278 L 695 264 L 1010 222" />
        <path d="M -10 198 L 288 182 L 560 152 L 735 126 L 841 100 L 1010 58" />
        <path d="M 318 286 L 506 338 L 685 372 L 1010 388" />
        <path d="M 326 286 L 428 233 L 520 172 L 664 114 L 780 18" />
        <path d="M 28 278 L 152 298 L 245 342 L 320 448" />
      </g>

      {/* NH-9 shield */}
      <g transform="translate(616, 260)">
        <rect width="38" height="17" rx="5" fill="#ffffff" stroke="#b9c6c1" strokeWidth="1" />
        <text x="19" y="12" textAnchor="middle" fill="#5c6c67" fontSize="9.5" fontWeight="700" fontFamily="inherit">
          NH-9
        </text>
      </g>

      {/* Water labels */}
      <text x="58" y="122" fill="#6b9db8" fontSize="11" fontWeight="600" fontStyle="italic" letterSpacing="0.06em" transform="rotate(-82 58 122)">
        Yamuna River
      </text>
      <text x="686" y="206" fill="#6b9db8" fontSize="10" fontWeight="600" fontStyle="italic" letterSpacing="0.04em" transform="rotate(-84 686 206)">
        Hindon River
      </text>

      {/* District labels */}
      <text x="192" y="160" fill="#98a29a" fontSize="11" fontWeight="700" letterSpacing="0.14em">
        EAST DELHI
      </text>
      <text x="560" y="76" fill="#98a29a" fontSize="11.5" fontWeight="700" letterSpacing="0.14em">
        GHAZIABAD
      </text>
      <text x="570" y="404" fill="#98a29a" fontSize="11.5" fontWeight="700" letterSpacing="0.14em">
        NOIDA
      </text>
    </svg>
  )
}

export default function DelhiNcrCoverageMap({
  locations = [],
  allLocations = [],
  selectedLocation = null,
  onSelectLocation,
  onClearSelection,
  renderPopupBody,
  activeLegendLabel = 'Active coverage',
  pendingLegendLabel = 'Pending / Coming soon',
  disclaimerLabel = 'Illustrative coverage map',
  emptyMessage = 'No coverage areas match the selected filters.',
  getMarkerVariant = null,
  getMarkerAriaLabel = null,
  getMarkerBadge = null,
  legendItems = null,
  legendRight = null,
}) {
  const resolveVariant = (loc) =>
    typeof getMarkerVariant === 'function'
      ? getMarkerVariant(loc)
      : loc?.active
        ? 'active'
        : 'pending'

  const activeCount = useMemo(
    () => allLocations.filter((l) => l.active).length,
    [allLocations],
  )
  const plannedCount = useMemo(
    () => allLocations.filter((l) => !l.active).length,
    [allLocations],
  )

  const resolvedLegendItems = legendItems || [
    { variant: 'active', label: activeLegendLabel },
    { variant: 'pending', label: pendingLegendLabel },
  ]

  const popupBadge = selectedLocation
    ? typeof getMarkerBadge === 'function'
      ? getMarkerBadge(selectedLocation)
      : {
          variant: selectedLocation.active ? 'active' : 'pending',
          label: selectedLocation.active ? 'Active' : 'Coming soon',
        }
    : null

  const plottedLocations = useMemo(
    () =>
      locations
        .filter((l) => l.hasCoordinates && Number.isFinite(l.lat) && Number.isFinite(l.lng))
        .map((loc) => {
          const { xPct, yPct } = projectLatLngToPercent(loc.lat, loc.lng)
          const labelPlacement = COVERAGE_COORDINATES[loc.pincode]?.labelPlacement || 'top'
          return { loc, xPct, yPct, labelPlacement }
        }),
    [locations],
  )

  const selectedPoint = useMemo(() => {
    if (!selectedLocation?.hasCoordinates) return null
    const { xPct, yPct } = projectLatLngToPercent(selectedLocation.lat, selectedLocation.lng)
    return {
      xPct,
      yPct,
      alignX: xPct > 68 ? 'right' : xPct < 28 ? 'left' : 'center',
      preferBelow: yPct < 42,
    }
  }, [selectedLocation])

  useEffect(() => {
    if (!selectedLocation) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') onClearSelection?.()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [selectedLocation, onClearSelection])

  return (
    <div className="ccv-map-shell">
      {/* Compact Legend Bar */}
      <div className="ccv-map-legend-bar" aria-label="Map legend">
        <div className="ccv-legend-items">
          {resolvedLegendItems.map((item) => (
            <span key={`${item.variant}-${item.label}`} className="ccv-legend-item">
              <i className={`ccv-legend-dot is-${item.variant}`} aria-hidden="true" />
              <span>{item.label}</span>
            </span>
          ))}
        </div>
        {legendRight !== null ? (
          <div className="ccv-legend-right">{legendRight}</div>
        ) : (
          <span className="ccv-legend-counts tabular-nums">
            {activeCount} active {activeCount === 1 ? 'area' : 'areas'} · {plannedCount} planned{' '}
            {plannedCount === 1 ? 'area' : 'areas'}
          </span>
        )}
      </div>

      {/* Interactive Local Geographical Map */}
      <div
        className="ccv-map-canvas-wrap"
        role="region"
        aria-label="Illustrative Delhi NCR service coverage map"
        onClick={() => {
          if (selectedLocation) onClearSelection?.()
        }}
      >
        <DelhiNcrBackdrop />

        <span className="ccv-map-disclaimer" aria-hidden="true">
          {disclaimerLabel}
        </span>

        <div className="ccv-markers-layer">
          {plottedLocations.map(({ loc, xPct, yPct, labelPlacement }) => {
            const isSelected = selectedLocation?.pincode === loc.pincode
            const variant = resolveVariant(loc)
            const ariaLabel =
              typeof getMarkerAriaLabel === 'function'
                ? getMarkerAriaLabel(loc)
                : `${loc.areaName} (${loc.pincode}) — ${loc.active ? activeLegendLabel : pendingLegendLabel}`
            return (
              <button
                key={loc.pincode}
                type="button"
                className={
                  'ccv-marker' +
                  ` is-${variant}` +
                  (isSelected ? ' is-selected' : '') +
                  ` label-${labelPlacement}`
                }
                style={{ left: `${xPct}%`, top: `${yPct}%` }}
                aria-label={ariaLabel}
                aria-pressed={isSelected}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectLocation?.(loc)
                }}
              >
                <span className="ccv-pin-ring" aria-hidden="true">
                  <span className="ccv-pin-dot">
                    {variant === 'active' ? (
                      <Check size={14} strokeWidth={2.8} />
                    ) : variant === 'available' ? (
                      <Plus size={14} strokeWidth={2.8} />
                    ) : (
                      <Clock size={13} strokeWidth={2.5} />
                    )}
                  </span>
                </span>
                <span className="ccv-pin-label">{loc.areaName}</span>
              </button>
            )
          })}
        </div>

        {plottedLocations.length === 0 && (
          <div className="ccv-map-empty" onClick={(e) => e.stopPropagation()}>
            <p>{emptyMessage}</p>
          </div>
        )}

        {selectedLocation && selectedPoint && (
          <div
            className={
              'ccv-popup-card' +
              (selectedPoint.preferBelow ? ' is-below' : '') +
              ` align-${selectedPoint.alignX}`
            }
            role="dialog"
            aria-label={`${selectedLocation.areaName} coverage details`}
            style={{
              '--ccv-pop-left': `${selectedPoint.xPct}%`,
              '--ccv-pop-top': `${selectedPoint.yPct}%`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ccv-popup-head">
              <div className="min-w-0">
                <div className="ccv-popup-title-row">
                  <strong className="ccv-popup-title truncate">{selectedLocation.areaName}</strong>
                  {popupBadge && (
                    <span className={`ccv-badge is-${popupBadge.variant}`}>
                      {popupBadge.label}
                    </span>
                  )}
                </div>
                <span className="ccv-popup-pin tabular-nums">
                  {selectedLocation.city} · PIN {selectedLocation.pincode}
                </span>
              </div>
              <button
                type="button"
                className="ccv-popup-close"
                aria-label="Close location popup"
                onClick={onClearSelection}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            {renderPopupBody?.(selectedLocation)}
          </div>
        )}
      </div>
    </div>
  )
}
