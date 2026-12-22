import { useEffect, useRef, useState } from 'react'
import { BadgeCheck, Map as MapIcon, MapPin, Users } from 'lucide-react'
import { LEGACY_BUSINESS_STATS } from '../../data/company'
import { prefersReducedMotion } from '../../utils/animatedCounter'
import AnimatedCounter from '../common/AnimatedCounter'

const STAT_ICONS = {
  Users,
  BadgeCheck,
  MapPin,
  Map: MapIcon,
}

export default function BusinessStatsBand({ stats = LEGACY_BUSINESS_STATS }) {
  const sectionRef = useRef(null)
  const triggeredRef = useRef(false)
  const canAnimate =
    typeof window !== 'undefined' &&
    typeof window.IntersectionObserver === 'function' &&
    typeof window.requestAnimationFrame === 'function' &&
    !prefersReducedMotion()

  const [started, setStarted] = useState(() => !canAnimate)

  useEffect(() => {
    if (!canAnimate || triggeredRef.current) {
      setStarted(true)
      return
    }
    const el = sectionRef.current
    if (!el) return

    const observer = new window.IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          triggeredRef.current = true
          setStarted(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [canAnimate])

  return (
    <section
      ref={sectionRef}
      className="hm-stats-band"
      aria-label="OniT business highlights"
      data-stats-started={started ? 'true' : 'false'}
    >
      <div className="frame">
        <div className="hm-stats-grid">
          {stats.map((stat) => {
            const Icon = STAT_ICONS[stat.icon] || Users
            return (
              <div className="hm-stat-cell" key={stat.id}>
                <Icon size={20} className="hm-stat-icon" strokeWidth={1.85} aria-hidden="true" />
                <AnimatedCounter
                  value={stat.value}
                  suffix={stat.suffix}
                  active={started}
                  className="hm-stat-value"
                />
                <span className="hm-stat-label">{stat.label}</span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
