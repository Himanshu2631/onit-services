import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2,
  CheckCircle2,
  LayoutGrid,
  List,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react'
import { pins } from '../../../data/catalog'
import { usePlatform } from '../../../context/AppContext'
import {
  computeDirectorySummary,
  computeSiteJobStats,
  filterCustomers,
  filterSites,
  getDynamicCities,
} from '../../../utils/corporateDirectory'
import DirectorySummaryCards from './DirectorySummaryCards'
import SiteGrid from './SiteGrid'
import SiteList from './SiteList'
import SiteDetailsDrawer from './SiteDetailsDrawer'
import SiteFormDrawer from './SiteFormDrawer'
import CustomerTable from './CustomerTable'
import CustomerDetailsDrawer from './CustomerDetailsDrawer'
import CustomerFormDrawer from './CustomerFormDrawer'
import './corporateDirectory.css'

export default function CorporateDirectoryPage({
  clientId,
  sites = [],
  customers = [],
  jobs = [],
  onSelectSiteFilter,
  onNewRequestForSite,
  onNewRequestForCustomer,
}) {
  const { state, actions } = usePlatform()
  const navigate = useNavigate()
  const lastTriggerRef = useRef(null)

  const [activeTab, setActiveTab] = useState('sites')
  const [siteView, setSiteView] = useState('grid')

  // Separate filter state for each tab
  const [siteSearch, setSiteSearch] = useState('')
  const [siteStatus, setSiteStatus] = useState('active')
  const [siteCity, setSiteCity] = useState('all')

  const [custSearch, setCustSearch] = useState('')
  const [custStatus, setCustStatus] = useState('active')
  const [custSiteFilter, setCustSiteFilter] = useState('all')
  const [custCity, setCustCity] = useState('all')

  // Drawers & confirmations
  const [selectedSiteId, setSelectedSiteId] = useState('')
  const [siteForm, setSiteForm] = useState({ open: false, mode: 'add', site: null })
  const [archiveTarget, setArchiveTarget] = useState(null)

  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [custForm, setCustForm] = useState({ open: false, mode: 'add', customer: null })
  const [toast, setToast] = useState('')
  const toastTimerRef = useRef(null)

  const summary = useMemo(
    () => computeDirectorySummary({ sites, customers, jobs }),
    [sites, customers, jobs],
  )
  const activeSites = useMemo(() => sites.filter((s) => !s.archived), [sites])
  const siteCities = useMemo(() => getDynamicCities(sites), [sites])
  const custCities = useMemo(() => getDynamicCities(customers), [customers])

  const filteredSites = useMemo(
    () => filterSites(sites, { statusFilter: siteStatus, cityFilter: siteCity, search: siteSearch }),
    [sites, siteStatus, siteCity, siteSearch],
  )
  const filteredCustomers = useMemo(
    () =>
      filterCustomers(customers, {
        statusFilter: custStatus,
        siteFilter: custSiteFilter,
        cityFilter: custCity,
        search: custSearch,
      }),
    [customers, custStatus, custSiteFilter, custCity, custSearch],
  )

  const selectedSite = selectedSiteId ? sites.find((s) => s.id === selectedSiteId) || null : null
  const selectedCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId) || null
    : null

  const siteFiltered = siteStatus !== 'active' || siteCity !== 'all' || Boolean(siteSearch.trim())
  const custFiltered =
    custStatus !== 'active' || custSiteFilter !== 'all' || custCity !== 'all' || Boolean(custSearch.trim())

  function showToast(msg) {
    setToast(msg)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(''), 3200)
  }

  function handleSaveSite(draft) {
    const areaIndex = Math.max(0, pins.indexOf(draft.pincode))
    if (siteForm.mode === 'edit' && siteForm.site) {
      actions.updateClientSite({
        id: siteForm.site.id,
        ...draft,
        areaIndex,
      })
      showToast(`Updated "${draft.name.trim()}" locally.`)
    } else {
      actions.addClientSite({
        clientId,
        ...draft,
        areaIndex,
      })
      showToast(`Added "${draft.name.trim()}" locally.`)
    }
    setSiteForm({ open: false, mode: 'add', site: null })
  }

  function handleConfirmArchiveSite() {
    if (!archiveTarget) return
    actions.archiveClientSite(archiveTarget.id, clientId, true)
    showToast(`Archived "${archiveTarget.name}". Historical bookings remain unchanged.`)
    if (selectedSiteId === archiveTarget.id) setSelectedSiteId('')
    setArchiveTarget(null)
  }

  function handleSaveCustomer(draft) {
    if (custForm.mode === 'edit' && custForm.customer) {
      actions.updateClientCustomer({
        id: custForm.customer.id,
        clientId,
        ...draft,
      })
      showToast(`Updated customer "${draft.name.trim()}" locally.`)
    } else {
      actions.addClientCustomer({
        clientId,
        ...draft,
      })
      showToast(`Added customer "${draft.name.trim()}" locally.`)
    }
    setCustForm({ open: false, mode: 'add', customer: null })
  }

  function handleCloseSiteDetails() {
    setSelectedSiteId('')
    window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
  }

  function handleCloseCustomerDetails() {
    setSelectedCustomerId('')
    window.requestAnimationFrame(() => lastTriggerRef.current?.focus?.())
  }

  const archiveActiveCount = archiveTarget
    ? computeSiteJobStats(archiveTarget, jobs).active
    : 0

  return (
    <div className="corp-dir">
      {/* 1. Page Header */}
      <header className="cd-page-head">
        <div>
          <h1 className="cd-page-title">Sites &amp; Customers</h1>
          <p className="cd-page-subtitle">
            Manage business locations, customer records and their service requests.
          </p>
        </div>

        <div className="cd-head-actions">
          {activeTab === 'sites' ? (
            <>
              <button
                type="button"
                className="cd-btn-outline"
                onClick={() => setCustForm({ open: true, mode: 'add', customer: null })}
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add customer</span>
              </button>
              <button
                type="button"
                className="cd-btn-primary"
                onClick={() => setSiteForm({ open: true, mode: 'add', site: null })}
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add site</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="cd-btn-outline"
                onClick={() => setSiteForm({ open: true, mode: 'add', site: null })}
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add site</span>
              </button>
              <button
                type="button"
                className="cd-btn-primary"
                onClick={() => setCustForm({ open: true, mode: 'add', customer: null })}
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add customer</span>
              </button>
            </>
          )}
        </div>
      </header>

      {toast && (
        <div className="cd-toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* 2. Interactive Summary Cards */}
      <DirectorySummaryCards
        summary={summary}
        activeTab={activeTab}
        siteStatusFilter={siteStatus}
        onOpenActiveSites={() => {
          setActiveTab('sites')
          setSiteStatus('active')
        }}
        onOpenCustomers={() => setActiveTab('customers')}
        onOpenActiveRequests={() => navigate('/client/tickets?status=in_progress')}
        onOpenArchivedSites={() => {
          setActiveTab('sites')
          setSiteStatus('archived')
        }}
      />

      {/* 3. Business Sites & Customers Tabs */}
      <div className="cd-tabs-wrap">
        <div className="cd-seg-tabs" role="tablist" aria-label="Directory section">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sites'}
            className={'cd-seg-tab' + (activeTab === 'sites' ? ' is-active' : '')}
            onClick={() => setActiveTab('sites')}
          >
            <Building2 size={15} aria-hidden="true" />
            <span>Business Sites</span>
            <b className="tabular-nums">{summary.activeSites}</b>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'customers'}
            className={'cd-seg-tab' + (activeTab === 'customers' ? ' is-active' : '')}
            onClick={() => setActiveTab('customers')}
          >
            <Users size={15} aria-hidden="true" />
            <span>Customers</span>
            <b className="tabular-nums">{summary.activeCustomers}</b>
          </button>
        </div>
      </div>

      {/* Archive Confirmation Banner */}
      {archiveTarget && (
        <div className="cd-archive-confirm" role="alertdialog" aria-label="Archive business site">
          <div>
            <strong>Archive &ldquo;{archiveTarget.name}&rdquo;?</strong>
            <p>
              Historical booking snapshots remain completely unchanged.
              {archiveActiveCount > 0 &&
                ` Note: ${archiveActiveCount} active ${archiveActiveCount === 1 ? 'request is' : 'requests are'} currently linked to this site.`}
              {archiveTarget.isDefault &&
                ' Another active site will become the default automatically.'}
            </p>
          </div>
          <div className="cd-discard-actions">
            <button type="button" className="cd-btn-outline is-sm" onClick={() => setArchiveTarget(null)}>
              Cancel
            </button>
            <button type="button" className="cd-btn-danger is-sm" onClick={handleConfirmArchiveSite}>
              Archive site
            </button>
          </div>
        </div>
      )}

      {/* 4–10. Business Sites View */}
      {activeTab === 'sites' ? (
        <div className="cd-tab-body">
          <div className="cd-toolbar">
            <div className="cd-search-field">
              <Search size={16} className="cd-search-icon" aria-hidden="true" />
              <input
                type="search"
                className="cd-search-input"
                aria-label="Search business sites"
                placeholder="Search by site, city, PIN code or contact"
                value={siteSearch}
                onChange={(e) => setSiteSearch(e.target.value)}
              />
              {siteSearch && (
                <button type="button" className="cd-search-clear" aria-label="Clear search" onClick={() => setSiteSearch('')}>
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="cd-toolbar-right">
              <select
                className="cd-select"
                aria-label="Filter sites by status"
                value={siteStatus}
                onChange={(e) => setSiteStatus(e.target.value)}
              >
                <option value="active">Active sites</option>
                <option value="archived">Archived sites</option>
                <option value="all">All sites</option>
              </select>

              {siteCities.length > 0 && (
                <select
                  className="cd-select"
                  aria-label="Filter sites by city"
                  value={siteCity}
                  onChange={(e) => setSiteCity(e.target.value)}
                >
                  <option value="all">All cities</option>
                  {siteCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}

              <div className="cd-view-switch" role="tablist" aria-label="Sites display mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={siteView === 'grid'}
                  className={'cd-view-btn' + (siteView === 'grid' ? ' is-active' : '')}
                  onClick={() => setSiteView('grid')}
                >
                  <LayoutGrid size={15} aria-hidden="true" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={siteView === 'list'}
                  className={'cd-view-btn' + (siteView === 'list' ? ' is-active' : '')}
                  onClick={() => setSiteView('list')}
                >
                  <List size={15} aria-hidden="true" />
                  <span>List</span>
                </button>
              </div>

              {siteFiltered && (
                <button
                  type="button"
                  className="cd-clear-btn"
                  onClick={() => {
                    setSiteSearch('')
                    setSiteStatus('active')
                    setSiteCity('all')
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {filteredSites.length === 0 ? (
            <section className="cd-empty-state" role="status">
              <h2>No business sites found.</h2>
              <p>Try adjusting your search or status filter.</p>
            </section>
          ) : siteView === 'grid' ? (
            <SiteGrid
              sites={filteredSites}
              jobs={jobs}
              onSelectSite={(s, el) => {
                lastTriggerRef.current = el || null
                setSelectedSiteId(s.id)
              }}
              onEditSite={(s) => setSiteForm({ open: true, mode: 'edit', site: s })}
              onSetDefault={(s) => {
                actions.setDefaultClientSite(s.id, clientId)
                showToast(`"${s.name}" is now your default business site.`)
              }}
              onCheckCoverage={() => navigate('/client/coverage')}
              onRequestArchive={(s) => setArchiveTarget(s)}
              onRestoreSite={(s) => {
                actions.archiveClientSite(s.id, clientId, false)
                showToast(`Restored "${s.name}".`)
              }}
              onViewRequests={(id) => onSelectSiteFilter?.(id)}
              onNewRequest={(id) => onNewRequestForSite?.(id)}
            />
          ) : (
            <SiteList
              sites={filteredSites}
              jobs={jobs}
              onSelectSite={(s, el) => {
                lastTriggerRef.current = el || null
                setSelectedSiteId(s.id)
              }}
              onEditSite={(s) => setSiteForm({ open: true, mode: 'edit', site: s })}
              onSetDefault={(s) => {
                actions.setDefaultClientSite(s.id, clientId)
                showToast(`"${s.name}" is now your default business site.`)
              }}
              onCheckCoverage={() => navigate('/client/coverage')}
              onRequestArchive={(s) => setArchiveTarget(s)}
              onRestoreSite={(s) => {
                actions.archiveClientSite(s.id, clientId, false)
                showToast(`Restored "${s.name}".`)
              }}
            />
          )}
        </div>
      ) : (
        /* 11–13. Customers View */
        <div className="cd-tab-body">
          {customers.length > 0 && (
            <div className="cd-toolbar">
              <div className="cd-search-field">
                <Search size={16} className="cd-search-icon" aria-hidden="true" />
                <input
                  type="search"
                  className="cd-search-input"
                  aria-label="Search customers"
                  placeholder="Search by name, contact number, city or PIN code"
                  value={custSearch}
                  onChange={(e) => setCustSearch(e.target.value)}
                />
                {custSearch && (
                  <button type="button" className="cd-search-clear" aria-label="Clear search" onClick={() => setCustSearch('')}>
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="cd-toolbar-right">
                <select
                  className="cd-select"
                  aria-label="Filter customers by site"
                  value={custSiteFilter}
                  onChange={(e) => setCustSiteFilter(e.target.value)}
                >
                  <option value="all">All sites</option>
                  {activeSites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>

                <select
                  className="cd-select"
                  aria-label="Filter customers by status"
                  value={custStatus}
                  onChange={(e) => setCustStatus(e.target.value)}
                >
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                  <option value="all">All</option>
                </select>

                {custCities.length > 0 && (
                  <select
                    className="cd-select"
                    aria-label="Filter customers by city"
                    value={custCity}
                    onChange={(e) => setCustCity(e.target.value)}
                  >
                    <option value="all">All cities</option>
                    {custCities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                )}

                {custFiltered && (
                  <button
                    type="button"
                    className="cd-clear-btn"
                    onClick={() => {
                      setCustSearch('')
                      setCustStatus('active')
                      setCustSiteFilter('all')
                      setCustCity('all')
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          )}

          <CustomerTable
            customers={filteredCustomers}
            sites={sites}
            jobs={jobs}
            totalCustomers={customers.length}
            onAddCustomer={() => setCustForm({ open: true, mode: 'add', customer: null })}
            onSelectCustomer={(c, el) => {
              lastTriggerRef.current = el || null
              setSelectedCustomerId(c.id)
            }}
            onEditCustomer={(c) => setCustForm({ open: true, mode: 'edit', customer: c })}
            onArchiveCustomer={(c) => {
              actions.archiveClientCustomer(c.id, clientId, true)
              showToast(`Archived customer "${c.name}". Historical bookings remain unchanged.`)
            }}
            onRestoreCustomer={(c) => {
              actions.archiveClientCustomer(c.id, clientId, false)
              showToast(`Restored customer "${c.name}".`)
            }}
            onNewRequest={(c) => onNewRequestForCustomer?.(c)}
          />
        </div>
      )}

      {/* Drawers */}
      <SiteDetailsDrawer
        site={selectedSite}
        jobs={jobs}
        pincodeCoverage={state.pincodeCoverage}
        onClose={handleCloseSiteDetails}
        onEditSite={(s) => setSiteForm({ open: true, mode: 'edit', site: s })}
        onNewRequest={(id) => onNewRequestForSite?.(id)}
        onSetDefault={(s) => {
          actions.setDefaultClientSite(s.id, clientId)
          showToast(`"${s.name}" is now your default business site.`)
        }}
        onViewRequests={(id) => onSelectSiteFilter?.(id)}
      />

      <SiteFormDrawer
        open={siteForm.open}
        mode={siteForm.mode}
        initialSite={siteForm.site}
        existingSites={sites}
        pincodeCoverage={state.pincodeCoverage}
        onClose={() => setSiteForm({ open: false, mode: 'add', site: null })}
        onSave={handleSaveSite}
      />

      <CustomerDetailsDrawer
        customer={selectedCustomer}
        sites={sites}
        jobs={jobs}
        onClose={handleCloseCustomerDetails}
        onEditCustomer={(c) => setCustForm({ open: true, mode: 'edit', customer: c })}
        onNewRequest={(c) => onNewRequestForCustomer?.(c)}
      />

      <CustomerFormDrawer
        open={custForm.open}
        mode={custForm.mode}
        initialCustomer={custForm.customer}
        activeSites={activeSites}
        pincodeCoverage={state.pincodeCoverage}
        onClose={() => setCustForm({ open: false, mode: 'add', customer: null })}
        onSave={handleSaveCustomer}
      />
    </div>
  )
}
