import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Lightbulb, Search, X } from 'lucide-react'
import { usePlatform } from '../../../context/AppContext'
import {
  buildAddedSkillsPayload,
  buildRemovedSkillPayload,
  computeSkillsSummary,
  enrichProviderSkills,
  filterAndSplitSkills,
} from '../../../utils/providerSkills'
import SkillsSummaryPanel from './SkillsSummaryPanel'
import SelectedSkillCard from './SelectedSkillCard'
import AvailableSkillCard from './AvailableSkillCard'
import { AddSkillModal, RemoveSkillDialog, SkillDetailsDrawer } from './SkillDialogs'
import './providerSkills.css'

export default function ProviderSkillsPage({ provider }) {
  const { actions } = usePlatform()
  const toastTimerRef = useRef(null)

  const [search, setSearch] = useState('')
  const [addTarget, setAddTarget] = useState(null)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [detailTargetId, setDetailTargetId] = useState('')
  const [toast, setToast] = useState('')

  useEffect(() => {
    setSearch('')
    setAddTarget(null)
    setRemoveTarget(null)
    setDetailTargetId('')
  }, [provider?.id])

  useEffect(
    () => () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    },
    [],
  )

  const enrichedAll = useMemo(() => enrichProviderSkills({ provider }), [provider])
  const summary = useMemo(() => computeSkillsSummary(enrichedAll), [enrichedAll])
  const { selected, available, matchCount } = useMemo(
    () => filterAndSplitSkills(enrichedAll, search),
    [enrichedAll, search],
  )

  const detailSkill = detailTargetId
    ? enrichedAll.find((s) => s.id === detailTargetId) || null
    : null
  const otherSelectedForRemoval = removeTarget
    ? enrichedAll.filter((s) => s.isSelected && s.id !== removeTarget.id)
    : []

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3500)
  }

  function handleConfirmAdd(skill) {
    const payload = buildAddedSkillsPayload(provider, skill.id)
    if (!payload) return
    actions.updateProviderSkills(provider.id, payload.skills, payload.primarySkill)
    setAddTarget(null)
    showToast(`${skill.name} added to your skills.`)
  }

  function handleMakePrimary(skill) {
    if (!skill.isSelected || skill.isPrimary) return
    actions.updateProviderSkills(provider.id, provider.skills, skill.id)
    showToast(`${skill.name} is now your primary skill.`)
  }

  function handleConfirmRemove(skill, replacementPrimaryId) {
    const payload = buildRemovedSkillPayload(provider, skill.id, replacementPrimaryId)
    if (!payload) {
      setRemoveTarget(null)
      return
    }
    actions.updateProviderSkills(provider.id, payload.skills, payload.primarySkill)
    setRemoveTarget(null)
    showToast(`${skill.name} removed from your skills.`)
  }

  const isSearching = Boolean(search.trim())

  return (
    <div className="prov-skills-page">
      {/* 1. Page Header with compact search */}
      <header className="psk-header">
        <div>
          <h1>My Skills</h1>
          <p>Choose the services you can confidently perform and manage your main area of expertise.</p>
        </div>

        <div className="psk-search-wrap">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            className="psk-search-input"
            placeholder="Search skills or services"
            aria-label="Search skills or services"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="psk-search-clear"
              aria-label="Clear search"
              onClick={() => setSearch('')}
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {toast && (
        <div className="psk-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Compact Soft Mint Summary Panel */}
      <SkillsSummaryPanel summary={summary} />

      {isSearching && matchCount === 0 ? (
        <section className="psk-empty" role="status">
          <h2>No matching services found.</h2>
          <p>Try searching for AC, water purifier, electrical, chimney, or plumbing.</p>
          <button type="button" className="psk-btn-outline" onClick={() => setSearch('')}>
            Clear search
          </button>
        </section>
      ) : (
        <>
          {/* 3. My Skills Section */}
          <section className="psk-section" aria-labelledby="psk-my-heading">
            <div className="psk-sec-head">
              <div className="psk-sec-title-row">
                <h2 id="psk-my-heading">My skills</h2>
                <span className="psk-count-pill tabular-nums">{selected.length}</span>
              </div>
              <p>Services currently added to your professional profile.</p>
            </div>

            {selected.length === 0 ? (
              <div className="psk-empty is-compact">
                <h3>{isSearching ? 'No matching selected skills' : 'Add your first skill'}</h3>
                {!isSearching && (
                  <>
                    <p>Choose the services you can provide to customers.</p>
                    <button
                      type="button"
                      className="psk-btn-primary"
                      onClick={() =>
                        document
                          .getElementById('psk-avail-sec')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                    >
                      Browse available skills
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="psk-sel-grid">
                {selected.map((skill) => (
                  <SelectedSkillCard
                    key={skill.id}
                    skill={skill}
                    onMakePrimary={handleMakePrimary}
                    onViewDetails={(s) => setDetailTargetId(s.id)}
                    onPromptRemove={setRemoveTarget}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 4. Add More Skills Section */}
          <section id="psk-avail-sec" className="psk-section" aria-labelledby="psk-avail-heading">
            <div className="psk-sec-head">
              <div className="psk-sec-title-row">
                <h2 id="psk-avail-heading">Add more skills</h2>
                <span className="psk-count-pill is-neutral tabular-nums">{available.length}</span>
              </div>
              <p>Select additional services you are trained to perform.</p>
            </div>

            {summary.allAdded && !isSearching ? (
              <div className="psk-empty is-compact" role="status">
                <h3>All available skills have been added.</h3>
              </div>
            ) : available.length === 0 ? null : (
              <div className="psk-avail-grid">
                {available.map((skill) => (
                  <AvailableSkillCard
                    key={skill.id}
                    skill={skill}
                    onAddPrompt={setAddTarget}
                    onViewDetails={(s) => setDetailTargetId(s.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* 5. Helpful Information Section */}
      <section className="psk-guide" aria-labelledby="psk-guide-heading">
        <div className="psk-guide-head">
          <span className="psk-guide-icon" aria-hidden="true">
            <Lightbulb size={18} />
          </span>
          <h2 id="psk-guide-heading">How your skills work</h2>
        </div>

        <ul className="psk-guide-list">
          <li>Add services you are trained to perform.</li>
          <li>Choose your main specialisation as your primary skill.</li>
          <li>Changing your skills will not affect existing jobs.</li>
        </ul>

        <Link to="/provider/areas" className="psk-guide-link">
          <span>Manage service areas</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </section>

      {/* Modals & Details Drawer */}
      <AddSkillModal
        skill={addTarget}
        onCancel={() => setAddTarget(null)}
        onConfirm={handleConfirmAdd}
      />

      <RemoveSkillDialog
        skill={removeTarget}
        otherSelected={otherSelectedForRemoval}
        onKeep={() => setRemoveTarget(null)}
        onConfirmRemove={handleConfirmRemove}
      />

      <SkillDetailsDrawer
        skill={detailSkill}
        onClose={() => setDetailTargetId('')}
        onAddPrompt={setAddTarget}
        onMakePrimary={handleMakePrimary}
      />
    </div>
  )
}
