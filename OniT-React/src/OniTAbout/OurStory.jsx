import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Building2, CalendarDays, MapPin, Star, Users } from 'lucide-react'
import { BRAND_STATS } from '../data/catalog'
import { COMPANY_FACTS } from '../data/company'

const JOURNEY_MILESTONES = [
  {
    id: 'origin',
    title: `${COMPANY_FACTS.foundedYear} — Where it all began`,
    body: `OniT started in ${COMPANY_FACTS.location}, with a small team helping families find reliable home services.`,
  },
  {
    id: 'ecosystem',
    title: 'Expanding beyond homes',
    body: 'OniT extended its service ecosystem to support businesses, manufacturers and independent professionals.',
  },
  {
    id: 'today',
    title: 'OniT today',
    body: 'Independent professionals manage jobs through the OniT partner app, while manufacturers coordinate after-sales services and warranty requests through the platform.',
  },
]

const GLANCE_CELLS = [
  {
    id: 'established',
    Icon: CalendarDays,
    value: COMPANY_FACTS.foundedYear,
    label: 'Established',
    isLocation: false,
  },
  {
    id: 'location',
    Icon: MapPin,
    value: 'Ghaziabad',
    label: 'Indirapuram, Uttar Pradesh',
    isLocation: true,
  },
  {
    id: 'customers',
    Icon: Users,
    value: BRAND_STATS.customers,
    label: 'Customers served',
    isLocation: false,
  },
  {
    id: 'rating',
    Icon: Star,
    value: `${BRAND_STATS.rating}/${BRAND_STATS.ratingScale}`,
    label: 'Service rating',
    isLocation: false,
  },
]

export default function OurStory() {
  const timelineRef = useRef(null)
  const [animateReady, setAnimateReady] = useState(false)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || typeof IntersectionObserver === 'undefined' || !timelineRef.current) {
      setAnimateReady(false)
      setVisible(true)
      return undefined
    }

    // Opt into reveal animation only after confirming IntersectionObserver is available
    const rect = timelineRef.current.getBoundingClientRect()
    const alreadyInView = rect.top < window.innerHeight && rect.bottom > 0
    if (alreadyInView) {
      setAnimateReady(false)
      setVisible(true)
      return undefined
    }

    setAnimateReady(true)
    setVisible(false)

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    observer.observe(timelineRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section className="os-band" aria-labelledby="about-story-heading">
      <div className="os-grid">
        {/* Left Column (58%) — Storytelling Headline & Vertical Timeline */}
        <div className="os-story-col">
          <span className="os-eyebrow">OUR STORY</span>
          <h2 id="about-story-heading" className="os-heading">
            Small beginnings.
            <span>A growing service network.</span>
          </h2>

          <ol
            ref={timelineRef}
            className={
              'os-timeline' +
              (animateReady && !visible ? ' is-pending' : '') +
              (animateReady && visible ? ' is-revealed' : '')
            }
          >
            {JOURNEY_MILESTONES.map((item, idx) => (
              <li
                key={item.id}
                className="os-milestone"
                style={{ '--os-delay': `${idx * 80}ms` }}
              >
                <span className="os-dot" aria-hidden="true" />
                <h3 className="os-m-title">{item.title}</h3>
                <p className="os-m-body">{item.body}</p>
              </li>
            ))}
          </ol>

          <div className="os-links">
            <a href={COMPANY_FACTS.linkedinUrl} target="_blank" rel="noopener noreferrer">
              <span>Company profile</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
            <a href={COMPANY_FACTS.partnerAppUrl} target="_blank" rel="noopener noreferrer">
              <span>Partner app</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Right Column (42%) — OniT at a Glance 2×2 Snapshot */}
        <aside className="os-glance" aria-label="OniT at a glance">
          <h3 className="os-glance-heading">ONIT AT A GLANCE</h3>

          <dl className="os-glance-grid">
            {GLANCE_CELLS.map(({ id, Icon, value, label, isLocation }) => (
              <div key={id} className="os-glance-cell">
                <Icon size={22} strokeWidth={1.85} className="os-glance-icon" aria-hidden="true" />
                <dd
                  className={
                    'os-glance-val tabular-nums' + (isLocation ? ' is-location' : '')
                  }
                >
                  {value}
                </dd>
                <dt className="os-glance-label">{label}</dt>
              </div>
            ))}
          </dl>

          <div className="os-glance-foot">
            <Building2 size={16} strokeWidth={1.9} className="os-glance-foot-icon" aria-hidden="true" />
            <span>Managed by {COMPANY_FACTS.operator}</span>
          </div>
        </aside>
      </div>
    </section>
  )
}
