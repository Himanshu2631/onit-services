import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, MapPin, Wrench } from 'lucide-react'
import { getServiceById } from '../../../data/catalog'
import ServiceThumbnail from '../../common/ServiceThumbnail'

export default function RequestsSidebar({
  todaysSchedule = [],
  provider,
  pincodeCoverage = [],
}) {
  const [showAllSkills, setShowAllSkills] = useState(false)
  const [showAllAreas, setShowAllAreas] = useState(false)

  const skillItems = (Array.isArray(provider?.skills) ? provider.skills : []).map((id) => ({
    id,
    name: getServiceById(id)?.name || id,
  }))
  const covMap = new Map(
    (Array.isArray(pincodeCoverage) ? pincodeCoverage : []).map((c) => [c.pincode, c]),
  )
  const areaItems = (Array.isArray(provider?.pincodes) ? provider.pincodes : []).map((pin) => ({
    pin,
    name: covMap.get(pin)?.areaName || `PIN ${pin}`,
  }))

  const visibleSkills = showAllSkills ? skillItems : skillItems.slice(0, 4)
  const visibleAreas = showAllAreas ? areaItems : areaItems.slice(0, 4)

  const nextUpcomingId =
    todaysSchedule.find((s) => s.status === 'in_progress')?.id ||
    todaysSchedule[0]?.id ||
    ''

  return (
    <aside className="prq-sidebar" aria-label="Schedule and work preferences">
      {/* Today's Confirmed Schedule */}
      <section className="prq-side-card" aria-labelledby="prq-sched-heading">
        <div className="prq-side-head">
          <h2 id="prq-sched-heading">
            <CalendarDays size={17} aria-hidden="true" />
            <span>Today&apos;s schedule</span>
          </h2>
          <span className="prq-side-count tabular-nums">{todaysSchedule.length}</span>
        </div>

        {todaysSchedule.length === 0 ? (
          <p className="prq-side-empty">No confirmed appointments today.</p>
        ) : (
          <ol className="prq-sched-list">
            {todaysSchedule.map((item) => {
              const isNext = item.id === nextUpcomingId
              const isActive = item.status === 'in_progress'
              return (
                <li
                  key={item.id}
                  className={
                    'prq-sched-item' +
                    (isNext ? ' is-next' : '') +
                    (isActive ? ' is-live' : '')
                  }
                >
                  <div className="prq-sched-rail" aria-hidden="true">
                    <span className={'prq-sched-dot' + (isActive ? ' is-live' : '')} />
                    <span className="prq-sched-line" />
                  </div>

                  <div className="prq-sched-body">
                    <strong className="prq-sched-time tabular-nums">
                      {item.scheduledSlot}
                    </strong>
                    <div className="prq-sched-row">
                      <span className="prq-mini-thumb" aria-hidden="true">
                        <ServiceThumbnail
                          serviceId={item.serviceId}
                          size={26}
                          className="prq-thumb-img"
                          fallbackClassName="prq-thumb-fallback"
                        />
                      </span>
                      <div className="min-w-0">
                        <strong className="prq-sched-svc">{item.serviceName}</strong>
                        <small>{item.taskLabel}</small>
                      </div>
                    </div>
                    <div className="prq-sched-foot">
                      <span>{item.locality}</span>
                      <span className="prq-sched-status">
                        {isActive ? 'In progress' : 'Accepted'}
                      </span>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        <Link to="/provider/jobs" className="prq-side-link">
          <span>View full schedule</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </section>

      {/* Work Preferences Summary */}
      <section className="prq-side-card" aria-labelledby="prq-pref-heading">
        <h2 id="prq-pref-heading" className="prq-pref-title">
          Your work preferences
        </h2>

        <div className="prq-pref-group">
          <div className="prq-pref-head">
            <span>
              <Wrench size={14} aria-hidden="true" />
              Registered skills
            </span>
            <Link to="/provider/skills" className="prq-inline-nav">
              Manage skills →
            </Link>
          </div>
          <div className="prq-chip-row">
            {visibleSkills.map((s) => (
              <span key={s.id} className="prq-pref-chip">
                {s.name}
              </span>
            ))}
            {skillItems.length > 4 && (
              <button
                type="button"
                className="prq-more-chip"
                onClick={() => setShowAllSkills((v) => !v)}
              >
                {showAllSkills ? 'Show less' : `+${skillItems.length - 4} more`}
              </button>
            )}
          </div>
        </div>

        <div className="prq-pref-group">
          <div className="prq-pref-head">
            <span>
              <MapPin size={14} aria-hidden="true" />
              Service areas
            </span>
            <Link to="/provider/areas" className="prq-inline-nav">
              Manage service areas →
            </Link>
          </div>
          <div className="prq-chip-row">
            {visibleAreas.map((a) => (
              <span key={a.pin} className="prq-pref-chip">
                {a.name}
              </span>
            ))}
            {areaItems.length > 4 && (
              <button
                type="button"
                className="prq-more-chip"
                onClick={() => setShowAllAreas((v) => !v)}
              >
                {showAllAreas ? 'Show less' : `+${areaItems.length - 4} more`}
              </button>
            )}
          </div>
        </div>
      </section>
    </aside>
  )
}
