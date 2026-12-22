import { useRef } from 'react'
import { Building2, Factory, Headset, Wrench } from 'lucide-react'
import { CONTACT_ROLES } from '../../utils/contactPage'

const TAB_ICONS = {
  Headset,
  Building2,
  Factory,
  Wrench,
}

export default function ContactRoleTabs({ activeRole, onChange }) {
  const tabRefs = useRef([])

  function handleKeyDown(e, index) {
    const count = CONTACT_ROLES.length
    const nextMap = {
      ArrowRight: (index + 1) % count,
      ArrowLeft: (index - 1 + count) % count,
      Home: 0,
      End: count - 1,
    }
    if (!(e.key in nextMap)) return
    e.preventDefault()
    const nextIdx = nextMap[e.key]
    onChange(CONTACT_ROLES[nextIdx].id)
    tabRefs.current[nextIdx]?.focus()
  }

  return (
    <div className="ct-tabs" role="tablist" aria-label="Enquiry type">
      {CONTACT_ROLES.map((role, idx) => {
        const Icon = TAB_ICONS[role.icon] || Headset
        const selected = role.id === activeRole
        return (
          <button
            key={role.id}
            ref={(el) => {
              tabRefs.current[idx] = el
            }}
            type="button"
            role="tab"
            id={`ct-tab-${role.id}`}
            aria-selected={selected}
            aria-controls="ct-enquiry-panel"
            tabIndex={selected ? 0 : -1}
            className="ct-tab"
            onClick={() => onChange(role.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
          >
            <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
            <span>{role.tabLabel}</span>
          </button>
        )
      })}
    </div>
  )
}
