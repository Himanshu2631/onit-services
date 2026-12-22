import { Columns3, List } from 'lucide-react'

export default function RequestViewSwitcher({ viewMode = 'list', onChange }) {
  return (
    <div className="crq-view-switch" role="tablist" aria-label="Request display view">
      <button
        type="button"
        role="tab"
        aria-selected={viewMode === 'list'}
        className={'crq-view-btn' + (viewMode === 'list' ? ' is-active' : '')}
        onClick={() => onChange('list')}
      >
        <List size={15} aria-hidden="true" />
        <span>List</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={viewMode === 'board'}
        className={'crq-view-btn' + (viewMode === 'board' ? ' is-active' : '')}
        onClick={() => onChange('board')}
      >
        <Columns3 size={15} aria-hidden="true" />
        <span>Board</span>
      </button>
    </div>
  )
}
