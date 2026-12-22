import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronDown } from 'lucide-react'
import { SUPPORT_FAQS } from '../../../utils/providerSupport'

export default function SupportFaqAccordion() {
  const [openKey, setOpenKey] = useState(SUPPORT_FAQS[0].key)

  return (
    <section className="psp-card psp-faq-sec" aria-labelledby="psp-faq-heading">
      <div className="psp-sec-head is-tight">
        <h2 id="psp-faq-heading">Frequently asked questions</h2>
        <p>Quick answers based on Partner Dashboard features.</p>
      </div>

      <ul className="psp-faq-list">
        {SUPPORT_FAQS.map((item) => {
          const isOpen = openKey === item.key
          return (
            <li key={item.key} className={'psp-faq-item' + (isOpen ? ' is-open' : '')}>
              <button
                type="button"
                className="psp-faq-q"
                aria-expanded={isOpen}
                onClick={() => setOpenKey(isOpen ? '' : item.key)}
              >
                <span>{item.q}</span>
                <ChevronDown size={16} className="psp-faq-chev" aria-hidden="true" />
              </button>

              {isOpen && (
                <div className="psp-faq-a">
                  <p>{item.a}</p>
                  {item.to && (
                    <Link to={item.to} className="psp-faq-link">
                      <span>{item.linkLabel}</span>
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
