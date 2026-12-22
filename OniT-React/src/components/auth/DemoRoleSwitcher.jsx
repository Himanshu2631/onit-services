import { useNavigate } from 'react-router-dom'
import { Check, House, Building2, Factory, Wrench } from 'lucide-react'
import { ACTIVE_ROLES, ROLE_DEFINITIONS, ROLE_IDS } from '../../data/roles'
import { usePlatform } from '../../context/AppContext'

const ICONS = {
  [ROLE_IDS.CUSTOMER]: House,
  [ROLE_IDS.CLIENT]: Building2,
  [ROLE_IDS.OEM]: Factory,
  [ROLE_IDS.PROVIDER]: Wrench,
}

export default function DemoRoleSwitcher({ onSwitched, compact = false }) {
  const { session, actions } = usePlatform()
  const navigate = useNavigate()

  function handleSwitch(roleId) {
    actions.demoLogin(roleId)
    if (onSwitched) onSwitched(roleId)
    navigate(ROLE_DEFINITIONS[roleId].basePath)
  }

  return (
    <div className={'role-switcher' + (compact ? ' is-compact' : '')} role="group" aria-label="Switch demo role">
      {!compact && <span className="role-switcher-label">Switch demo role</span>}
      <div className="role-switcher-list">
        {ACTIVE_ROLES.map((roleId) => {
          const def = ROLE_DEFINITIONS[roleId]
          const Icon = ICONS[roleId]
          const isActive = session?.role === roleId
          return (
            <button
              key={roleId}
              type="button"
              className={'role-switcher-btn' + (isActive ? ' is-active' : '')}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => handleSwitch(roleId)}
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Icon size={14} aria-hidden="true" />
                <span className="truncate">{def.shortLabel}</span>
              </span>
              {isActive && <Check size={14} aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
