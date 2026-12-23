import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Star, X, ShieldCheck, MapPin } from 'lucide-react'
import { areas, filterSupportedServiceIds, getServiceById, serviceCatalog } from '../../data/catalog'
import { countOpenJobsForProvider, searchPublicTechnicians } from '../../utils/dispatch'
import { useApp } from '../../context/AppContext'
import { StatusBadge } from './DashboardUI'

function initialsOf(name) {
  return String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function ProfessionalsDrawer({
  open,
  onClose,
  pincode,
  initialServiceId = '',
  onSelectProvider = null,
}) {
  const { state, area, open: openModal } = useApp()
  const titleId = useId()
  const headingRef = useRef(null)
  const [selectedService, setSelectedService] = useState(initialServiceId || 'all')

  useEffect(() => {
    if (open) {
      setSelectedService(initialServiceId || 'all')
    }
  }, [open, initialServiceId])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    window.setTimeout(() => headingRef.current?.focus(), 20)
    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const pinEntry = useMemo(
    () => state.pincodeCoverage.find((p) => p.pincode === pincode) || null,
    [state.pincodeCoverage, pincode],
  )

  const professionals = useMemo(() => {
    const publicList = searchPublicTechnicians(state.serviceProviders, {
      pincode: pinEntry?.active ? pincode : undefined,
      serviceId: selectedService !== 'all' ? selectedService : undefined,
    })
    return publicList.map((pub) => {
      const full = state.serviceProviders.find((p) => p.id === pub.id)
      const openJobs = full ? countOpenJobsForProvider(full, state.jobs) : 0
      const maxJobs = full?.maxOpenJobs ?? 4
      const atCapacity = openJobs >= maxJobs
      const status =
        pub.availability !== 'available' ? 'offline' : atCapacity ? 'busy' : 'available'
      return {
        ...pub,
        status,
        openJobs,
        maxJobs,
      }
    })
  }, [state.serviceProviders, state.jobs, pinEntry, pincode, selectedService])

  function handleBookWithPro(pro) {
    const preferredServiceId =
      selectedService !== 'all' && pro.skills.includes(selectedService)
        ? selectedService
        : pro.skills.find((id) => Boolean(getServiceById(id))) || serviceCatalog[0].id
    const targetAreaIndex =
      pinEntry && Number.isInteger(pinEntry.areaIndex) ? pinEntry.areaIndex : area

    onClose()
    if (onSelectProvider) {
      onSelectProvider(pro)
      return
    }
    openModal('booking', {
      serviceId: preferredServiceId,
      pin: pincode || '201014',
      location: targetAreaIndex,
      preferredProviderId: pro.id,
      preferredProviderName: pro.name,
    })
  }

  const availableCount = professionals.filter((p) => p.status === 'available').length

  if (!open) return null

  return (
    <div className="pro-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button
        type="button"
        className="pro-drawer-backdrop"
        aria-label="Close professionals list"
        onClick={onClose}
      />
      <aside className="pro-drawer-panel">
        <div className="pro-drawer-handle" aria-hidden="true" />
        <div className="pro-drawer-head">
          <div className="min-w-0">
            <h2 id={titleId} ref={headingRef} tabIndex={-1} className="outline-none text-xl">
              Service professionals
            </h2>
            <p className="text-sm text-muted flex flex-wrap items-center gap-1.5 mt-0.5">
              <MapPin size={14} className="text-brand shrink-0" aria-hidden="true" />
              <span>{pinEntry ? `${pinEntry.areaName} (${pinEntry.pincode})` : areas[area]}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {availableCount} available, {professionals.length} registered
              </span>
            </p>
          </div>
          <button type="button" className="close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="pro-drawer-disclosure" role="note">
          <ShieldCheck size={15} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Demonstration profiles and availability derived from shared sample data. Personal
            contact details are never shown.
          </span>
        </div>

        <div className="pro-drawer-filters" role="group" aria-label="Filter professionals by service">
          <button
            type="button"
            className={'ds-filter-btn' + (selectedService === 'all' ? ' is-active' : '')}
            aria-pressed={selectedService === 'all'}
            onClick={() => setSelectedService('all')}
          >
            All
          </button>
          {serviceCatalog.map((svc) => (
            <button
              key={svc.id}
              type="button"
              className={'ds-filter-btn' + (selectedService === svc.id ? ' is-active' : '')}
              aria-pressed={selectedService === svc.id}
              onClick={() => setSelectedService(svc.id)}
            >
              {svc.name}
            </button>
          ))}
        </div>

        <div className="pro-drawer-body">
          {professionals.length === 0 ? (
            <div className="ds-empty">
              <h3>No matching professionals</h3>
              <p>Try selecting another service category or a supported area PIN.</p>
            </div>
          ) : (
            professionals.map((pro) => {
              const canBook = pro.status === 'available'
              return (
                <article key={pro.id} className="pro-profile-card">
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="pro-avatar" aria-hidden="true">
                      {initialsOf(pro.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-ink truncate">{pro.name}</strong>
                        <StatusBadge status={pro.status} />
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-muted">
                        {pro.sampleRating && (
                          <span className="inline-flex items-center gap-1 font-bold text-ink tabular-nums">
                            <Star size={12} fill="#f5b233" stroke="#d99316" aria-hidden="true" />
                            {pro.sampleRating} sample
                          </span>
                        )}
                        <span className="tabular-nums">
                          {pro.openJobs}/{pro.maxJobs} open jobs
                        </span>
                        <span>
                          {pro.status === 'available'
                            ? 'Eligible'
                            : pro.status === 'busy'
                              ? 'At capacity'
                              : 'Offline'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {filterSupportedServiceIds(pro.skills).map((skillId) => {
                          const svc = getServiceById(skillId)
                          return (
                            <span key={skillId} className="pro-skill-pill">
                              {svc?.name || skillId}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 pt-3 border-t border-line flex items-center justify-end">
                    <button
                      type="button"
                      className="btn pro-drawer-book-btn"
                      disabled={!canBook}
                      onClick={() => handleBookWithPro(pro)}
                    >
                      {canBook ? 'Book' : 'Unavailable'}
                    </button>
                  </div>
                </article>
              )
            })
          )}
        </div>
      </aside>
    </div>
  )
}
