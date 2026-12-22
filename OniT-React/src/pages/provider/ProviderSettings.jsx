import { useState } from 'react'
import { CheckCircle2, FileCheck2, MapPin, ShieldAlert, Upload } from 'lucide-react'
import { serviceCatalog } from '../../data/catalog'
import { computeKycProgress, KYC_DOC_SLOTS } from '../../utils/providerAnalytics'
import { usePlatform } from '../../context/AppContext'
import { EmptyState, SearchInput, StatusBadge } from '../../components/common/DashboardUI'

export function ProviderSkillsView({ provider }) {
  const { actions } = usePlatform()
  const skills = provider?.skills || []
  const primary = provider?.primarySkill || skills[0] || ''

  function toggleSkill(serviceId) {
    const next = skills.includes(serviceId)
      ? skills.filter((id) => id !== serviceId)
      : [...skills, serviceId]
    if (!next.length) return
    actions.updateProviderSkills(provider.id, next, primary)
  }

  return (
    <div className="prov-stack">
      <div>
        <h1 className="b2b-h1">Skills &amp; Service Categories</h1>
        <p className="text-sm text-muted mt-1">
          Changes update assignment eligibility immediately without altering historical or active jobs.
        </p>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {serviceCatalog.map((svc) => {
          const active = skills.includes(svc.id)
          const isPrimary = primary === svc.id
          return (
            <div key={svc.id} className={'box' + (active ? ' border-brand' : '')}>
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm text-ink">{svc.name}</strong>
                {isPrimary && <span className="badge badge-completed">Primary</span>}
              </div>
              <small className="text-xs text-muted">{svc.short}</small>
              <div className="flex flex-wrap gap-2 mt-2 pt-2 border-t border-line">
                <button
                  type="button"
                  className={active ? 'outline-btn track-btn' : 'btn track-btn'}
                  disabled={active && skills.length === 1}
                  onClick={() => toggleSkill(svc.id)}
                >
                  {active ? 'Remove' : 'Add skill'}
                </button>
                {active && !isPrimary && (
                  <button
                    type="button"
                    className="action text-xs"
                    onClick={() => actions.updateProviderSkills(provider.id, skills, svc.id)}
                  >
                    Set primary
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function ProviderAreasView({ provider }) {
  const { state, actions } = usePlatform()
  const [query, setQuery] = useState('')
  const myPins = provider?.pincodes || []

  const availableAreas = state.pincodeCoverage.filter((entry) => {
    if (!entry.active) return false
    const q = query.trim().toLowerCase()
    if (!q) return true
    return entry.pincode.includes(q) || entry.areaName.toLowerCase().includes(q)
  })

  function togglePin(pin) {
    const next = myPins.includes(pin) ? myPins.filter((p) => p !== pin) : [...myPins, pin]
    if (!next.length) return
    actions.updateProviderAreas(provider.id, next)
  }

  return (
    <div className="prov-stack">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="b2b-h1">Service Areas</h1>
          <p className="text-sm text-muted mt-1">
            Manage supported demonstration PIN codes. Accepted jobs remain preserved.
          </p>
        </div>
        <SearchInput value={query} onChange={setQuery} placeholder="Search PIN or area" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {availableAreas.map((area) => {
          const active = myPins.includes(area.pincode)
          return (
            <article key={area.pincode} className={'box' + (active ? ' border-brand' : '')}>
              <div className="flex items-center justify-between gap-2">
                <strong className="inline-flex items-center gap-1.5 tabular-nums">
                  <MapPin size={15} className="text-brand" aria-hidden="true" />
                  {area.pincode}
                </strong>
                {active && <span className="badge badge-completed">Covered</span>}
              </div>
              <p className="text-sm text-ink-secondary">
                {area.areaName}, {area.city}
              </p>
              <button
                type="button"
                className={active ? 'outline-btn track-btn mt-2' : 'btn track-btn mt-2'}
                disabled={active && myPins.length === 1}
                onClick={() => togglePin(area.pincode)}
              >
                {active ? 'Remove area' : 'Add area'}
              </button>
            </article>
          )
        })}
      </div>
    </div>
  )
}

export function ProviderKycView({ provider }) {
  const { state, actions } = usePlatform()
  const record = state.providerKyc?.[provider?.id] || {}
  const progress = computeKycProgress(record)

  return (
    <div className="prov-stack">
      <div>
        <h1 className="b2b-h1">KYC &amp; Documents</h1>
        <p className="text-sm text-muted mt-1">
          Visual onboarding demonstration using fictional placeholder entries only.
        </p>
      </div>

      <div className="info info-warning flex items-start gap-2 text-xs" role="note">
        <ShieldAlert size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Do <strong>not</strong> upload real Aadhaar, PAN, bank statements or personal documents.
          All statuses below are simulated prototype placeholders — no real verification occurs.
        </span>
      </div>

      <div className="box">
        <div className="flex items-center justify-between gap-2">
          <strong className="text-sm">Sample onboarding completion</strong>
          <strong className="text-sm text-brand tabular-nums">{progress.pct}%</strong>
        </div>
        <div className="tat-bar mt-2">
          <span className="is-ok" style={{ width: `${progress.pct}%` }} />
        </div>
        <small className="text-xs text-muted tabular-nums">
          {progress.completedCount} of {progress.total} placeholder items marked submitted
        </small>
      </div>

      <div className="grid gap-3">
        {KYC_DOC_SLOTS.map((slot) => {
          const entry = record[slot.key]
          const status = entry?.status || 'not_submitted'
          return (
            <article key={slot.key} className="box flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <FileCheck2 size={16} className="text-brand" aria-hidden="true" />
                  <strong className="text-sm">{slot.label}</strong>
                  <span
                    className={
                      'badge ' +
                      (status === 'demo_verified'
                        ? 'badge-completed'
                        : status === 'sample_submitted'
                          ? 'badge-assigned'
                          : 'badge-pending')
                    }
                  >
                    {status === 'demo_verified'
                      ? 'Demo verified'
                      : status === 'sample_submitted'
                        ? 'Sample submitted'
                        : 'Pending'}
                  </span>
                </div>
                <p className="text-xs text-muted mt-1">{slot.description}</p>
                {entry?.fileName && (
                  <small className="text-xs text-ink-secondary block mt-0.5">
                    Placeholder: {entry.fileName}
                  </small>
                )}
              </div>
              <button
                type="button"
                className="outline-btn b2b-action-btn"
                onClick={() =>
                  actions.updateProviderKyc({
                    providerId: provider.id,
                    docKey: slot.key,
                    status: 'sample_submitted',
                    fileName: `demo-${slot.key}-placeholder.pdf`,
                  })
                }
              >
                <Upload size={14} aria-hidden="true" />
                {entry ? 'Update placeholder' : 'Attach sample'}
              </button>
            </article>
          )
        })}
      </div>
    </div>
  )
}

export function ProviderSupportView({ provider, jobs }) {
  const { state, actions } = usePlatform()
  const ownJobs = jobs.filter((j) => j.assignedProviderId === provider?.id)
  const history = (state.providerSupport || []).filter((s) => s.providerId === provider?.id)
  const [jobId, setJobId] = useState(ownJobs[0]?.id || '')
  const [category, setCategory] = useState('Job escalation')
  const [description, setDescription] = useState('')
  const [savedNotice, setSavedNotice] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    if (!description.trim()) return
    actions.raiseProviderSupport({
      providerId: provider.id,
      jobId: jobId || null,
      category,
      description,
    })
    setDescription('')
    setSavedNotice('Support request saved locally.')
  }

  return (
    <div className="prov-stack">
      <div>
        <h1 className="b2b-h1">Partner Support</h1>
        <p className="text-sm text-muted mt-1">
          Log an issue linked to a job — prototype requests remain stored locally.
        </p>
      </div>

      <form className="box grid gap-3" onSubmit={handleSubmit}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">
            Related job (optional)
            <select className="ds-select" value={jobId} onChange={(e) => setJobId(e.target.value)}>
              <option value="">General partner question</option>
              {ownJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  #{j.ref} — {j.taskLabel}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Issue category
            <select className="ds-select" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="Job escalation">Job escalation</option>
              <option value="Parts clarification">Parts clarification</option>
              <option value="Customer unreachable">Customer unreachable</option>
              <option value="Sample payout question">Sample payout question</option>
            </select>
          </label>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Description
          <textarea
            rows="2"
            value={description}
            placeholder="Briefly describe the assistance needed…"
            onChange={(e) => {
              setDescription(e.target.value)
              if (savedNotice) setSavedNotice('')
            }}
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn" disabled={!description.trim()}>
            Submit support request
          </button>
          {savedNotice && (
            <span className="text-xs font-bold text-success-fg inline-flex items-center gap-1" role="status">
              <CheckCircle2 size={14} aria-hidden="true" />
              {savedNotice}
            </span>
          )}
        </div>
      </form>

      {history.length === 0 ? (
        <EmptyState title="No support requests" body="Submitted partner requests appear here." />
      ) : (
        <div className="grid gap-2.5">
          {history.map((item) => (
            <article key={item.id} className="box">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="tabular-nums text-sm">
                  #{item.id} · {item.category}
                </strong>
                <StatusBadge status={item.status} />
              </div>
              <p className="text-sm text-ink-secondary">{item.description}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

export function ProviderProfileView({ provider }) {
  const { actions } = usePlatform()
  const [name, setName] = useState(provider?.name || '')
  const [phone, setPhone] = useState(provider?.phone || '')
  const [email, setEmail] = useState(provider?.email || '')
  const [bio, setBio] = useState(provider?.bio || '')
  const [saved, setSaved] = useState(false)

  function handleSave(e) {
    e.preventDefault()
    actions.updateProviderProfile({ providerId: provider.id, name, phone, email, bio })
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="prov-stack">
      <div>
        <h1 className="b2b-h1">My Profile</h1>
        <p className="text-sm text-muted mt-1">
          Fictional technician identity persisted locally in your browser.
        </p>
      </div>
      <form className="box grid gap-3" onSubmit={handleSave}>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold">
            Display name
            <input
              type="text"
              className="ds-select"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="grid gap-1 text-sm font-bold">
            Demo phone
            <input
              type="text"
              className="ds-select tabular-nums"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
        </div>
        <label className="grid gap-1 text-sm font-bold">
          Demo email
          <input
            type="email"
            className="ds-select"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          Short bio (optional)
          <textarea
            rows="2"
            value={bio}
            placeholder="e.g. Appliance and split AC specialist"
            onChange={(e) => setBio(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn">
            Save profile
          </button>
          {saved && (
            <span className="text-xs font-bold text-success-fg" role="status">
              Saved locally
            </span>
          )}
        </div>
      </form>
    </div>
  )
}
