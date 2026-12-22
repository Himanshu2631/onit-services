import { useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { ROLE_DEFINITIONS, ROLE_IDS } from '../../data/roles'
import { serviceCatalog } from '../../data/catalog'
import {
  buildCustomerDestination,
  DEMO_CREDENTIALS,
  parseBookingContext,
} from '../../utils/auth'
import { usePlatform } from '../../context/AppContext'
import RolePicker from '../../components/auth/role-picker/RolePicker'

export default function LoginHub() {
  const { state, actions } = usePlatform()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const customerBookingContext = useMemo(
    () =>
      parseBookingContext(
        searchParams.toString(),
        serviceCatalog,
        state.pincodeCoverage,
        state.serviceProviders,
      ),
    [searchParams, state.pincodeCoverage, state.serviceProviders],
  )

  function buildLoginPath(roleId) {
    const base = ROLE_DEFINITIONS[roleId]?.loginPath || `/login/${roleId}`
    if (roleId !== ROLE_IDS.CUSTOMER || !customerBookingContext.hasContext) {
      return base
    }
    const qs = new URLSearchParams()
    if (customerBookingContext.service) qs.set('service', customerBookingContext.service)
    if (customerBookingContext.pin) qs.set('pin', customerBookingContext.pin)
    if (customerBookingContext.provider) qs.set('provider', customerBookingContext.provider)
    const str = qs.toString()
    return str ? `${base}?${str}` : base
  }

  function handleExploreDashboard(roleId) {
    const def = ROLE_DEFINITIONS[roleId]
    const creds = DEMO_CREDENTIALS[roleId]
    if (!def || !creds) return

    actions.demoLogin(
      roleId,
      {
        role: roleId,
        userId: creds.accountId,
        name: creds.displayName,
      },
      { remember: true },
    )

    if (roleId === ROLE_IDS.CUSTOMER) {
      navigate(buildCustomerDestination(customerBookingContext))
    } else {
      navigate(def.basePath)
    }
  }

  return (
    <section className="login-hub">
      <div className="login-hub-top">
        <Link to="/" className="action text-sm inline-flex items-center gap-1.5">
          <ArrowLeft size={15} aria-hidden="true" />
          Back to home
        </Link>
      </div>

      <RolePicker
        loginPath={buildLoginPath}
        onExploreDashboard={handleExploreDashboard}
      />
    </section>
  )
}
