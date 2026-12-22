import { useEffect, useId, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { CONTACT_FAQS, getRoleConfig } from '../../utils/contactPage'

export default function ContactFAQ({ roleId }) {
  const baseId = useId()
  const [openIdx, setOpenIdx] = useState(-1)
  const items = CONTACT_FAQS[roleId] || []
  const roleLabel = getRoleConfig(roleId).shortLabel

  useEffect(() => {
    setOpenIdx(-1)
  }, [roleId])

  if (!items.length) return null

  return (
    <section id="faq" className="ct-faq" aria-labelledby={`${baseId}-heading`}>
      <h2 id={`${baseId}-heading`}>Frequently asked questions</h2>
      <p className="ct-faq-sub">{roleLabel}</p>

      <div>
        {items.map((item, idx) => {
          const isOpen = openIdx === idx
          const panelId = `${baseId}-panel-${idx}`
          return (
            <div key={item.q} className={'ct-faq-item' + (isOpen ? ' is-open' : '')}>
              <button
                type="button"
                className="ct-faq-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIdx((prev) => (prev === idx ? -1 : idx))}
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
                className="ct-faq-panel"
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
    </section>
  )
}
