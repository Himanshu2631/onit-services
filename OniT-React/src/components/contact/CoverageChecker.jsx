import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, MapPin } from 'lucide-react'
import { checkPincodeCoverage } from '../../utils/contactPage'
import { useApp } from '../../context/AppContext'

export default function CoverageChecker() {
  const { state, setArea } = useApp()
  const navigate = useNavigate()
  const inputRef = useRef(null)

  const [pin, setPin] = useState('')
  const [result, setResult] = useState(null)

  const samplePins = state.pincodeCoverage.map((p) => p.pincode)

  function runCheck(targetPin) {
    const check = checkPincodeCoverage(targetPin, {
      pinCoverage: state.pincodeCoverage,
      providers: state.serviceProviders,
      jobs: state.jobs,
    })
    setResult(check)
  }

  function handleSubmit(e) {
    e.preventDefault()
    runCheck(pin)
  }

  function handleSampleClick(samplePin) {
    setPin(samplePin)
    runCheck(samplePin)
  }

  function handleExploreServices() {
    if (result?.status === 'active' && Number.isInteger(result.entry?.areaIndex)) {
      setArea(result.entry.areaIndex)
    }
    navigate('/services')
    window.scrollTo(0, 0)
  }

  function handleTryAnother() {
    setPin('')
    setResult(null)
    inputRef.current?.focus()
  }

  return (
    <section id="coverage" className="ct-coverage" aria-labelledby="ct-coverage-heading">
      <div className="ct-wrap">
        <div className="ct-coverage-card ct-cover-grid">
        <div>
          <div className="ct-eyebrow">SERVICE COVERAGE</div>
          <h2 id="ct-coverage-heading">Do we serve your area?</h2>
          <p>Enter your PIN code to check service availability.</p>
        </div>

        <div>
          <form className="ct-pinbox" onSubmit={handleSubmit} noValidate>
            <MapPin size={18} aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              maxLength={6}
              aria-label="Six-digit PIN code"
              placeholder="Enter PIN code"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                if (result) setResult(null)
              }}
            />
            <button type="submit" className="ct-primary">
              <span>Check PIN</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </form>

          {samplePins.length > 0 && (
            <div className="ct-examples">
              <span>Try a sample PIN</span>
              {samplePins.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  className="ct-example-pin tabular-nums"
                  onClick={() => handleSampleClick(sample)}
                >
                  {sample}
                </button>
              ))}
            </div>
          )}

          {result && (
            <div
              className={`ct-pin-result is-${result.status}`}
              role="status"
              aria-live="polite"
            >
              <div className="ct-pin-status">
                <span
                  className={
                    'ct-pin-dot' +
                    (result.status === 'pending'
                      ? ' is-pending'
                      : result.status === 'unsupported' || result.status === 'invalid'
                        ? ' is-unsupported'
                        : '')
                  }
                  aria-hidden="true"
                />
                <span>{result.message}</span>
              </div>

              {result.status === 'active' && (
                <>
                  <p>
                    <strong className="tabular-nums">{result.eligibleCount}</strong>{' '}
                    {result.eligibleCount === 1 ? 'professional' : 'professionals'} currently
                    eligible in this sample area. Local service slots depend on availability.
                  </p>
                  <div className="ct-pin-actions">
                    <button type="button" className="ct-textlink" onClick={handleExploreServices}>
                      <span>Explore services</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}

              {result.status === 'pending' && (
                <p>
                  Coverage is planned for {result.entry.areaName}, {result.entry.city}. Booking is
                  unavailable here in this demo.
                </p>
              )}

              {(result.status === 'unsupported' || result.status === 'invalid') && (
                <div className="ct-pin-actions">
                  <button type="button" className="ct-textlink" onClick={handleTryAnother}>
                    Try another PIN
                  </button>
                  <a href="#direct" className="ct-textlink">
                    Contact OniT
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
        </div>
      </div>
    </section>
  )
}
