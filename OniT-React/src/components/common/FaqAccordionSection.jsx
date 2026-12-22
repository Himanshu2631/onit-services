import { useEffect, useId, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CircleCheck,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Headset,
  IndianRupee,
  MapPin,
  MessageSquare,
  MessageSquareWarning,
  Minus,
  Plus,
  Receipt,
  RefreshCcw,
  ShieldCheck,
  Star,
  UserCheck,
  Wrench,
} from 'lucide-react'
import './faqAccordion.css'

const FAQ_ICON_MAP = {
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Headset,
  IndianRupee,
  MapPin,
  MessageSquare,
  MessageSquareWarning,
  Receipt,
  RefreshCcw,
  ShieldCheck,
  Star,
  UserCheck,
  Wrench,
}

function resolveInitialOpenId(items, defaultOpenFirstDesktop) {
  if (!defaultOpenFirstDesktop || !Array.isArray(items) || items.length === 0) return ''
  const firstId = items[0].id || items[0].q
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(min-width: 960px)').matches ? firstId : ''
  }
  return firstId
}

export default function FaqAccordionSection({
  id,
  icon: BadgeIcon = ShieldCheck,
  eyebrow,
  headingLead,
  headingAccent,
  description,
  trustPoints = [],
  items = [],
  defaultOpenFirstDesktop = true,
  resetKey,
  variant = 'default',
  sectionClassName = '',
  wrapClassName = 'faq-sec-wrap',
}) {
  const isCompact = variant === 'compact'
  const baseId = useId()
  const [openId, setOpenId] = useState(() =>
    resolveInitialOpenId(items, defaultOpenFirstDesktop),
  )

  useEffect(() => {
    if (resetKey === undefined) return
    setOpenId(resolveInitialOpenId(items, defaultOpenFirstDesktop))
    // Intentionally reset when caller's resetKey changes (e.g. role tab switch)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey])

  if (!items.length) return null

  return (
    <section
      id={id}
      className={['faq-sec', isCompact ? 'is-compact' : '', sectionClassName]
        .filter(Boolean)
        .join(' ')}
      aria-labelledby={`${baseId}-heading`}
    >
      <div className={wrapClassName}>
        <div className="faq-sec-card faq-sec-grid">
          <div className="faq-sec-intro">
            <div className="faq-sec-badge" aria-hidden="true">
              <BadgeIcon size={isCompact ? 20 : 24} strokeWidth={1.9} />
            </div>

            {eyebrow && <span className="faq-sec-eyebrow">{eyebrow}</span>}

            <h2 id={`${baseId}-heading`} className="faq-sec-heading">
              {headingLead}
              {headingAccent && <span>{headingAccent}</span>}
            </h2>

            {description && <p className="faq-sec-sub">{description}</p>}

            {trustPoints.length > 0 && (
              <ul className="faq-sec-points">
                {trustPoints.map((point) => (
                  <li key={point}>
                    <CircleCheck
                      size={17}
                      strokeWidth={2}
                      className="faq-sec-point-icon"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="faq-sec-list">
            {items.map((item) => {
              const itemId = item.id || item.q
              const isOpen = openId === itemId
              const panelId = `${baseId}-panel-${itemId}`
              const triggerId = `${baseId}-trigger-${itemId}`
              const Icon = FAQ_ICON_MAP[item.icon] || MessageSquare

              return (
                <div key={itemId} className={'faq-sec-item' + (isOpen ? ' is-open' : '')}>
                  <button
                    id={triggerId}
                    type="button"
                    className="faq-sec-trigger"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId((prev) => (prev === itemId ? '' : itemId))}
                  >
                    <span className="faq-sec-q-group">
                      <span className="faq-sec-cat-icon" aria-hidden="true">
                        <Icon size={17} strokeWidth={1.9} />
                      </span>
                      <span className="faq-sec-q-text">{item.q}</span>
                    </span>
                    <span className="faq-sec-toggle" aria-hidden="true">
                      {isOpen ? (
                        <Minus size={15} strokeWidth={2.25} />
                      ) : (
                        <Plus size={15} strokeWidth={2.25} />
                      )}
                    </span>
                  </button>

                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="faq-sec-panel"
                    aria-hidden={!isOpen}
                    inert={!isOpen ? '' : undefined}
                  >
                    <div className="faq-sec-panel-inner">
                      <p>{item.a}</p>
                      {item.action?.to && item.action?.label && (
                        <Link to={item.action.to} className="faq-sec-action-link">
                          <span>{item.action.label}</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
