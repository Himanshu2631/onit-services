import { Link } from 'react-router-dom'
import { Download, Mail, Phone, MapPin } from 'lucide-react'
import { serviceCatalog } from '../data/catalog'
import { COMPANY_FACTS } from '../data/company'
import { useApp } from '../context/AppContext'
import { usePwa } from '../context/PwaContext'
import OniTLogo from './common/OniTLogo'

export default function Footer() {
  const { open } = useApp()
  const { canShowInstallEntry, installLabel, promptInstall } = usePwa()

  return (
    <footer className="site-footer">
      <div className="frame">
        <div className="footer-grid-v2">
          <div className="footer-brand">
            <Link to="/" className="footer-logo-link" aria-label="OniT home">
              <OniTLogo variant="dark" size="footer" alt="" loading="lazy" />
            </Link>
            <p className="footer-brand-desc">
              Home repairs, installations and after-sales service coordination managed by{' '}
              {COMPANY_FACTS.operator} from {COMPANY_FACTS.location}.
            </p>
            <p className="footer-disclosure-dark">
              Interactive frontend prototype. Bookings, demo logins, prices and technician data are
              fictional and stored locally in this browser.
            </p>
          </div>

          <div>
            <h3>Services</h3>
            <ul className="footer-list">
              {serviceCatalog.slice(0, 6).map((svc) => (
                <li key={svc.id}>
                  <Link to={'/services?category=' + encodeURIComponent(svc.id)}>{svc.name}</Link>
                </li>
              ))}
              <li>
                <Link to="/services">View all {serviceCatalog.length} services</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Company</h3>
            <ul className="footer-list">
              <li>
                <Link to="/about">About us</Link>
              </li>
              <li>
                <Link to="/reviews">Reviews</Link>
              </li>
              <li>
                <Link to="/vlogs">Vlogs</Link>
              </li>
              <li>
                <Link to="/contact">Contact</Link>
              </li>
              <li>
                <a href={COMPANY_FACTS.websiteUrl} target="_blank" rel="noopener">
                  OniT official site
                </a>
              </li>
              <li>
                <a href={COMPANY_FACTS.partnerAppUrl} target="_blank" rel="noopener">
                  Partner app
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3>Business portals</h3>
            <ul className="footer-list">
              <li>
                <Link to="/login/customer">Customer portal</Link>
              </li>
              <li>
                <Link to="/login/client">Corporate clients</Link>
              </li>
              <li>
                <Link to="/login/oem">OEMs &amp; manufacturers</Link>
              </li>
              <li>
                <Link to="/login/provider">Service professionals</Link>
              </li>
              <li>
                <Link to="/bookings">Previous bookings</Link>
              </li>
              <li>
                <Link to="/desk">Support desk</Link>
              </li>
              <li>
                <Link to="/admin/login">Admin preview</Link>
              </li>
            </ul>
          </div>

          <div>
            <h3>Contact</h3>
            <ul className="footer-list footer-contact">
              <li>
                <MapPin size={16} aria-hidden="true" />
                <span>{COMPANY_FACTS.address}</span>
              </li>
              <li>
                <Mail size={16} aria-hidden="true" />
                <a href={'mailto:' + COMPANY_FACTS.email}>{COMPANY_FACTS.email}</a>
              </li>
              <li>
                <Phone size={16} aria-hidden="true" />
                <a href={'tel:' + COMPANY_FACTS.phoneHref}>{COMPANY_FACTS.phoneDisplay}</a>
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>Independent OniT concept by Himanshu Sengar · Sample prototype data</span>
          <div className="flex flex-wrap items-center gap-5">
            {canShowInstallEntry && (
              <button
                type="button"
                className="footer-bottom-action inline-flex items-center gap-1.5"
                onClick={promptInstall}
              >
                <Download size={14} aria-hidden="true" />
                <span>{installLabel}</span>
              </button>
            )}
            <button type="button" className="footer-bottom-action" onClick={() => open('help')}>
              How it works
            </button>
            <button type="button" className="footer-reset-btn" onClick={() => open('reset')}>
              Reset demo
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
