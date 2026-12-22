import { useId, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { REVIEW_FAQS } from '../../utils/publicReviews'

export default function ReviewsFAQ() {
  const baseId = useId()
  const [openId, setOpenId] = useState('')

  return (
    <section className="rvp-faq" aria-labelledby={`${baseId}-heading`}>
      <div className="rvp-wrap rvp-faq-grid">
        <div>
          <h2 id={`${baseId}-heading`}>How reviews work</h2>
          <p className="rvp-faq-sub">
            A quick overview of eligibility, moderation and published ratings.
          </p>
        </div>

        <div className="rvp-faq-list">
          {REVIEW_FAQS.map((item) => {
            const isOpen = openId === item.id
            const panelId = `${baseId}-panel-${item.id}`
            return (
              <div key={item.id} className={'rvp-faq-item' + (isOpen ? ' is-open' : '')}>
                <button
                  type="button"
                  className="rvp-faq-trigger"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId((prev) => (prev === item.id ? '' : item.id))}
                >
                  <span>{item.q}</span>
                  {isOpen ? (
                    <Minus size={18} aria-hidden="true" />
                  ) : (
                    <Plus size={18} aria-hidden="true" />
                  )}
                </button>
                <div
                  id={panelId}
                  className="rvp-faq-panel"
                  aria-hidden={!isOpen}
                  inert={!isOpen ? '' : undefined}
                >
                  <div>
                    <p>{item.a}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
