import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Calendar,
  Factory,
  House,
  Info,
  MapPin,
  ShieldCheck,
  UserRound,
  Wrench,
} from 'lucide-react'
import { ROLES } from './roles.js'
import './RolePicker.css'

const ROLE_ICONS = {
  customer: House,
  client: Building2,
  oem: Factory,
  provider: Wrench,
}

function RolePreviewCard({ roleId }) {
  if (roleId === 'client') {
    return (
      <div className="ws-mini-body">
        <div className="ws-mini-kpis">
          <div className="ws-mini-kpi">
            <span>Total requests</span>
            <strong>48</strong>
          </div>
          <div className="ws-mini-kpi">
            <span>Active tickets</span>
            <strong>9</strong>
          </div>
          <div className="ws-mini-kpi">
            <span>Completed</span>
            <strong>35</strong>
          </div>
        </div>
        <div className="ws-mini-divider" />
        <div className="ws-mini-section-label">Business locations</div>
        <ul className="ws-mini-list">
          <li>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={13} aria-hidden="true" />
              Indirapuram HQ
            </span>
            <span className="ws-mini-pill">4 open</span>
          </li>
          <li>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={13} aria-hidden="true" />
              Noida Sector 62
            </span>
            <span className="ws-mini-pill">3 open</span>
          </li>
          <li>
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={13} aria-hidden="true" />
              Vaishali Branch
            </span>
            <span className="ws-mini-pill">2 open</span>
          </li>
        </ul>
      </div>
    )
  }

  if (roleId === 'oem') {
    return (
      <div className="ws-mini-body">
        <div className="ws-mini-kpis ws-mini-kpis-2">
          <div className="ws-mini-kpi">
            <span>Product tickets</span>
            <strong>38</strong>
          </div>
          <div className="ws-mini-kpi">
            <span>Pending verification</span>
            <strong>6</strong>
          </div>
        </div>
        <div className="ws-mini-divider" />
        <div className="ws-mini-section-label inline-flex items-center gap-1.5">
          <ShieldCheck size={13} aria-hidden="true" />
          Warranty distribution
        </div>
        <div className="ws-mini-bars">
          <div className="ws-mini-bar-row">
            <div>
              <span>In warranty</span>
              <strong>21</strong>
            </div>
            <div className="ws-mini-track">
              <span className="is-teal" style={{ width: '55%' }} />
            </div>
          </div>
          <div className="ws-mini-bar-row">
            <div>
              <span>Expired / paid</span>
              <strong>11</strong>
            </div>
            <div className="ws-mini-track">
              <span className="is-ink" style={{ width: '29%' }} />
            </div>
          </div>
          <div className="ws-mini-bar-row">
            <div>
              <span>Pending verification</span>
              <strong>6</strong>
            </div>
            <div className="ws-mini-track">
              <span className="is-muted" style={{ width: '16%' }} />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (roleId === 'provider') {
    return (
      <div className="ws-mini-body">
        <div className="ws-mini-job-head">
          <div>
            <small>Upcoming job</small>
            <strong>Switchboard inspection</strong>
          </div>
          <span className="ws-mini-status">Assigned</span>
        </div>
        <div className="ws-mini-divider" />
        <dl className="ws-mini-dl">
          <div>
            <dt>
              <MapPin size={13} aria-hidden="true" />
              Service area
            </dt>
            <dd>Indirapuram · 201014</dd>
          </div>
          <div>
            <dt>
              <Calendar size={13} aria-hidden="true" />
              Scheduled time
            </dt>
            <dd>Today · 4:00 – 6:00 pm</dd>
          </div>
          <div>
            <dt>
              <Wrench size={13} aria-hidden="true" />
              Assignment status
            </dt>
            <dd>Ready to accept</dd>
          </div>
        </dl>
        <div className="ws-mini-steps" aria-hidden="true">
          <span className="is-on" />
          <span className="is-on" />
          <span />
          <span />
        </div>
      </div>
    )
  }

  // Default: Customer Preview
  return (
    <div className="ws-mini-body">
      <div className="ws-mini-job-head">
        <div>
          <small>Upcoming booking</small>
          <strong>AC Repair · Cooling check</strong>
        </div>
        <span className="ws-mini-status">Accepted</span>
      </div>
      <div className="ws-mini-divider" />
      <dl className="ws-mini-dl">
        <div>
          <dt>
            <Calendar size={13} aria-hidden="true" />
            Appointment
          </dt>
          <dd>Tomorrow · 12:00 – 2:00 pm</dd>
        </div>
        <div>
          <dt>
            <UserRound size={13} aria-hidden="true" />
            Technician
          </dt>
          <dd>Sample Pro (Assigned)</dd>
        </div>
        <div>
          <dt>
            <MapPin size={13} aria-hidden="true" />
            Location
          </dt>
          <dd>Indirapuram · 201014</dd>
        </div>
      </dl>
      <div className="ws-mini-steps" aria-hidden="true">
        <span className="is-on" />
        <span className="is-on" />
        <span className="is-on" />
        <span />
      </div>
    </div>
  )
}

export default function RolePicker({
  loginPath = (id) => '/login/' + id,
  onExploreDashboard,
}) {
  const [activeId, setActiveId] = useState(ROLES[0].id)
  const [hasInteracted, setHasInteracted] = useState(false)
  const activeRole = ROLES.find((r) => r.id === activeId) || ROLES[0]

  function selectPreview(id) {
    if (id !== activeId) {
      setHasInteracted(true)
      setActiveId(id)
    }
  }

  return (
    <div className="ws-picker">
      <header className="ws-header">
        <h1>Choose your workspace</h1>
        <p>Sign in to your account or explore a dashboard with sample data.</p>
      </header>

      <div className="ws-grid">
        {/* Left column (~58%) — Four minimal vertical role rows */}
        <div className="ws-list" role="region" aria-label="Available workspaces">
          {ROLES.map((r) => {
            const Icon = ROLE_ICONS[r.id] || House
            const isSelected = activeId === r.id
            const link = loginPath(r.id)

            return (
              <article
                key={r.id}
                className={'ws-row' + (isSelected ? ' is-selected' : '')}
                onMouseEnter={() => selectPreview(r.id)}
                onFocusCapture={() => selectPreview(r.id)}
              >
                <div className="ws-row-main">
                  <span className="ws-row-icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.9} />
                  </span>
                  <div className="ws-row-copy">
                    <h2>{r.role}</h2>
                    <p>{r.desc}</p>
                  </div>
                </div>

                <div className="ws-row-actions">
                  <Link
                    to={link}
                    className="ws-btn-signin"
                    aria-label={`Sign in as ${r.role}`}
                  >
                    <span>Sign in</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    className="ws-btn-demo"
                    aria-label={`Try ${r.role} demo`}
                    onClick={() => onExploreDashboard?.(r.id)}
                  >
                    Try demo
                  </button>
                </div>
              </article>
            )
          })}

          <p className="ws-note" role="note">
            <Info size={14} aria-hidden="true" />
            <span>Sample data only. No real passwords or SMS verification required.</span>
          </p>
        </div>

        {/* Right column (~42%) — Restrained deep-teal interactive preview panel (desktop only) */}
        <aside className="ws-preview-shell" aria-label="Interactive workspace preview">
          <div className="ws-preview-top">
            <span className="ws-preview-eyebrow">Live Preview</span>
            <span className="ws-preview-badge">Sample data</span>
          </div>

          <div
            key={activeRole.id}
            className={'ws-mini-card' + (hasInteracted ? ' is-switching' : '')}
          >
            <div className="ws-mini-head">
              <div>
                <strong>{activeRole.previewTitle}</strong>
                <span>{activeRole.previewSubtitle}</span>
              </div>
              <span className="ws-mini-dot" aria-hidden="true" />
            </div>
            <RolePreviewCard roleId={activeRole.id} />
          </div>

          <p className="ws-preview-caption">
            Illustrative preview only. Account data appears after sign-in.
          </p>
        </aside>
      </div>
    </div>
  )
}
