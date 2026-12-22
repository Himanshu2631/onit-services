import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { seed } from '../data/catalog'
import {
  buildInitialPlatformState,
  platformReducer,
  selectAddressesForCustomer,
  selectComplaintsForSession,
  selectCustomersForClient,
  selectEarningsForSession,
  selectEligibleProvidersForJob,
  selectInvoicesForSession,
  selectJobsForSession,
  selectNotificationsForSession,
  selectPendingReviewsForCustomer,
  selectProviderName,
  selectReviewsForSession,
  selectRoleMetrics,
  selectSitesForClient,
  selectWarrantiesForSession,
} from '../utils/workflow'
import { loadPlatformState, PLATFORM_STORAGE_KEY } from '../utils/migration'
import { buildDemoSessionForRole, isSessionIdValidForRole } from '../utils/auth'

const AppContext = createContext(null)

function routeToLegacyPage(pathname) {
  if (pathname === '/about') return 'about'
  if (pathname === '/desk') return 'desk'
  if (pathname === '/bookings' || pathname.startsWith('/customer/bookings')) return 'bookings'
  return 'home'
}

function legacyPageToRoute(page) {
  switch (page) {
    case 'about':
      return '/about'
    case 'desk':
      return '/desk'
    case 'bookings':
      return '/bookings'
    default:
      return '/'
  }
}

export function PlatformProvider({ children }) {
  const location = useLocation()
  const navigate = useNavigate()

  const [boot] = useState(() =>
    loadPlatformState(typeof window !== 'undefined' ? window.localStorage : null),
  )
  const [state, dispatch] = useReducer(platformReducer, boot.state)
  const [modal, setModal] = useState(null)
  const [query, setQuery] = useState('')
  const [volatile, setVolatile] = useState(boot.volatile)
  const [recovered, setRecovered] = useState(boot.recovered)
  const [migratedFromV1, setMigratedFromV1] = useState(boot.migratedFromV1)
  const [rememberSession, setRememberSession] = useState(true)
  const [signingOut, setSigningOut] = useState(false)
  const legacyRecordsRef = useRef(boot.state.legacyRecords)
  const stateRef = useRef(boot.state)

  useEffect(() => {
    legacyRecordsRef.current = state.legacyRecords
  }, [state.legacyRecords])

  useEffect(() => {
    stateRef.current = state
  }, [state])

  // Clear signing-out flag once navigation reaches the role selection page, admin login, or public home
  useEffect(() => {
    if (!signingOut) return
    if (
      location.pathname === '/login' ||
      location.pathname === '/admin/login' ||
      location.pathname === '/'
    ) {
      setSigningOut(false)
    }
  }, [location.pathname, signingOut])

  const persistSessionSnapshot = useCallback((nextSession, shouldRemember) => {
    try {
      const base = stateRef.current
      const toPersist = { ...base, session: shouldRemember ? nextSession : null, lastError: null }
      window.localStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(toPersist))
      setVolatile(false)
    } catch {
      setVolatile(true)
    }
  }, [])

  // Persist v2 platform state safely (respecting Remember demo session preference)
  useEffect(() => {
    try {
      const toPersist = rememberSession ? state : { ...state, session: null }
      window.localStorage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(toPersist))
      setVolatile(false)
    } catch {
      setVolatile(true)
    }
  }, [state, rememberSession])

  // Close open dialogs on route transitions
  useEffect(() => {
    setModal(null)
  }, [location.pathname])

  const page = routeToLegacyPage(location.pathname)

  const go = useCallback(
    (p) => {
      setModal(null)
      const target = legacyPageToRoute(p)
      navigate(target)
      window.scrollTo(0, 0)
    },
    [navigate],
  )

  const open = useCallback((kind, props = {}) => {
    setModal({ kind, ...props })
  }, [])

  const close = useCallback(() => {
    setModal(null)
  }, [])

  const setArea = useCallback((area) => {
    dispatch({ type: 'SET_AREA', area })
    setModal(null)
  }, [])

  const clearArea = useCallback(() => {
    dispatch({ type: 'SET_AREA', area: null })
  }, [])

  // Legacy-compatible wrappers so Stage 1 & 2 components keep working unchanged
  const makeCase = useCallback((draft) => {
    const id = Math.max(seed.id, ...legacyRecordsRef.current.map((c) => c.id)) + 1
    const r = {
      ...draft,
      id,
      done: false,
      cancel: false,
      tech: '',
    }
    legacyRecordsRef.current = [r, ...legacyRecordsRef.current]
    dispatch({ type: 'LEGACY_MAKE_CASE', record: r })
    return r
  }, [])

  const update = useCallback((id, changes) => {
    dispatch({ type: 'LEGACY_UPDATE_RECORD', id, changes })
  }, [])

  const rate = useCallback((id, entry) => {
    dispatch({
      type: 'LEGACY_RATE',
      id,
      entry: {
        ...entry,
        source: 'demo',
        moderationStatus: 'pending_review',
        submittedAt: Date.now(),
      },
    })
  }, [])

  const reset = useCallback(() => {
    dispatch({ type: 'RESET_DEMO' })
    setQuery('')
    setRecovered(false)
    setMigratedFromV1(false)
    setModal(null)
    navigate('/')
    window.scrollTo(0, 0)
  }, [navigate])

  const completed = useMemo(
    () => [...state.legacyRecords.filter((r) => r.done && !r.cancel), seed],
    [state.legacyRecords],
  )

  // Multi-role workflow actions
  const actions = useMemo(
    () => ({
      demoLogin: (role, session, options = {}) => {
        const shouldRemember = options.remember !== false
        const current = stateRef.current
        const targetRole = role || session?.role
        const fallback = buildDemoSessionForRole(targetRole, current)
        const candidate = session && session.role === targetRole ? session : fallback
        const validSession = isSessionIdValidForRole(candidate, current) ? candidate : fallback
        setSigningOut(false)
        setRememberSession(shouldRemember)
        if (validSession) {
          persistSessionSnapshot(validSession, shouldRemember)
        }
        dispatch({ type: 'DEMO_LOGIN', role: targetRole, session: validSession })
      },
      demoLogout: (options = {}) => {
        const redirectTo = options.redirectTo || '/login'
        setSigningOut(true)
        setRememberSession(true)
        persistSessionSnapshot(null, true)
        dispatch({ type: 'DEMO_LOGOUT' })
        navigate(redirectTo, { replace: true, state: null })
      },
      clearError: () => dispatch({ type: 'CLEAR_ERROR' }),
      createBooking: (payload) => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          dispatch({
            type: 'SET_ERROR',
            error: "You're currently offline. Reconnect to the internet to submit a booking.",
          })
          return
        }
        dispatch({ type: 'CREATE_BOOKING', payload })
      },
      createClientTicket: (payload) => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          dispatch({
            type: 'SET_ERROR',
            error: "You're currently offline. Reconnect to submit a service request.",
          })
          return
        }
        dispatch({ type: 'CREATE_CLIENT_TICKET', payload })
      },
      createOemTicket: (payload) => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          dispatch({
            type: 'SET_ERROR',
            error: "You're currently offline. Reconnect to submit a service ticket.",
          })
          return
        }
        dispatch({ type: 'CREATE_OEM_TICKET', payload })
      },
      assignTechnician: (jobId, providerId) =>
        dispatch({ type: 'ASSIGN_TECHNICIAN', payload: { jobId, providerId } }),
      acceptJob: (jobId, providerId) =>
        dispatch({ type: 'ACCEPT_JOB', payload: { jobId, providerId } }),
      rejectJob: (jobId, providerId, reason) =>
        dispatch({ type: 'REJECT_JOB', payload: { jobId, providerId, reason } }),
      startJob: (jobId, providerId) =>
        dispatch({ type: 'START_JOB', payload: { jobId, providerId } }),
      completeJob: (jobId, providerId, options = {}) =>
        dispatch({ type: 'COMPLETE_JOB', payload: { jobId, providerId, ...options } }),
      setProviderAvailability: (providerId, availability) =>
        dispatch({ type: 'SET_PROVIDER_AVAILABILITY', payload: { providerId, availability } }),
      updateProviderSkills: (providerId, skills, primarySkill) =>
        dispatch({ type: 'UPDATE_PROVIDER_SKILLS', payload: { providerId, skills, primarySkill } }),
      updateProviderAreas: (providerId, pincodes) =>
        dispatch({ type: 'UPDATE_PROVIDER_AREAS', payload: { providerId, pincodes } }),
      updateProviderProfile: (payload) =>
        dispatch({ type: 'UPDATE_PROVIDER_PROFILE', payload }),
      updateProviderKyc: (payload) =>
        dispatch({ type: 'UPDATE_PROVIDER_KYC', payload }),
      raiseProviderSupport: (payload) =>
        dispatch({ type: 'RAISE_PROVIDER_SUPPORT', payload }),
      cancelBooking: (jobId, reason) =>
        dispatch({ type: 'CANCEL_BOOKING', payload: { jobId, reason } }),
      rescheduleBooking: (jobId, scheduledDate, scheduledSlot) =>
        dispatch({
          type: 'RESCHEDULE_BOOKING',
          payload: { jobId, scheduledDate, scheduledSlot },
        }),
      submitReview: (payload) => dispatch({ type: 'SUBMIT_REVIEW', payload }),
      raiseComplaint: (payload) => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          dispatch({
            type: 'SET_ERROR',
            error: "You're currently offline. Reconnect to submit a complaint.",
          })
          return
        }
        dispatch({ type: 'RAISE_COMPLAINT', payload })
      },
      markNotificationRead: (notificationId, read = true, targetRole, targetUserId) =>
        dispatch({
          type: 'UPDATE_NOTIFICATIONS',
          payload: { notificationId, read, targetRole, targetUserId },
        }),
      markAllNotificationsRead: (targetRole, targetUserId) =>
        dispatch({
          type: 'UPDATE_NOTIFICATIONS',
          payload: { markAll: true, targetRole, targetUserId },
        }),
      restoreNotificationReadStates: (restoreMap, targetRole, targetUserId) =>
        dispatch({
          type: 'UPDATE_NOTIFICATIONS',
          payload: { restoreMap, targetRole, targetUserId },
        }),
      updateEarningStatus: (earningId, status) => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          dispatch({
            type: 'SET_ERROR',
            error: "You're currently offline. Payment updates are paused until you reconnect.",
          })
          return
        }
        dispatch({ type: 'UPDATE_EARNINGS', payload: { earningId, status } })
      },
      addAddress: (payload) => dispatch({ type: 'ADD_ADDRESS', payload }),
      updateAddress: (payload) => dispatch({ type: 'UPDATE_ADDRESS', payload }),
      deleteAddress: (id, ownerId) => dispatch({ type: 'DELETE_ADDRESS', payload: { id, ownerId } }),
      setDefaultAddress: (id, ownerId) =>
        dispatch({ type: 'SET_DEFAULT_ADDRESS', payload: { id, ownerId } }),
      updateCustomerProfile: (payload) =>
        dispatch({ type: 'UPDATE_CUSTOMER_PROFILE', payload }),
      bulkCreateClientTickets: (payload) => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          dispatch({
            type: 'SET_ERROR',
            error: "You're currently offline. Reconnect to submit bulk service requests.",
          })
          return
        }
        dispatch({ type: 'BULK_CREATE_CLIENT_TICKETS', payload })
      },
      addClientSite: (payload) => dispatch({ type: 'ADD_CLIENT_SITE', payload }),
      updateClientSite: (payload) => dispatch({ type: 'UPDATE_CLIENT_SITE', payload }),
      archiveClientSite: (id, clientId, archived = true) =>
        dispatch({ type: 'ARCHIVE_CLIENT_SITE', payload: { id, clientId, archived } }),
      setDefaultClientSite: (id, clientId) =>
        dispatch({ type: 'SET_DEFAULT_CLIENT_SITE', payload: { id, clientId } }),
      addClientCustomer: (payload) => dispatch({ type: 'ADD_CLIENT_CUSTOMER', payload }),
      updateClientCustomer: (payload) => dispatch({ type: 'UPDATE_CLIENT_CUSTOMER', payload }),
      archiveClientCustomer: (id, clientId, archived = true) =>
        dispatch({ type: 'ARCHIVE_CLIENT_CUSTOMER', payload: { id, clientId, archived } }),
      updateClientProfile: (payload) =>
        dispatch({ type: 'UPDATE_CLIENT_PROFILE', payload }),
      addOemProduct: (payload) => dispatch({ type: 'ADD_OEM_PRODUCT', payload }),
      updateOemProduct: (payload) => dispatch({ type: 'UPDATE_OEM_PRODUCT', payload }),
      archiveOemProduct: (id, archived = true) =>
        dispatch({ type: 'ARCHIVE_OEM_PRODUCT', payload: { id, archived } }),
      bulkCreateOemTickets: (payload) => {
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
          dispatch({
            type: 'SET_ERROR',
            error: "You're currently offline. Reconnect to submit bulk OEM tickets.",
          })
          return
        }
        dispatch({ type: 'BULK_CREATE_OEM_TICKETS', payload })
      },
      addPartsUsage: (payload) => dispatch({ type: 'ADD_PARTS_USAGE', payload }),
      updateOemProfile: (payload) => dispatch({ type: 'UPDATE_OEM_PROFILE', payload }),
      adminSetRoleProfile: (profileId) =>
        dispatch({ type: 'ADMIN_SET_ROLE_PROFILE', payload: { profileId } }),
      adminAssignTechnician: (jobId, providerId) =>
        dispatch({ type: 'ADMIN_ASSIGN_TECHNICIAN', payload: { jobId, providerId } }),
      adminCancelBooking: (jobId, reason) =>
        dispatch({ type: 'ADMIN_CANCEL_BOOKING', payload: { jobId, reason } }),
      adminUpdateJob: (payload) => dispatch({ type: 'ADMIN_UPDATE_JOB', payload }),
      adminUpdateCustomerStatus: (customerId, status) =>
        dispatch({ type: 'ADMIN_UPDATE_CUSTOMER_STATUS', payload: { customerId, status } }),
      adminSetProviderStatus: (providerId, status) =>
        dispatch({ type: 'ADMIN_SET_PROVIDER_STATUS', payload: { providerId, status } }),
      adminReviewKyc: (providerId, docKey, status) =>
        dispatch({ type: 'ADMIN_REVIEW_KYC', payload: { providerId, docKey, status } }),
      adminUpdateServiceConfig: (payload) =>
        dispatch({ type: 'ADMIN_UPDATE_SERVICE_CONFIG', payload }),
      adminUpdateComplaint: (payload) =>
        dispatch({ type: 'ADMIN_UPDATE_COMPLAINT', payload }),
      adminModerateReview: (reviewId, decision, rejectionReason = '') =>
        dispatch({ type: 'ADMIN_MODERATE_REVIEW', payload: { reviewId, decision, rejectionReason } }),
      resetDemo: reset,
    }),
    [navigate, persistSessionSnapshot, reset],
  )

  const value = useMemo(
    () => ({
      // Legacy Store API (backward-compatible)
      records: state.legacyRecords,
      reviews: state.legacyReviews,
      area: state.area,
      locationSelected: Boolean(state.locationSelected && Number.isInteger(state.area)),
      completed,
      makeCase,
      update,
      rate,
      setArea,
      clearArea,
      volatile,
      recovered,
      migratedFromV1,
      dismissRecovered: () => setRecovered(false),
      dismissMigrated: () => setMigratedFromV1(false),
      page,
      go,
      modal,
      open,
      close,
      reset,
      query,
      setQuery,

      // Stage 3 multi-role platform API
      state,
      dispatch,
      session: state.session,
      signingOut,
      lastError: state.lastError,
      actions,
      selectors: {
        jobsForSession: (s = state.session) => selectJobsForSession(state, s),
        warrantiesForSession: (s = state.session) => selectWarrantiesForSession(state, s),
        complaintsForSession: (s = state.session) => selectComplaintsForSession(state, s),
        invoicesForSession: (s = state.session) => selectInvoicesForSession(state, s),
        reviewsForSession: (s = state.session) => selectReviewsForSession(state, s),
        earningsForSession: (s = state.session) => selectEarningsForSession(state, s),
        notificationsForSession: (s = state.session) => selectNotificationsForSession(state, s),
        metricsForSession: (s = state.session) => selectRoleMetrics(state, s),
        eligibleProvidersForJob: (job) => selectEligibleProvidersForJob(state, job),
        providerName: (providerId) => selectProviderName(state, providerId),
        addressesForCustomer: (customerId) => selectAddressesForCustomer(state, customerId),
        pendingReviewsForCustomer: (customerId) =>
          selectPendingReviewsForCustomer(state, customerId),
        sitesForClient: (clientId) => selectSitesForClient(state, clientId),
        customersForClient: (clientId) => selectCustomersForClient(state, clientId),
      },
    }),
    [
      state,
      signingOut,
      completed,
      makeCase,
      update,
      rate,
      setArea,
      clearArea,
      volatile,
      recovered,
      migratedFromV1,
      page,
      go,
      modal,
      open,
      close,
      reset,
      query,
      actions,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside PlatformProvider')
  return ctx
}

export const usePlatform = useApp
export { buildInitialPlatformState }
