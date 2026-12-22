import { ArrowUpRight, Briefcase, Package, Users, Wallet } from 'lucide-react'
import { SUPPORT_CATEGORIES } from '../../../utils/providerSupport'

const ICONS = {
  briefcase: Briefcase,
  wallet: Wallet,
  package: Package,
  users: Users,
}

export default function QuickAssistanceGrid({ onSelectCategory }) {
  return (
    <section className="psp-assist-sec" aria-labelledby="psp-assist-heading">
      <div className="psp-sec-head">
        <h2 id="psp-assist-heading">What do you need help with?</h2>
        <p>Choose a topic to start a support request with the category preselected.</p>
      </div>

      <div className="psp-cat-grid">
        {SUPPORT_CATEGORIES.map((cat) => {
          const Icon = ICONS[cat.iconKey] || Briefcase
          return (
            <button
              key={cat.value}
              type="button"
              className="psp-cat-card"
              onClick={() => onSelectCategory(cat.value)}
            >
              <div className="psp-cat-top">
                <span className="psp-cat-icon" aria-hidden="true">
                  <Icon size={18} strokeWidth={2} />
                </span>
                <ArrowUpRight size={16} className="psp-cat-arrow" aria-hidden="true" />
              </div>
              <strong>{cat.label}</strong>
              <p>{cat.shortDesc}</p>
            </button>
          )
        })}
      </div>
    </section>
  )
}
