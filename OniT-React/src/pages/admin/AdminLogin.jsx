import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { usePlatform } from '../../context/AppContext'
import { ROLE_IDS } from '../../data/roles'
import { DEMO_ADMIN_CREDS } from '../../utils/adminConfig'

export default function AdminLogin() {
  const { actions } = usePlatform()
  const navigate = useNavigate()
  const [email, setEmail] = useState(DEMO_ADMIN_CREDS.email)
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')

  function enterAdmin() {
    actions.demoLogin(
      ROLE_IDS.SUPER_ADMIN,
      {
        role: ROLE_IDS.SUPER_ADMIN,
        userId: DEMO_ADMIN_CREDS.accountId,
        name: DEMO_ADMIN_CREDS.displayName,
      },
      { remember: true },
    )
    navigate('/admin')
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!email.trim() || !email.includes('@')) {
      setError('Enter the sample administrator email address.')
      return
    }
    if (!password.trim() || password.trim().length < 6) {
      setError('Enter the sample password hint shown below, or click Explore Admin Dashboard.')
      return
    }
    setError('')
    enterAdmin()
  }

  return (
    <div className="adm-login-page">
      <div className="adm-login-top">
        <Link to="/" className="adm-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to website</span>
        </Link>
        <span className="adm-sim-pill">Simulation Mode</span>
      </div>

      <main className="adm-login-card">
        <div className="adm-login-brand">
          <img src="/logo.svg" alt="" width="32" height="34" />
          <span className="logo">
            Oni<span>T</span>
          </span>
        </div>

        <h1 className="adm-login-title">Administration workspace</h1>
        <p className="adm-login-sub">
          Centralized prototype operations console over shared browser data. Not production
          authentication.
        </p>

        <button type="button" className="btn adm-explore-btn" onClick={enterAdmin}>
          <span>Explore Admin Dashboard</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>

        <div className="adm-login-divider">
          <span>or use sample credentials</span>
        </div>

        <form className="adm-login-form" onSubmit={handleSubmit} noValidate>
          <label className="adm-field">
            <span>Administrator email</span>
            <input
              type="email"
              value={email}
              autoComplete="off"
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError('')
              }}
            />
          </label>

          <label className="adm-field">
            <span>Sample password</span>
            <div className="adm-pwd-wrap">
              <input
                type={showPwd ? 'text' : 'password'}
                value={password}
                placeholder={`Hint: ${DEMO_ADMIN_CREDS.passwordHint}`}
                autoComplete="off"
                onChange={(e) => {
                  setPassword(e.target.value)
                  if (error) setError('')
                }}
              />
              <button
                type="button"
                className="adm-pwd-toggle"
                aria-label={showPwd ? 'Hide password' : 'Show password'}
                onClick={() => setShowPwd((v) => !v)}
              >
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          {error && (
            <p className="text-xs font-bold text-error-fg" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="outline-btn adm-signin-btn">
            Sign in (demo)
          </button>
        </form>

        <div className="adm-creds-note" role="note">
          <ShieldCheck size={15} className="shrink-0 text-brand mt-0.5" aria-hidden="true" />
          <span>
            Sample login: <strong>{DEMO_ADMIN_CREDS.email}</strong> · Hint:{' '}
            <strong>{DEMO_ADMIN_CREDS.passwordHint}</strong>. Never enter real credentials.
          </span>
        </div>
      </main>
    </div>
  )
}
