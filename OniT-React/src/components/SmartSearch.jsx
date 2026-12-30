import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Search,
  MapPin,
  Sparkles,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  X,
  ListFilter,
  Loader2,
} from 'lucide-react'
import { classify, classifyService, infer } from '../utils/classifier'
import { detectTaskIndex } from '../utils/assistantIntents'
import { searchPublicTechnicians } from '../utils/dispatch'
import {
  chips,
  getServiceById,
  pins,
  prices,
  priorVisit,
  reference,
  services,
  tasks,
} from '../data/catalog'
import { useApp } from '../context/AppContext'
import { Art } from './UI'
import ProfessionalsDrawer from './common/ProfessionalsDrawer'

export default function SmartSearch({ inputRef, onBookingJump }) {
  const { query, setQuery, open, records, area, setArea, clearArea, state } = useApp()
  const [pinInput, setPinInput] = useState(
    Number.isInteger(area) ? pins[area] || '' : '',
  )
  const [pinOpen, setPinOpen] = useState(false)
  const [pinValidationError, setPinValidationError] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [debounced, setDebounced] = useState(query)
  const [searching, setSearching] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef(null)
  const pinRef = useRef(null)
  const pinInputRef = useRef(null)
  const listboxId = useId()
  const pinListId = useId()

  // Keep PIN input synchronized with global location selector (header/modal)
  useEffect(() => {
    setPinInput(Number.isInteger(area) ? pins[area] || '' : '')
    setPinValidationError('')
  }, [area])

  useEffect(() => {
    if (query === debounced) {
      setSearching(false)
      return
    }
    setSearching(true)
    const timer = window.setTimeout(() => {
      setDebounced(query)
      setSearching(false)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query, debounced])

  useEffect(() => {
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setIsOpen(false)
        setActiveIndex(-1)
      }
      if (pinRef.current && !pinRef.current.contains(e.target)) {
        setPinOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const cleanPin = pinInput.replace(/\D/g, '').slice(0, 6)
  const pinComplete = cleanPin.length === 6
  const pinPartialInvalid = pinInput.length > 0 && !pinComplete

  const pinCoverageEntry = useMemo(() => {
    if (!pinComplete) return null
    return state.pincodeCoverage.find((p) => p.pincode === cleanPin) || null
  }, [pinComplete, cleanPin, state.pincodeCoverage])

  const pinUnsupported = pinComplete && (!pinCoverageEntry || !pinCoverageEntry.active)

  const pinSuggestions = useMemo(() => {
    const q = pinInput.trim().toLowerCase()
    const list = state.pincodeCoverage.filter((p) => p.active)
    if (!q) return list
    return list.filter(
      (p) => p.pincode.startsWith(q) || p.areaName.toLowerCase().includes(q),
    )
  }, [pinInput, state.pincodeCoverage])

  function selectPinOption(entry) {
    setPinInput(entry.pincode)
    setPinValidationError('')
    if (Number.isInteger(entry.areaIndex)) {
      setArea(entry.areaIndex)
    }
    setPinOpen(false)
  }

  function handlePinChange(raw) {
    const next = raw.replace(/\D/g, '').slice(0, 6)
    setPinInput(next)
    setPinValidationError('')
    setPinOpen(true)
    if (next === '') {
      if (Number.isInteger(area)) {
        clearArea()
      }
      return
    }
    if (next.length === 6) {
      const matched = state.pincodeCoverage.find((p) => p.pincode === next && p.active)
      if (matched && Number.isInteger(matched.areaIndex) && matched.areaIndex !== area) {
        setArea(matched.areaIndex)
      }
    }
  }

  function handleClearPin() {
    setPinInput('')
    setPinValidationError('')
    setPinOpen(true)
    if (Number.isInteger(area)) {
      clearArea()
    }
    pinInputRef.current?.focus()
  }

  const trimmed = debounced.trim()
  const hasQuery = trimmed.length >= 2

  const match = useMemo(() => {
    if (!hasQuery) return null
    const legacy = classify(trimmed)
    const extended = classifyService(trimmed)
    if (legacy.category >= 0) {
      const taskIndex = infer(legacy.category, trimmed)
      const prior = legacy.repeat ? priorVisit(records, legacy.category, area) : undefined
      return {
        mode: 'legacy',
        category: legacy.category,
        serviceId: extended.serviceId || ['ac-services', 'plumber', 'electrician', 'cleaning', 'kitchen-appliances', 'carpenter'][legacy.category],
        taskIndex,
        repeat: legacy.repeat,
        prior,
      }
    }
    if (extended.serviceId) {
      return {
        mode: 'extended',
        category: -1,
        serviceId: extended.serviceId,
        taskIndex: detectTaskIndex(extended.serviceId, trimmed),
        repeat: extended.repeat,
      }
    }
    return { mode: 'unknown', category: -1, serviceId: null, repeat: legacy.repeat || extended.repeat }
  }, [hasQuery, trimmed, records, area])

  const options = useMemo(() => {
    if (!match) return []
    if (match.mode === 'legacy') {
      const serviceName = services[match.category]
      const taskName = tasks[match.category][match.taskIndex]
      const matchedSvc = getServiceById(match.serviceId)
      const matchedTask = matchedSvc?.tasks?.[match.taskIndex]
      return [
        {
          id: 'primary-match',
          kind: 'match',
          category: match.category,
          title: serviceName + ' — ' + taskName,
          subtitle: match.repeat
            ? match.prior
              ? 'Possible repeat issue · Matches past visit #' + reference(match.prior)
              : 'Possible repeat issue · Support can review manually'
            : 'From ₹' + prices[match.category][match.taskIndex] + ' · View service page',
          repeat: match.repeat,
          action: () =>
            match.serviceId && onBookingJump
              ? onBookingJump(match.serviceId, matchedTask?.id || '')
              : open('booking', { q: query.trim() }),
        },
        {
          id: 'browse-category',
          kind: 'browse',
          title: 'Browse all ' + serviceName.toLowerCase() + ' options',
          subtitle: tasks[match.category].join(' · '),
          action: () =>
            match.serviceId && onBookingJump
              ? onBookingJump(match.serviceId, '')
              : open('booking', { i: match.category, q: '' }),
        },
      ]
    }
    if (match.mode === 'extended') {
      const svc = getServiceById(match.serviceId)
      const matchedTask = svc?.tasks?.[match.taskIndex]
      return [
        {
          id: 'extended-match',
          kind: 'browse',
          title: svc?.name || 'Matched service',
          subtitle: 'View available services and sample pricing',
          repeat: match.repeat,
          action: () => onBookingJump?.(match.serviceId, matchedTask?.id || ''),
        },
      ]
    }
    return [
      {
        id: 'browse-manual',
        kind: 'browse',
        title: match.repeat ? 'Possible repeat issue — pick your service' : 'Not sure which service fits?',
        subtitle: 'Choose from available home services and keep your description attached.',
        action: () => open('booking', { q: query.trim() }),
      },
    ]
  }, [match, open, query, onBookingJump])

  const activePinForSearch = pinCoverageEntry?.active ? cleanPin : ''
  const matchedProfessionals = useMemo(() => {
    if (!activePinForSearch) return []
    const filterService = match?.serviceId && match.serviceId !== 'cleaning' ? match.serviceId : undefined
    return searchPublicTechnicians(state.serviceProviders, {
      pincode: activePinForSearch,
      serviceId: filterService,
      availability: 'available',
    })
  }, [activePinForSearch, match, state.serviceProviders])

  const showDropdown = isOpen && hasQuery && options.length > 0

  function handleApplySuggestion(text) {
    setQuery(text)
    setDebounced(text)
    setSearching(false)
    setIsOpen(false)
    setActiveIndex(-1)
  }

  function requireValidPin() {
    if (!pinComplete) {
      setPinValidationError('Please enter your PIN code to check service availability.')
      setIsOpen(false)
      setActiveIndex(-1)
      pinInputRef.current?.focus()
      return false
    }
    if (!pinCoverageEntry?.active) {
      setPinValidationError('')
      setIsOpen(false)
      setActiveIndex(-1)
      pinInputRef.current?.focus()
      return false
    }
    setPinValidationError('')
    return true
  }

  function submitSearch(text) {
    const clean = text.trim()
    setQuery(text)
    setIsOpen(false)
    setActiveIndex(-1)
    if (!requireValidPin()) return
    if (match?.mode === 'extended' && match.serviceId && clean === trimmed) {
      onBookingJump?.(match.serviceId)
      return
    }
    open('booking', {
      q: clean,
      pin: cleanPin,
      location: pinCoverageEntry.areaIndex,
    })
  }

  function handleKeyDown(e) {
    if (e.key === 'Escape') {
      if (isOpen) {
        e.preventDefault()
        setIsOpen(false)
        setActiveIndex(-1)
      }
      return
    }
    if (!options.length || !hasQuery) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIsOpen(true)
      setActiveIndex((prev) => (prev + 1) % options.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIsOpen(true)
      setActiveIndex((prev) => (prev <= 0 ? options.length - 1 : prev - 1))
    } else if (e.key === 'Enter' && showDropdown && activeIndex >= 0) {
      e.preventDefault()
      const chosen = options[activeIndex]
      setIsOpen(false)
      setActiveIndex(-1)
      chosen.action()
    }
  }

  return (
    <div className="smart-search-v2" ref={rootRef}>
      <div className="smart-input-wrap">
        <form
          className="unified-search"
          onSubmit={(e) => {
            e.preventDefault()
            submitSearch(query)
          }}
        >
          {/* Integrated PIN / Location Segment */}
          <div className="pin-segment" ref={pinRef}>
            <MapPin size={17} className="text-brand shrink-0" aria-hidden="true" />
            <input
              ref={pinInputRef}
              type="text"
              inputMode="numeric"
              aria-label="Enter 6-digit PIN code"
              aria-expanded={pinOpen}
              aria-controls={pinListId}
              aria-invalid={Boolean(pinValidationError || pinUnsupported)}
              placeholder="Enter PIN code"
              maxLength={6}
              value={pinInput}
              onFocus={() => setPinOpen(true)}
              onChange={(e) => handlePinChange(e.target.value)}
            />
            {pinInput && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear PIN code"
                onClick={handleClearPin}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
            {pinOpen && (
              <div className="pin-dropdown" id={pinListId} role="listbox" aria-label="Supported locations">
                {pinSuggestions.length > 0 ? (
                  pinSuggestions.map((entry) => (
                    <button
                      key={entry.pincode}
                      type="button"
                      role="option"
                      aria-selected={entry.pincode === cleanPin}
                      className="pin-option"
                      onClick={() => selectPinOption(entry)}
                    >
                      <strong className="tabular-nums">{entry.pincode}</strong>
                      <span className="text-muted text-sm">{entry.areaName}</span>
                    </button>
                  ))
                ) : (
                  <div className="pin-empty">
                    Try <strong>201014</strong>, <strong>201309</strong> or <strong>201010</strong>
                  </div>
                )}
              </div>
            )}
          </div>

          <span className="search-divider" aria-hidden="true" />

          {/* Service Smart Search Segment */}
          <div className="query-segment">
            {searching ? (
              <Loader2 size={18} className="text-brand ds-spin shrink-0" aria-hidden="true" />
            ) : (
              <Search size={18} className="text-brand shrink-0" aria-hidden="true" />
            )}
            <input
              ref={inputRef}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={showDropdown}
              aria-controls={listboxId}
              aria-activedescendant={
                showDropdown && activeIndex >= 0 ? listboxId + '-' + options[activeIndex].id : undefined
              }
              aria-label="Describe your issue"
              placeholder="AC cooling nahi kar raha…"
              maxLength={250}
              value={query}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value)
                setIsOpen(true)
                setActiveIndex(-1)
              }}
              onKeyDown={handleKeyDown}
            />
            {query && (
              <button
                type="button"
                className="search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('')
                  setDebounced('')
                  setSearching(false)
                  setActiveIndex(-1)
                  inputRef?.current?.focus()
                }}
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          <button type="submit" className="btn search-submit-v2">
            Find service
          </button>
        </form>

        {showDropdown && (
          <div className="smart-dropdown" role="listbox" id={listboxId} aria-label="Suggested services">
            <div className="smart-dropdown-header">
              <span className="inline-flex items-center gap-1.5">
                <Sparkles size={13} aria-hidden="true" />
                {match?.mode === 'unknown' ? 'Manual selection' : 'Smart Search match'}
              </span>
              <span className="hidden sm:inline text-xs text-muted">↑↓ · Esc</span>
            </div>
            {options.map((opt, idx) => (
              <button
                key={opt.id}
                id={listboxId + '-' + opt.id}
                type="button"
                role="option"
                aria-selected={idx === activeIndex}
                className={'smart-option' + (idx === activeIndex ? ' is-active' : '')}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  setIsOpen(false)
                  setActiveIndex(-1)
                  if (!requireValidPin()) return
                  opt.action()
                }}
              >
                {opt.kind === 'match' ? (
                  <Art i={opt.category} />
                ) : (
                  <span className="smart-option-icon" aria-hidden="true">
                    <ListFilter size={18} />
                  </span>
                )}
                <span className="min-w-0 flex-1 text-left">
                  <span className="smart-option-title">
                    {opt.title}
                    {opt.repeat && (
                      <span className="smart-repeat-pill">
                        <ShieldCheck size={13} aria-hidden="true" />
                        Repeat issue
                      </span>
                    )}
                  </span>
                  <small className="truncate">{opt.subtitle}</small>
                </span>
                <ArrowRight size={17} className="text-brand shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Inline PIN status feedback */}
      <div className="search-meta-row" aria-live="polite">
        {pinValidationError ? (
          <span className="text-xs text-error-fg font-bold" role="alert">
            {pinValidationError}
          </span>
        ) : pinPartialInvalid ? (
          <span className="text-xs text-warning-fg font-bold">
            Enter a 6-digit PIN code.
          </span>
        ) : pinUnsupported ? (
          <span className="text-xs text-error-fg font-bold">
            {cleanPin} is not active in this demo yet. Try Indirapuram (201014), Noida Sector 62 (201309) or Vaishali (201010).
          </span>
        ) : pinCoverageEntry?.active ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="hm-live-dot" aria-hidden="true" />
              <strong className="tabular-nums">{matchedProfessionals.length}</strong>{' '}
              professional{matchedProfessionals.length === 1 ? '' : 's'} available in{' '}
              <strong>{pinCoverageEntry.areaName}</strong>
            </span>
            <button
              type="button"
              className="view-pros-link inline-flex items-center gap-0.5"
              onClick={() => setDrawerOpen(true)}
            >
              View professionals
              <ArrowUpRight size={13} aria-hidden="true" />
            </button>
            <span className="text-muted">· Sample data</span>
          </div>
        ) : null}
      </div>

      {/* Quick search suggestions */}
      <div className="helper" aria-label="Quick search suggestions">
        <span className="helper-label">Try:</span>
        {chips.map((label) => {
          const isSelected = query.trim().toLowerCase() === label.toLowerCase()
          return (
            <button
              key={label}
              type="button"
              className="chip"
              aria-pressed={isSelected}
              onClick={() => handleApplySuggestion(label)}
            >
              {label}
            </button>
          )
        })}
      </div>

      <ProfessionalsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        pincode={cleanPin}
        initialServiceId={match?.serviceId && match.serviceId !== 'cleaning' ? match.serviceId : ''}
      />
    </div>
  )
}
