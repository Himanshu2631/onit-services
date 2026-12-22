import DashboardProfileBanner from '../../common/DashboardProfileBanner'
import {
  buildActiveSiteCountLabel,
  getBannerLocationLabel,
  getCompanyInitials,
} from '../../../utils/clientProfile'

export default function CompanyIdentityBanner({
  companyName,
  defaultSite,
  client,
  activeSiteCount,
  editing,
  onEdit,
}) {
  const initials = getCompanyInitials(companyName)
  const siteCountLabel = buildActiveSiteCountLabel(activeSiteCount)
  const locationLabel = getBannerLocationLabel(client, defaultSite)

  return (
    <DashboardProfileBanner
      ariaLabel="Company identity"
      name={companyName || 'Corporate Account'}
      initials={initials}
      roleLabel="Corporate Client"
      metaItems={siteCountLabel ? [siteCountLabel] : []}
      locationLabel={locationLabel}
      showEdit={!editing && Boolean(onEdit)}
      onEdit={onEdit ? () => onEdit('company') : undefined}
    />
  )
}
