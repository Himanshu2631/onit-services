import { useMemo, useState } from 'react'
import { ArrowRight, Search, X } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import { StatusBadge } from '../../common/DashboardUI'
import TechnicianWorkloadIndicator from './TechnicianWorkloadIndicator'

export default function TechnicianWorkloadView({
  rows = [],
  oemCategories = [],
  onOpenTicket,
}) {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [capacityOnly, setCapacityOnly] = useState(false)
  const [selectedTechId, setSelectedTechId] = useState('')

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rows.filter((row) => {
      if (categoryFilter !== 'all' && !row.skills.includes(categoryFilter)) return false
      if (capacityOnly && row.remainingSlots <= 0) return false
      if (q) {
        const hay = [row.name, ...row.pincodes, ...row.matchedCategories.map((c) => c.name)]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [rows, search, categoryFilter, capacityOnly])

  const selectedTech = selectedTechId
    ? rows.find((r) => r.id === selectedTechId) || null
    : null

  return (
    <section className="oal-wl-section" aria-label="Technician workload directory">
      <div className="oal-toolbar-card">
        <div className="oal-search-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="oal-search-input"
            placeholder="Search technician, category or PIN code"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="oal-search-clear"
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="oal-filter-fields">
          <label className="oal-field">
            <span>Category</span>
            <select
              className="oal-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All categories</option>
              {oemCategories.map((cid) => (
                <option key={cid} value={cid}>
                  {getServiceById(cid)?.name || cid}
                </option>
              ))}
            </select>
          </label>

          <label className="oal-check-toggle">
            <input
              type="checkbox"
              checked={capacityOnly}
              onChange={(e) => setCapacityOnly(e.target.checked)}
            />
            <span>Has remaining capacity</span>
          </label>
        </div>
      </div>

      <div className="oal-table-card">
        <div className="oal-table-wrap">
          <table className="oal-table">
            <thead>
              <tr>
                <th scope="col">Technician</th>
                <th scope="col">Supported categories</th>
                <th scope="col">Coverage (PIN)</th>
                <th scope="col" className="is-num">Active / Capacity</th>
                <th scope="col">Utilisation</th>
                <th scope="col" className="is-action">Action</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((tech) => (
                <tr key={tech.id} className="oal-table-row" onClick={() => setSelectedTechId(tech.id)}>
                  <td>
                    <div className="oal-tech-id">
                      <span className="oal-avatar" aria-hidden="true">
                        {tech.initials}
                      </span>
                      <div>
                        <strong>{tech.name}</strong>
                        <small>{tech.availability}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="oal-skill-chips">
                      {tech.matchedCategories.length > 0 ? (
                        tech.matchedCategories.map((c) => (
                          <span key={c.serviceId} className="oal-skill-chip">
                            {c.name}
                          </span>
                        ))
                      ) : (
                        <span className="oal-muted-sm">Other categories</span>
                      )}
                    </div>
                  </td>
                  <td className="tabular-nums oal-pins-cell">
                    {tech.pincodes.join(', ') || '—'}
                  </td>
                  <td className="is-num tabular-nums">
                    <strong>{tech.activeJobs}</strong> / {tech.maxJobs}
                  </td>
                  <td>
                    <div className="oal-util-cell">
                      <TechnicianWorkloadIndicator
                        openJobs={tech.activeJobs}
                        maxJobs={tech.maxJobs}
                        compact
                      />
                      <span className="tabular-nums oal-util-pct">{tech.utilizationPct}%</span>
                    </div>
                  </td>
                  <td className="is-action" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className="oal-view-wl-btn"
                      onClick={() => setSelectedTechId(tech.id)}
                    >
                      <span>View workload</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <ul className="oal-mob-wl-list" aria-label="Technicians">
          {visible.map((tech) => (
            <li key={tech.id} className="oal-mob-wl-card">
              <div className="oal-tech-id">
                <span className="oal-avatar" aria-hidden="true">
                  {tech.initials}
                </span>
                <div className="min-w-0">
                  <strong>{tech.name}</strong>
                  <small className="tabular-nums">
                    {tech.activeJobs} / {tech.maxJobs} active jobs ({tech.utilizationPct}%)
                  </small>
                </div>
              </div>
              <TechnicianWorkloadIndicator openJobs={tech.activeJobs} maxJobs={tech.maxJobs} compact />
              <button
                type="button"
                className="oal-btn-outline is-full"
                onClick={() => setSelectedTechId(tech.id)}
              >
                View workload
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Read-only Workload Drawer */}
      {selectedTech && (
        <div className="oal-modal-layer is-drawer" role="dialog" aria-modal="true" aria-label="Technician workload details">
          <button
            type="button"
            className="oal-drawer-backdrop"
            aria-label="Close workload details"
            onClick={() => setSelectedTechId('')}
          />
          <aside className="oal-drawer-panel">
            <header className="oal-drawer-head">
              <div>
                <h2>{selectedTech.name}</h2>
                <p className="tabular-nums">
                  {selectedTech.activeJobs} of {selectedTech.maxJobs} total platform active jobs
                </p>
              </div>
              <button
                type="button"
                className="oal-close-btn"
                aria-label="Close"
                onClick={() => setSelectedTechId('')}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </header>

            <div className="oal-drawer-body">
              <TechnicianWorkloadIndicator
                openJobs={selectedTech.activeJobs}
                maxJobs={selectedTech.maxJobs}
              />

              <p className="oal-privacy-note">
                Total active job count includes assignments across all service roles to prevent
                over-allocation. Only tickets belonging to your OEM account are listed below.
              </p>

              <h3>Your assigned OEM tickets ({selectedTech.oemAssignedTickets.length})</h3>
              {selectedTech.oemAssignedTickets.length === 0 ? (
                <p className="oal-muted-sm">No active tickets from your OEM account assigned right now.</p>
              ) : (
                <ul className="oal-assigned-list">
                  {selectedTech.oemAssignedTickets.map((job) => (
                    <li key={job.id}>
                      <button
                        type="button"
                        className="oal-assigned-row"
                        onClick={() => {
                          setSelectedTechId('')
                          onOpenTicket(job)
                        }}
                      >
                        <div>
                          <strong className="tabular-nums">#{job.ref}</strong>
                          <small className="tabular-nums">
                            PIN {job.pincode} · {job.priority || 'Medium'}
                          </small>
                        </div>
                        <StatusBadge status={job.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  )
}
