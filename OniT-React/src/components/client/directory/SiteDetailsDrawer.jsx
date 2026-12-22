import { useEffect, useId, useRef, useState } from 'react'
import { ArrowRight, Check, Copy, MapPin, Plus, X } from 'lucide-react'
import { getServiceById, serviceCatalog } from '../../../data/catalog'
import {
  computeSiteJobStats,
  formatShortDate,
  getPersonInitials,
} from '../../../utils/corporateDirectory'
import { StatusBadge } from '../../common/DashboardUI'
import ServiceThumbnail from '../../common/ServiceThumbnail'
import CoverageIndicator from './CoverageIndicator'

async function copySafe(text) {
  if (!text) return false
  if (navigator?.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fallback
    }
  }
  return false
}

export default function SiteDetailsDrawer({
  site,
  jobs = [],
  pincodeCoverage = [],
  onClose,
  onEditSite,
  onNewRequest,
  onSetDefault,
  onViewRequests,
}) {
  const titleId = useId()
  const closeBtnRef = useRef(null)
  const [copiedKey, setCopiedKey] = useState('')

  useEffect(() => {
    setCopiedKey('')
  }, [site?.id])

  useEffect(() => {
    if (!site) return undefined
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.setTimeout(() => closeBtnRef.current?.focus(), 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      document.removeEventListener('keydown', onKey)
    }
  }, [site, onClose])

  if (!site) return null

  const stats = computeSiteJobStats(site, jobs)

  async function handleCopy(key, val) {
    const ok = await copySafe(val)
    if (ok) {
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey(''), 1800)
    }
  }

  return (
    <div className="cd-drawer-layer" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <button type="button" className="cd-drawer-backdrop" aria-label="Close site details" onClick={onClose} />
      <aside className="cd-drawer-panel">
        <header className="cd-drawer-head">
          <div className="min-w-0">
            <span className="cd-drawer-eyebrow">Site details</span>
            <h2 id={titleId} className="cd-drawer-title">{site.name}</h2>
            <div className="cd-drawer-badges">
              {site.archived ? (
                <span className="cd-archived-badge">Archived</span>
              ) : (
                <span className="cd-active-pill">Active</span>
              )}
              {site.isDefault && !site.archived && (
                <span className="cd-default-badge">Default site</span>
              )}
            </div>
          </div>
          <button ref={closeBtnRef} type="button" className="cd-drawer-close" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="cd-drawer-body">
          {/* 1. Location Information */}
          <section className="cd-drawer-sec">
            <h3 className="cd-sec-label">Location information</h3>
            <div className="cd-loc-box">
              <MapPin size={16} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <strong>{[site.city, site.pincode].filter(Boolean).join(' · ')}</strong>
                <p>{site.address}</p>
              </div>
              <button
                type="button"
                className="cd-copy-icon-btn"
                aria-label="Copy site address"
                onClick={() => handleCopy('addr', site.address)}
              >
                {copiedKey === 'addr' ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
            <CoverageIndicator
              pincode={site.pincode}
              pincodeCoverage={pincodeCoverage}
              serviceCatalog={serviceCatalog}
              onNavigate={onClose}
            />
          </section>

          {/* 2. Primary Site Contact */}
          <section className="cd-drawer-sec">
            <h3 className="cd-sec-label">Primary site contact</h3>
            {site.contactName ? (
              <div className="cd-contact-box">
                <span className="cd-avatar is-lg" aria-hidden="true">
                  {getPersonInitials(site.contactName)}
                </span>
                <div className="min-w-0 flex-1">
                  <strong>{site.contactName}</strong>
                  {site.contactPhone && (
                    <span className="tabular-nums">{site.contactPhone}</span>
                  )}
                </div>
                {site.contactPhone && (
                  <button
                    type="button"
                    className="cd-copy-icon-btn"
                    aria-label="Copy site contact number"
                    onClick={() => handleCopy('phone', site.contactPhone)}
                  >
                    {copiedKey === 'phone' ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                )}
              </div>
            ) : (
              <p className="cd-muted-note">No site contact recorded.</p>
            )}
          </section>

          {/* 3. Service Activity */}
          <section className="cd-drawer-sec">
            <h3 className="cd-sec-label">Service activity</h3>
            <div className="cd-activity-grid">
              <div>
                <strong className="tabular-nums">{stats.active}</strong>
                <span>Active</span>
              </div>
              <div>
                <strong className="tabular-nums">{stats.completed}</strong>
                <span>Completed</span>
              </div>
              <div>
                <strong className="tabular-nums">{stats.total}</strong>
                <span>Total</span>
              </div>
            </div>
          </section>

          {/* 4. Recent Service Requests */}
          <section className="cd-drawer-sec">
            <div className="cd-sec-head-inline">
              <h3 className="cd-sec-label">Recent service requests</h3>
              <button
                type="button"
                className="cd-inline-link"
                onClick={() => {
                  onClose()
                  onViewRequests(site.id)
                }}
              >
                <span>View all</span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
            {stats.linkedJobs.length === 0 ? (
              <p className="cd-muted-note">No service requests recorded for this site yet.</p>
            ) : (
              <div className="cd-recent-list">
                {stats.linkedJobs.slice(0, 3).map((job) => (
                  <div key={job.id} className="cd-recent-row">
                    <span className="cd-svc-thumb" aria-hidden="true">
                      <ServiceThumbnail
                        serviceId={job.serviceId}
                        size={26}
                        className="cd-svc-img"
                        fallbackClassName="cd-svc-fallback"
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <strong>{job.taskLabel || getServiceById(job.serviceId)?.name}</strong>
                      <small className="tabular-nums">
                        #{job.ref} · {formatShortDate(job.createdAt)}
                      </small>
                    </div>
                    <StatusBadge status={job.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* 5. Actions */}
        <footer className="cd-drawer-foot">
          <button
            type="button"
            className="cd-btn-outline"
            onClick={() => {
              onClose()
              onEditSite(site)
            }}
          >
            Edit site
          </button>
          {!site.archived && !site.isDefault && (
            <button
              type="button"
              className="cd-btn-outline"
              onClick={() => onSetDefault(site)}
            >
              Set default
            </button>
          )}
          {!site.archived && (
            <button
              type="button"
              className="cd-btn-primary"
              onClick={() => {
                onClose()
                onNewRequest(site.id)
              }}
            >
              <Plus size={15} aria-hidden="true" />
              <span>New request</span>
            </button>
          )}
        </footer>
      </aside>
    </div>
  )
}
