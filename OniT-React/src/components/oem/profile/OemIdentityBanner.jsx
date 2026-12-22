import DashboardProfileBanner from '../../common/DashboardProfileBanner'
import { deriveOemLocationLabel, getCompanyInitials } from '../../../utils/oemProfile'

export default function OemIdentityBanner({ oem, categoryCount = 0, onEdit }) {
  const companyName = oem?.companyName || 'OEM Account'
  const initials = getCompanyInitials(companyName)
  const locationLabel = deriveOemLocationLabel(oem)
  const catLabel = `${categoryCount} product ${categoryCount === 1 ? 'category' : 'categories'}`

  return (
    <DashboardProfileBanner
      ariaLabel="Manufacturer identity"
      name={companyName}
      initials={initials}
      roleLabel="OEM & Manufacturer"
      metaItems={[catLabel]}
      locationLabel={locationLabel}
      showEdit={Boolean(onEdit)}
      onEdit={onEdit ? () => onEdit('company') : undefined}
    />
  )
}
