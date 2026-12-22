import { ShieldCheck } from 'lucide-react'
import { REVIEW_FAQS } from '../../utils/publicReviews'
import FaqAccordionSection from '../common/FaqAccordionSection'

export default function ReviewsFAQ() {
  return (
    <FaqAccordionSection
      icon={ShieldCheck}
      eyebrow="YOUR FEEDBACK MATTERS"
      headingLead="Honest reviews."
      headingAccent="Better services."
      description="Discover how customer feedback works and helps others make informed decisions."
      items={REVIEW_FAQS}
      variant="compact"
      defaultOpenFirstDesktop={false}
      sectionClassName="rvp-faq"
      wrapClassName="rvp-wrap"
    />
  )
}
