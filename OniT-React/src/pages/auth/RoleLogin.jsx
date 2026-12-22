import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Factory,
  House,
  Loader2,
  MapPin,
  ShieldAlert,
  Wrench,
} from 'lucide-react'
import { ROLE_DEFINITIONS, ROLE_IDS } from '../../data/roles'
import { serviceCatalog } from '../../data/catalog'
import OniTLogo from '../../components/common/OniTLogo'
import {
  buildDemoSessionForRole,
  cleanMobile,
  DEMO_CREDENTIALS,
  parseBookingContext,
  resolveLoginDestination,
  validateBusinessEmail,
  validateDemoPassword,
  validateIndianMobile,
} from '../../utils/auth'
import { usePlatform } from '../../context/AppContext'
import OtpVerification from '../../components/auth/OtpVerification'

const ROLE_CONFIG = {
  [ROLE_IDS.CUSTOMER]: {
    heading: 'Welcome back',
    sub: 'Book services and manage your appointments.',
    storyTitle: 'Trusted home help, tracked start to finish.',
    storyPoints: [
      'Book repairs across 9 home service categories',
      'Track technician assignment and repeat follow-ups',
      'Review completed visits and invoices in one place',
    ],
    art: '/room.webp',
    Icon: House,
    exploreLabel: 'Explore Customer Dashboard',
    registerLabel: 'New here? Register a sample account',
    authMode: 'otp',
  },
  [ROLE_IDS.CLIENT]: {
    heading: 'Client Portal',
    sub: 'Manage service operations across your business locations.',
    storyTitle: 'Coordinate maintenance across every site.',
    storyPoints: [
      'Log multi-location service and facility tickets',
      'Track active warranties, invoices and open issues',
      'Monitor technician assignment in shared real time',
    ],
    art: '/team.webp',
    Icon: Building2,
    exploreLabel: 'Explore Client Dashboard',
    registerLabel: 'Register organization (demo)',
    authMode: 'email',
  },
  [ROLE_IDS.OEM]: {
    heading: 'Manufacturer Portal',
    sub: 'Manage product service requests, warranties and after-sales performance.',
    storyTitle: 'After-sales service and warranty ops, unified.',
    storyPoints: [
      'Create product-linked warranty service tickets',
      'Review registered models and spare-part catalogues',
      'Track resolution progress and issued invoices',
    ],
    art: '/team.webp',
    Icon: Factory,
    exploreLabel: 'Explore OEM Dashboard',
    registerLabel: 'Manufacturer registration (demo)',
    authMode: 'email',
  },
  [ROLE_IDS.PROVIDER]: {
    heading: 'Partner Portal',
    sub: 'Manage your jobs, availability and earnings.',
    storyTitle: 'Built for independent technicians & centres.',
    storyPoints: [
      'Review assigned jobs matched by skill and PIN',
      'Accept, decline, start and complete visits cleanly',
      'Track recorded payouts without duplicate entries',
    ],
    art: '/room.webp',
    Icon: Wrench,
    exploreLabel: 'Explore Provider Dashboard',
    registerLabel: 'Register as a service professional',
    authMode: 'otp',
  },
}

export default function RoleLogin({ role }) {
  const { state, actions } = usePlatform()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const def = ROLE_DEFINITIONS[role]
  const cfg = ROLE_CONFIG[role]
  const RoleIcon = cfg.Icon

  // Validated booking context (only for customer handoff)
  const bookingContext = useMemo(
    () =>
      role === ROLE_IDS.CUSTOMER
        ? parseBookingContext(
            searchParams.toString(),
            serviceCatalog,
            state.pincodeCoverage,
            state.serviceProviders,
          )
        : null,
    [role, searchParams, state.pincodeCoverage, state.serviceProviders],
  )

  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [busy, setBusy] = useState(false)

  // OTP state (Customer & Provider)
  const [mobile, setMobile] = useState(DEMO_CREDENTIALS[role]?.mobile || '')
  const [mobileError, setMobileError] = useState('')
  const [otpSent, setOtpSent] = useState(false)

  // Email/Password state (Client & OEM) — never persisted to localStorage!
  const [email, setEmail] = useState(DEMO_CREDENTIALS[role]?.email || '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberDemo, setRememberDemo] = useState(true)
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  // Simulated lightweight registration state
  const [regName, setRegName] = useState('')
  const [regError, setRegError] = useState('')

  // Reset transient form state when switching directly between role login routes
  useEffect(() => {
    setMode('login')
    setBusy(false)
    setMobile(DEMO_CREDENTIALS[role]?.mobile || '')
    setMobileError('')
    setOtpSent(false)
    setEmail(DEMO_CREDENTIALS[role]?.email || '')
    setPassword('')
    setShowPassword(false)
    setEmailError('')
    setPasswordError('')
    setRegName('')
    setRegError('')
  }, [role])

  function completeSession(userOverride, options = {}) {
    const session = userOverride || buildDemoSessionForRole(role, state)
    if (!session) return
    actions.demoLogin(role, session, options)
    const destination = resolveLoginDestination(role, {
      searchString: searchParams.toString(),
      bookingContext,
      stateFrom: location.state?.from || '',
    })
    navigate(destination, { replace: true })
  }

  function handleSendOtp(e) {
    e.preventDefault()
    const msg = validateIndianMobile(mobile)
    if (msg) {
      setMobileError(msg)
      return
    }
    setMobileError('')
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      setOtpSent(true)
    }, 280)
  }

  function handleEmailSubmit(e) {
    e.preventDefault()
    const eErr = validateBusinessEmail(email)
    const pErr = validateDemoPassword(password)
    setEmailError(eErr)
    setPasswordError(pErr)
    if (eErr || pErr) return
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      // Never persist password — only the demo role session metadata is stored.
      completeSession(undefined, { remember: rememberDemo })
    }, 260)
  }

  function handleRegisterSubmit(e) {
    e.preventDefault()
    const label = regName.trim()
    if (label.length < 2) {
      setRegError('Enter a sample name (at least 2 characters).')
      return
    }
    if (cfg.authMode === 'otp') {
      const mErr = validateIndianMobile(mobile)
      if (mErr) {
        setRegError(mErr)
        return
      }
    } else {
      const eErr = validateBusinessEmail(email)
      if (eErr) {
        setRegError(eErr)
        return
      }
    }
    setRegError('')
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      completeSession({
        role,
        userId: DEMO_CREDENTIALS[role].accountId,
        name: label,
      })
    }, 260)
  }

  return (
    <section className="role-login-shell">
      {/* Left storytelling column (hidden/compact on mobile) */}
      <div className="role-login-story">
        <Link to="/login" className="action text-sm inline-flex items-center gap-1.5 mb-6">
          <ArrowLeft size={15} aria-hidden="true" />
          Choose another account type
        </Link>

        <div className="flex items-center gap-2.5 mb-3">
          <span className="login-role-icon is-teal" aria-hidden="true">
            <RoleIcon size={20} />
          </span>
          <span className="eyebrow font-bold">{def.label.toUpperCase()}</span>
        </div>

        <h2 className="text-3xl leading-tight">{cfg.storyTitle}</h2>
        <ul className="role-story-points">
          {cfg.storyPoints.map((pt) => (
            <li key={pt}>
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{pt}</span>
            </li>
          ))}
        </ul>

        <div className="role-story-art">
          <img src={cfg.art} alt="" width="720" height="500" loading="lazy" />
        </div>
      </div>

      {/* Right focused login form (~420px max width) */}
      <div className="role-login-form-col">
        <div className="role-login-mobile-back">
          <Link to="/login" className="action text-sm inline-flex items-center gap-1.5">
            <ArrowLeft size={15} aria-hidden="true" />
            Choose another account type
          </Link>
          <span className="dash-role-pill">{def.shortLabel}</span>
        </div>

        <div className="role-login-card">
          <div className="mb-3">
            <OniTLogo variant="light" size="navbar" alt="OniT Everything" />
          </div>

          <h1 className="role-login-heading">{cfg.heading}</h1>
          <p className="text-sm text-muted mt-1">{cfg.sub}</p>

          {/* Preserved booking context pill */}
          {bookingContext?.hasContext && (
            <div className="booking-context-pill" role="status">
              <MapPin size={14} className="text-brand shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Continuing booking:</strong>{' '}
                {[
                  bookingContext.serviceName,
                  bookingContext.pin && `${bookingContext.areaName} (${bookingContext.pin})`,
                  bookingContext.providerName && `Pro: ${bookingContext.providerName}`,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </div>
          )}

          {/* Clear disclosure before interaction */}
          <div className="info info-warning flex items-start gap-2 text-xs mt-4" role="note">
            <ShieldAlert size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              Simulated demo authentication only. Do not enter real passwords or personal details.
            </span>
          </div>

          {/* Prominent one-click Demo button */}
          <button
            type="button"
            className="btn w-full mt-4"
            onClick={() => completeSession()}
          >
            {cfg.exploreLabel}
            <ArrowRight size={16} aria-hidden="true" />
          </button>

          <div className="login-or-divider" aria-hidden="true">
            <span>or try simulated {mode === 'register' ? 'registration' : 'sign in'}</span>
          </div>

          {mode === 'register' ? (
            <form onSubmit={handleRegisterSubmit} noValidate className="stack">
              <label className="grid gap-1.5 text-sm font-bold">
                {role === ROLE_IDS.CLIENT
                  ? 'Sample organisation name'
                  : role === ROLE_IDS.OEM
                    ? 'Sample manufacturer name'
                    : 'Sample display name'}
                <input
                  type="text"
                  className="ds-select"
                  maxLength={60}
                  placeholder="e.g. Sample Demo User"
                  value={regName}
                  onChange={(e) => {
                    setRegName(e.target.value)
                    if (regError) setRegError('')
                  }}
                />
              </label>

              {cfg.authMode === 'otp' ? (
                <label className="grid gap-1.5 text-sm font-bold">
                  Sample mobile number
                  <div className="mobile-input-wrap">
                    <span className="mobile-prefix">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit number"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(cleanMobile(e.target.value))
                        if (regError) setRegError('')
                      }}
                    />
                  </div>
                </label>
              ) : (
                <label className="grid gap-1.5 text-sm font-bold">
                  Sample business email
                  <input
                    type="email"
                    className="ds-select"
                    placeholder="name@demo.example"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (regError) setRegError('')
                    }}
                  />
                </label>
              )}

              {regError && (
                <p className="text-xs font-bold text-error-fg" role="alert">
                  {regError}
                </p>
              )}

              <small className="text-xs">
                No documents or personal information required — opens the demo workspace immediately.
              </small>

              <button type="submit" className="outline-btn w-full" disabled={busy}>
                {busy && <Loader2 size={15} className="ds-spin" aria-hidden="true" />}
                Complete demo registration
              </button>

              <button
                type="button"
                className="action text-sm text-center"
                onClick={() => {
                  setMode('login')
                  setRegError('')
                }}
              >
                Back to sign in
              </button>
            </form>
          ) : cfg.authMode === 'otp' ? (
            otpSent ? (
              <OtpVerification
                mobile={cleanMobile(mobile)}
                onChangeNumber={() => setOtpSent(false)}
                onVerified={() => completeSession()}
                submitLabel="Continue"
              />
            ) : (
              <form onSubmit={handleSendOtp} noValidate className="stack">
                <label className="grid gap-1.5 text-sm font-bold">
                  Mobile number
                  <div className="mobile-input-wrap">
                    <span className="mobile-prefix">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit Indian number"
                      aria-invalid={Boolean(mobileError)}
                      value={mobile}
                      onChange={(e) => {
                        setMobile(cleanMobile(e.target.value))
                        if (mobileError) setMobileError('')
                      }}
                    />
                  </div>
                </label>
                {mobileError && (
                  <p className="text-xs font-bold text-error-fg" role="alert">
                    {mobileError}
                  </p>
                )}
                <button type="submit" className="outline-btn w-full" disabled={busy}>
                  {busy && <Loader2 size={15} className="ds-spin" aria-hidden="true" />}
                  Send OTP
                </button>
                <button
                  type="button"
                  className="action text-sm text-center"
                  onClick={() => {
                    setMode('register')
                    setMobileError('')
                  }}
                >
                  {cfg.registerLabel}
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleEmailSubmit} noValidate className="stack">
              <div className="demo-cred-box">
                <small className="text-xs">
                  Sample credentials:{' '}
                  <strong>{DEMO_CREDENTIALS[role].email}</strong> · password{' '}
                  <strong>{DEMO_CREDENTIALS[role].passwordHint}</strong>
                </small>
                <button
                  type="button"
                  className="action text-xs mt-1"
                  onClick={() => {
                    setEmail(DEMO_CREDENTIALS[role].email)
                    setPassword(DEMO_CREDENTIALS[role].passwordHint)
                    setEmailError('')
                    setPasswordError('')
                  }}
                >
                  Fill sample credentials
                </button>
              </div>

              <label className="grid gap-1.5 text-sm font-bold">
                Business email
                <input
                  type="email"
                  className="ds-select"
                  placeholder="name@company.demo.example"
                  aria-invalid={Boolean(emailError)}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (emailError) setEmailError('')
                  }}
                />
              </label>
              {emailError && (
                <p className="text-xs font-bold text-error-fg" role="alert">
                  {emailError}
                </p>
              )}

              <label className="grid gap-1.5 text-sm font-bold">
                Demo password
                <div className="password-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter sample password"
                    aria-invalid={Boolean(passwordError)}
                    autoComplete="off"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (passwordError) setPasswordError('')
                    }}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                  >
                    {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                  </button>
                </div>
              </label>
              {passwordError && (
                <p className="text-xs font-bold text-error-fg" role="alert">
                  {passwordError}
                </p>
              )}

              {role === ROLE_IDS.CLIENT && (
                <label className="flex items-center gap-2 text-xs text-ink-secondary font-normal">
                  <input
                    type="checkbox"
                    className="size-4 accent-brand"
                    checked={rememberDemo}
                    onChange={(e) => setRememberDemo(e.target.checked)}
                  />
                  Remember demo session on this device
                </label>
              )}

              <button type="submit" className="outline-btn w-full" disabled={busy}>
                {busy && <Loader2 size={15} className="ds-spin" aria-hidden="true" />}
                Login
              </button>

              <button
                type="button"
                className="action text-sm text-center"
                onClick={() => {
                  setMode('register')
                  setEmailError('')
                  setPasswordError('')
                }}
              >
                {cfg.registerLabel}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
