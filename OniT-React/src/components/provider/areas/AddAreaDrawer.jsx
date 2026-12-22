import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Check, MapPin, Search, X } from 'lucide-react'

export default function AddAreaDrawer({
  open,
  areas = [],
  onClose,
  onAddSelected,
}) {
  const titleId = useId()
  const closeRef = useRef(null)
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState([])

  useEffect(() => {
    if (!open) return undefined
    setQuery('')
    setPicked([])
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const eligible = useMemo(() => areas.filter((a) => a.status === 'available'), [areas])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return areas
      .filter((a) => a.isActivePlatform)
      .filter((a) => !q || a.searchHaystack.includes(q))
  }, [areas, query])

  if (!open) return null

  function togglePick(pin) {
    setPicked((prev) =>
      prev.includes(pin) ? prev.filter((p) => p !== pin) : [...prev, pin],
    )
  }

  function handleConfirm() {
    if (!picked.length) return
    onAddSelected(picked)
    onClose()
  }

  return (
    <div className="par-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="par-drawer-backdrop"
        aria-label="Close add service area drawer"
        onClick={onClose}
      />

      <aside className="par-drawer-panel">
        <header className="par-drawer-head">
          <div>
            <h2 id={titleId}>Add a service area</h2>
            <p>Choose another location where you can provide services.</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="par-drawer-close"
            aria-label="Close"
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="par-drawer-body">
          <div className="par-search-wrap">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              className="par-search-input"
              placeholder="Search by area or PIN code"
              aria-label="Search supported areas"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {eligible.length === 0 && (
            <div className="par-all-covered" role="status">
              <Check size={18} aria-hidden="true" />
              <span>You&apos;re covering all currently available areas.</span>
            </div>
          )}

          {filtered.length === 0 ? (
            <div className="par-empty is-compact">
              <p>We couldn&apos;t find this area. Try another locality or PIN code.</p>
            </div>
          ) : (
            <ul className="par-drawer-list">
              {filtered.map((area) => {
                const isPicked = picked.includes(area.pincode)
                return (
                  <li key={area.pincode}>
                    <button
                      type="button"
                      disabled={area.isSelected}
                      aria-pressed={area.isSelected ? true : isPicked}
                      className={
                        'par-pick-row' +
                        (area.isSelected ? ' is-already' : '') +
                        (isPicked ? ' is-picked' : '')
                      }
                      onClick={() => togglePick(area.pincode)}
                    >
                      <span className="par-row-icon is-available" aria-hidden="true">
                        <MapPin size={17} />
                      </span>
                      <div className="par-row-copy">
                        <strong>{area.areaName}</strong>
                        <small className="tabular-nums">
                          {area.city} · {area.pincode}
                        </small>
                      </div>
                      {area.isSelected ? (
                        <span className="par-sel-badge">
                          <Check size={12} aria-hidden="true" />
                          Selected
                        </span>
                      ) : (
                        <span className={'par-check-box' + (isPicked ? ' is-on' : '')} aria-hidden="true">
                          {isPicked && <Check size={13} strokeWidth={3} />}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <footer className="par-drawer-foot">
          <button type="button" className="par-btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="par-btn-primary"
            disabled={picked.length === 0}
            onClick={handleConfirm}
          >
            Add selected {picked.length > 0 ? `(${picked.length})` : 'areas'}
          </button>
        </footer>
      </aside>
    </div>
  )
}
