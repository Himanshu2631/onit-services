import { ROLE_IDS } from '../../../data/roles.js'

export const ROLES = [
  {
    id: ROLE_IDS.CUSTOMER,
    role: 'Customer',
    desc: 'Book a home service or track a visit.',
    previewTitle: 'Customer Workspace',
    previewSubtitle: 'Upcoming booking · Sample',
  },
  {
    id: ROLE_IDS.CLIENT,
    role: 'Corporate Client',
    desc: 'Manage repairs across offices and business locations.',
    previewTitle: 'Corporate Operations',
    previewSubtitle: 'Multi-site overview · Sample',
  },
  {
    id: ROLE_IDS.OEM,
    role: 'OEM & Manufacturer',
    desc: 'Manage product installations, warranties and repairs.',
    previewTitle: 'After-Sales Console',
    previewSubtitle: 'Warranty & tickets · Sample',
  },
  {
    id: ROLE_IDS.PROVIDER,
    role: 'Service Provider',
    desc: 'Accept jobs, manage appointments and track earnings.',
    previewTitle: 'Partner Dispatch',
    previewSubtitle: 'Next assignment · Sample',
  },
]
