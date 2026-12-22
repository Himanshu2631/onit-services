import { Headset } from 'lucide-react'
import { CONTACT_FAQS } from '../../utils/contactPage'
import FaqAccordionSection from '../common/FaqAccordionSection'

export default function ContactFAQ({ roleId }) {
  const items = CONTACT_FAQS[roleId] || []
  if (!items.length) return null

  return (
    <FaqAccordionSection
      id="faq"
      icon={Headset}
      eyebrow="CUSTOMER SUPPORT"
      headingLead="Have questions?"
      headingAccent="We've got answers."
      description="Find answers about bookings, rescheduling and service support."
      items={items}
      variant="compact"
      defaultOpenFirstDesktop={false}
      resetKey={roleId}
      sectionClassName="ct-faq-section"
      wrapClassName="ct-wrap"
    />
  )
}
