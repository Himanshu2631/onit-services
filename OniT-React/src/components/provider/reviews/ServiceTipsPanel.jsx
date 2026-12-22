import { CheckCircle2, Clock, MessageCircle } from 'lucide-react'

const TIPS = [
  {
    key: 'time',
    Icon: Clock,
    title: 'Arrive on time',
    desc: 'Keep customers informed about any delays.',
  },
  {
    key: 'explain',
    Icon: MessageCircle,
    title: 'Explain the solution',
    desc: 'Help customers understand the issue and recommended work.',
  },
  {
    key: 'confirm',
    Icon: CheckCircle2,
    title: 'Confirm service completion',
    desc: 'Check that the customer is satisfied before leaving.',
  },
]

export default function ServiceTipsPanel() {
  return (
    <section className="prv-tips" aria-labelledby="prv-tips-heading">
      <h2 id="prv-tips-heading">Tips for a better service experience</h2>
      <div className="prv-tips-grid">
        {TIPS.map(({ key, Icon, title, desc }) => (
          <div key={key} className="prv-tip-item">
            <span className="prv-tip-icon" aria-hidden="true">
              <Icon size={18} strokeWidth={2} />
            </span>
            <div>
              <strong>{title}</strong>
              <p>{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
