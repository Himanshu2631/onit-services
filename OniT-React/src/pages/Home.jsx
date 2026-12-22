import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  ShieldCheck,
  CalendarCheck,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Building2,
  Factory,
  Wrench,
  Mail,
  Phone,
  MapPin,
  QrCode,
  House,
  Settings,
} from 'lucide-react'
import { serviceCatalog, warrantyDays } from '../data/catalog'
import { BUSINESS_SOLUTIONS, COMPANY_FACTS } from '../data/company'
import {
  QR_HEADING,
  QR_SUPPORTING_TEXT,
  getQrLinkTarget,
  resolveBookingUrl,
} from '../utils/qrBooking'
import { getHomepageFollowUpSummary } from '../utils/homepageFollowUp'
import { buildBookingHandoffPayload } from '../utils/serviceDetails'
import { useApp } from '../context/AppContext'
import ServiceThumbnail from '../components/common/ServiceThumbnail'
import ServiceCategoryModal from '../components/services/ServiceCategoryModal'
import SmartSearch from '../components/SmartSearch'
import BusinessStatsBand from '../components/homepage/BusinessStatsBand'
import HowItWorks from '../components/homepage/howItWorks/HowItWorks'
import FeedbackCarousel from '../components/FeedbackCarousel'
import VlogsSection from '../components/homepage/VlogsSection'

const SOLUTION_ICONS = {
  client: Building2,
  oem: Factory,
  provider: Wrench,
}

export default function Home() {
  const { open, session, state, area, selectors } = useApp()
  const navigate = useNavigate()
  const searchInputRef = useRef(null)
  const [selectedCategory, setSelectedCategory] = useState(null)

  const currentPin = Number.isInteger(area)
    ? state.pincodeCoverage[area]?.pincode || ''
    : ''

  const bookingUrlStatus = resolveBookingUrl(import.meta.env.VITE_BOOKING_URL, {
    isProd: import.meta.env.PROD,
  })
  const qrLinkTarget = bookingUrlStatus.valid
    ? getQrLinkTarget(
        bookingUrlStatus.url,
        typeof window !== 'undefined' ? window.location.origin : '',
      )
    : null

  // Privacy-safe contextual follow-up: never expose booking refs or service history when signed out
  const followUp = useMemo(() => {
    const customerJobs =
      session?.role === 'customer' ? selectors.jobsForSession(session) : []
    return getHomepageFollowUpSummary({
      session,
      customerJobs,
      warrantyDays,
    })
  }, [session, selectors])

  function openCategoryOnServices(serviceId) {
    if (serviceId) {
      const matched = serviceCatalog.find((s) => s.id === serviceId)
      if (matched) {
        setSelectedCategory(matched)
        return
      }
    }
    navigate(serviceId ? '/services?category=' + encodeURIComponent(serviceId) : '/services')
    window.scrollTo(0, 0)
  }

  function handleSelectTaskFromModal(service, _task, taskIdx) {
    const payload = buildBookingHandoffPayload({
      service,
      taskIndex: taskIdx,
      pin: currentPin,
      areaIndex: area,
      autoAssign: true,
    })
    setSelectedCategory(null)
    open('booking', payload)
  }

  function handleCustomerFollowUp() {
    if (!followUp.latestCompleted) {
      navigate('/login/customer')
      window.scrollTo(0, 0)
      return
    }
    const job = followUp.latestCompleted
    open('booking', {
      serviceId: job.serviceId || 'ac-services',
      taskName: job.taskName,
      q: 'Same issue after my last visit',
      repeatFromJobId: job.id,
    })
  }

  return (
    <div className="hm-page">
      {/* 1. Full-Bleed White-to-Mint Hero (55% / 45%) */}
      <section className="hm-hero-band" aria-labelledby="hero-heading">
        <div className="frame hm-hero-grid">
          <div className="hm-hero-copy">
            <h1 id="hero-heading" className="hm-hero-title">
              Ab har kaam
              <span>bahut asaan.</span>
            </h1>
            <p className="hm-hero-sub">
              Find trusted professionals for home repairs, installations and everyday services.
            </p>

            <SmartSearch inputRef={searchInputRef} onBookingJump={openCategoryOnServices} />
          </div>

          <div className="hm-hero-visual">
            <div className="hm-art-stage">
              <img
                className="hm-hero-art"
                src="/room.webp"
                width="1536"
                height="1024"
                fetchPriority="high"
                alt="Technician in a teal uniform cleaning a split air conditioner filter beside a bright window"
              />
            </div>

            <div className="hero-qr-card hm-qr-panel" aria-labelledby="hero-qr-heading">
              <div className="hm-qr-row">
                {bookingUrlStatus.valid ? (
                  qrLinkTarget.isInternal ? (
                    <Link
                      to={qrLinkTarget.to}
                      className="hero-qr-box"
                      aria-label="Scan the QR or click to open OniT Services"
                    >
                      <QRCodeSVG
                        className="hero-qr-svg"
                        value={bookingUrlStatus.url}
                        size={132}
                        fgColor="#000000"
                        bgColor="#ffffff"
                        level="M"
                        marginSize={4}
                        title={QR_HEADING}
                      />
                    </Link>
                  ) : (
                    <a
                      href={qrLinkTarget.href}
                      className="hero-qr-box"
                      aria-label="Scan the QR or click to open OniT Services"
                    >
                      <QRCodeSVG
                        className="hero-qr-svg"
                        value={bookingUrlStatus.url}
                        size={132}
                        fgColor="#000000"
                        bgColor="#ffffff"
                        level="M"
                        marginSize={4}
                        title={QR_HEADING}
                      />
                    </a>
                  )
                ) : (
                  <div
                    className="hero-qr-box hero-qr-placeholder"
                    role="status"
                    aria-label="Booking QR code unavailable until a valid booking URL is configured"
                  >
                    <QrCode
                      size={30}
                      className="text-brand"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="hero-qr-placeholder-title">QR unavailable</span>
                    <span className="hero-qr-placeholder-sub">Booking URL not set</span>
                  </div>
                )}
                <div className="hero-qr-copy">
                  <strong id="hero-qr-heading" className="hero-qr-heading">
                    {QR_HEADING}
                  </strong>
                  <p className="hero-qr-text">{QR_SUPPORTING_TEXT}</p>
                </div>
              </div>

              <button
                type="button"
                className="btn hm-qr-mobile-btn"
                onClick={() => openCategoryOnServices('')}
              >
                Book Service
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Animated Business Statistics Band */}
      <BusinessStatsBand />

      {/* 3. Balanced 3×3 Compact Service Categories Grid */}
      <section className="hm-section" aria-labelledby="explore-services-heading">
        <div className="hm-section-head">
          <div>
            <h2 id="explore-services-heading">Explore our services</h2>
            <p className="hm-section-sub">Choose a category to see tasks and sample pricing.</p>
          </div>
          <Link to="/services" className="action inline-flex items-center gap-1.5 shrink-0">
            View all
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className="hm-services-grid">
          {serviceCatalog.map((svc) => {
            const minPrice = Math.min(...svc.tasks.map((t) => t.price))
            return (
              <button
                key={svc.id}
                type="button"
                className="hm-service-card"
                onClick={() => setSelectedCategory(svc)}
              >
                <span className="hm-service-thumb" aria-hidden="true">
                  <ServiceThumbnail
                    serviceId={svc.id}
                    size={60}
                    className="hm-service-thumb-img"
                    fallbackClassName="hm-service-thumb-fallback"
                  />
                </span>
                <span className="hm-service-body">
                  <strong className="hm-service-name">{svc.name}</strong>
                  <span className="hm-service-desc">
                    {svc.shortDescription || svc.summary}
                  </span>
                  <span className="hm-service-price tabular-nums">From ₹{minPrice}</span>
                </span>
                <ArrowRight size={16} className="hm-service-arrow" aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </section>

      {/* 4. Compact Contextual Follow-Up Assistance (Privacy-Safe) */}
      <section className="hm-section-tight" aria-label="Follow-up assistance">
        {followUp.mode === 'customer' ? (
          <div className="hm-followup-bar">
            <div className="hm-followup-copy">
              <span className="hm-followup-icon" aria-hidden="true">
                <ShieldCheck size={19} />
              </span>
              <div className="min-w-0">
                <strong className="block text-ink text-[15px]">
                  Issue after #{followUp.latestCompleted.ref || followUp.latestCompleted.id}?
                </strong>
                <p className="text-sm text-muted truncate">
                  {followUp.latestCompleted.serviceName}
                  {followUp.expired
                    ? ' · Sample review window ended — manual review available.'
                    : ` · ${followUp.remainingDays} of ${warrantyDays} days left in sample review window.`}
                </p>
              </div>
            </div>
            <button type="button" className="btn hm-followup-btn" onClick={handleCustomerFollowUp}>
              <CalendarCheck size={16} aria-hidden="true" />
              Request follow-up
            </button>
          </div>
        ) : (
          <div className="hm-followup-bar">
            <div className="hm-followup-copy">
              <span className="hm-followup-icon" aria-hidden="true">
                <ShieldCheck size={19} />
              </span>
              <div className="min-w-0">
                <strong className="block text-ink text-[15px]">
                  Having trouble after a recent repair?
                </strong>
                <p className="text-sm text-muted">
                  Sign in to check whether your previous service qualifies for a follow-up visit.
                </p>
              </div>
            </div>
            <Link to="/login/customer" className="outline-btn hm-followup-btn">
              Check eligibility
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>

      {/* 5. Interactive Booking Walkthrough (How It Works) */}
      <HowItWorks />

      {/* 6. Editorial Customer Ratings & Reviews (30% / 70%) */}
      <FeedbackCarousel />

      {/* 7. OniT Vlogs (Latest 3 Playable Videos) */}
      <VlogsSection compact />

      {/* 8. Editorial About OniT Section (48% visual / 52% content) */}
      <section className="hm-about-section" aria-labelledby="about-preview-heading">
        <div className="hm-about-split">
          <div className="hm-about-media">
            <div className="hm-about-frame">
              <img
                src="/team.webp"
                loading="lazy"
                width="1448"
                height="1086"
                alt="Technician in a teal uniform explaining a water purifier filter to a homeowner in a bright kitchen"
              />
            </div>
          </div>

          <div className="hm-about-copy">
            <span className="eyebrow font-bold">ABOUT ONIT</span>
            <h2 id="about-preview-heading" className="hm-about-title">
              Local roots. <span>Nationwide reach.</span>
            </h2>
            <p className="hm-about-desc">
              Since {COMPANY_FACTS.foundedYear}, OniT has been connecting households and businesses
              with skilled professionals for everyday repairs, installations and maintenance.
              Managed by {COMPANY_FACTS.operator} from {COMPANY_FACTS.location}.
            </p>

            <ul className="hm-about-highlights">
              <li className="hm-about-highlight">
                <House size={19} className="hm-about-hi-icon" strokeWidth={1.85} aria-hidden="true" />
                <div>
                  <strong>Home Services</strong>
                  <span>Repairs &amp; maintenance</span>
                </div>
              </li>
              <li className="hm-about-highlight">
                <Building2 size={19} className="hm-about-hi-icon" strokeWidth={1.85} aria-hidden="true" />
                <div>
                  <strong>Business Solutions</strong>
                  <span>Multi-location services</span>
                </div>
              </li>
              <li className="hm-about-highlight">
                <Settings size={19} className="hm-about-hi-icon" strokeWidth={1.85} aria-hidden="true" />
                <div>
                  <strong>OEM Support</strong>
                  <span>After-sales assistance</span>
                </div>
              </li>
            </ul>

            <Link to="/about" className="btn hm-about-cta">
              Discover our story
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Deep Teal Full-Width Business Solutions */}
      <section className="hm-band-business" aria-labelledby="business-heading">
        <div className="frame">
          <div className="max-w-2xl">
            <span className="business-eyebrow">FOR BUSINESSES &amp; PARTNERS</span>
            <h2 id="business-heading" className="text-white mt-2">
              Service solutions for every business.
            </h2>
            <p className="business-sub mt-2">
              Manage service requests, after-sales operations and technician assignments through
              dedicated dashboards.
            </p>
          </div>

          <div className="hm-business-grid">
            {BUSINESS_SOLUTIONS.map((sol) => {
              const Icon = SOLUTION_ICONS[sol.id] || Building2
              return (
                <article key={sol.id} className="hm-business-card">
                  <div className="hm-business-icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.85} />
                  </div>
                  <h3 className="hm-business-title">{sol.title}</h3>
                  <ul className="hm-business-points">
                    {sol.points.map((pt) => (
                      <li key={pt}>
                        <CheckCircle2 size={15} aria-hidden="true" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                  <Link to={sol.to} className="hm-business-link">
                    <span>{sol.cta}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 10. Clean Light Full-Width Contact Section */}
      <section className="hm-contact-band-light" aria-labelledby="home-contact-heading">
        <div className="frame">
          <div className="hm-contact-head">
            <div className="hm-contact-head-copy">
              <span className="hm-contact-eyebrow-light">GET IN TOUCH</span>
              <h2 id="home-contact-heading" className="hm-contact-title-light">
                How can we help?
              </h2>
              <p className="hm-contact-desc-light">
                Get assistance with bookings, service requests or business enquiries.
              </p>
            </div>
            <Link to="/contact" className="hm-contact-btn-teal">
              Contact our team
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="hm-contact-methods">
            <a href={'tel:' + COMPANY_FACTS.phoneHref} className="hm-contact-method">
              <span className="hm-contact-method-icon" aria-hidden="true">
                <Phone size={19} strokeWidth={1.85} />
              </span>
              <span className="hm-contact-method-body">
                <span className="hm-contact-method-label">Phone</span>
                <strong className="hm-contact-method-value tabular-nums">
                  {COMPANY_FACTS.phoneDisplay}
                </strong>
                <span className="hm-contact-method-link">
                  Call now
                  <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </span>
            </a>

            <a href={'mailto:' + COMPANY_FACTS.email} className="hm-contact-method">
              <span className="hm-contact-method-icon" aria-hidden="true">
                <Mail size={19} strokeWidth={1.85} />
              </span>
              <span className="hm-contact-method-body">
                <span className="hm-contact-method-label">Email</span>
                <strong className="hm-contact-method-value">{COMPANY_FACTS.email}</strong>
                <span className="hm-contact-method-link">
                  Send email
                  <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </span>
            </a>

            <a
              href={
                'https://www.google.com/maps/search/?api=1&query=' +
                encodeURIComponent(COMPANY_FACTS.address)
              }
              target="_blank"
              rel="noopener noreferrer"
              className="hm-contact-method"
            >
              <span className="hm-contact-method-icon" aria-hidden="true">
                <MapPin size={19} strokeWidth={1.85} />
              </span>
              <span className="hm-contact-method-body">
                <span className="hm-contact-method-label">Office</span>
                <strong className="hm-contact-method-value">{COMPANY_FACTS.address}</strong>
                <span className="hm-contact-method-link">
                  Get directions
                  <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </span>
            </a>
          </div>
        </div>
      </section>
      {/* Shared Category Task Selection Modal */}
      <ServiceCategoryModal
        service={selectedCategory}
        pincode={currentPin}
        pinCoverage={state.pincodeCoverage}
        providers={state.serviceProviders}
        jobs={state.jobs}
        onSelectTask={handleSelectTaskFromModal}
        onClose={() => setSelectedCategory(null)}
      />
    </div>
  )
}
