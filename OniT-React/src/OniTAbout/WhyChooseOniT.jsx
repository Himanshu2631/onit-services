import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Clock3,
  IndianRupee,
  RefreshCcw,
  Route,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react'

const FEATURES = [
  {
    id: 'professionals',
    Icon: ShieldCheck,
    title: 'Skilled professionals',
    body: 'Professionals matched to your service needs.',
  },
  {
    id: 'pricing',
    Icon: IndianRupee,
    title: 'Transparent pricing',
    body: 'Review estimated charges before booking.',
  },
  {
    id: 'diagnosis',
    Icon: SearchCheck,
    title: 'Expert diagnosis',
    body: 'Understand the issue and recommended solution.',
  },
  {
    id: 'booking',
    Icon: Clock3,
    title: '24/7 online booking',
    body: 'Request a service anytime, subject to visit availability.',
  },
  {
    id: 'tracking',
    Icon: Route,
    title: 'Service tracking',
    body: 'Follow your booking from assignment to completion.',
  },
  {
    id: 'support',
    Icon: RefreshCcw,
    title: 'After-service support',
    body: 'Request follow-up assistance when an issue returns.',
  },
]

export default function WhyChooseOniT() {
  const listRef = useRef(null)
  const [animateReady, setAnimateReady] = useState(false)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || typeof IntersectionObserver === 'undefined' || !listRef.current) {
      setAnimateReady(false)
      setVisible(true)
      return undefined
    }

    const rect = listRef.current.getBoundingClientRect()
    if (rect.top < window.innerHeight && rect.bottom > 0) {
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
    observer.observe(listRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <section className="wc-band" aria-labelledby="why-choose-onit-heading">
      <div className="wc-grid-shell">
        {/* Left Column (~35%) — Editorial Intro & Compact CTA */}
        <div className="wc-intro">
          <span className="wc-eyebrow">WHY CHOOSE ONIT</span>
          <h2 id="why-choose-onit-heading" className="wc-heading">
            Your home.
            <span>Our responsibility.</span>
          </h2>
          <p className="wc-sub">
            From everyday repairs to after-service support, we make managing home services simpler.
          </p>
          <Link to="/services" className="btn wc-cta">
            <span>Explore our services</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {/* Right Column (~65%) — Compact 2x3 Horizontal Feature Layout */}
        <ul
          ref={listRef}
          className={
            'wc-list' +
            (animateReady && !visible ? ' is-pending' : '') +
            (animateReady && visible ? ' is-revealed' : '')
          }
        >
          {FEATURES.map(({ id, Icon, title, body }, idx) => (
            <li key={id} className="wc-item" style={{ '--wc-delay': `${idx * 60}ms` }}>
              <span className="wc-icon-ring" aria-hidden="true">
                <Icon size={20} strokeWidth={1.85} />
              </span>
              <div className="wc-copy">
                <h3 className="wc-title">{title}</h3>
                <p className="wc-body">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
