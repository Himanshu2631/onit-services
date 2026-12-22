import test from 'node:test'
import assert from 'node:assert/strict'
import { ACTIVE_ROLES, ROLE_DEFINITIONS, ROLE_IDS } from '../src/data/roles.js'
import {
  buildDemoSessionForRole,
  getDashboardPathForRole,
  getLoginPathForRole,
  isSessionIdValidForRole,
  resolveLoginDestination,
  resolveRoleRedirect,
  resolveSafeReturnPath,
} from '../src/utils/auth.js'
import { loadPlatformState, PLATFORM_STORAGE_KEY, sanitizeV2State } from '../src/utils/migration.js'
import {
  buildInitialPlatformState,
  platformReducer,
  selectComplaintsForSession,
  selectEarningsForSession,
  selectInvoicesForSession,
  selectJobsForSession,
  selectNotificationsForSession,
  selectReviewsForSession,
  selectWarrantiesForSession,
} from '../src/utils/workflow.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  }
}

test('Sign-out -> login flows isolate roles and prevent cross-role dashboard access across all 12 pairs', () => {
  let state = buildInitialPlatformState()
  const initialJobsCount = state.jobs.length
  const initialInvoicesCount = state.invoices.length
  const initialReviewsCount = state.reviews.length

  const pairs = []
  for (const fromRole of ACTIVE_ROLES) {
    for (const toRole of ACTIVE_ROLES) {
      if (fromRole !== toRole) pairs.push([fromRole, toRole])
    }
  }
  assert.equal(pairs.length, 12)

  for (const [fromRole, toRole] of pairs) {
    // 1. Authenticate as fromRole
    const startSession = buildDemoSessionForRole(fromRole, state)
    state = platformReducer(state, { type: 'DEMO_LOGIN', role: fromRole, session: startSession })
    assert.deepEqual(resolveRoleRedirect({ session: state.session, requiredRole: fromRole }), {
      allow: true,
      redirectTo: null,
    })

    // 2. Attempting to open toRole dashboard while signed in as fromRole redirects back to fromRole
    assert.deepEqual(resolveRoleRedirect({ session: state.session, requiredRole: toRole }), {
      allow: false,
      redirectTo: ROLE_DEFINITIONS[fromRole].basePath,
    })

    // 3. Sign out clears active session while preserving stored records
    state = platformReducer(state, { type: 'DEMO_LOGOUT' })
    assert.equal(state.session, null)
    // While signing out, outgoing RoleGuard MUST redirect straight to /login (NOT /login/<role>)
    assert.deepEqual(
      resolveRoleRedirect({ session: null, requiredRole: fromRole, isSigningOut: true }),
      { allow: false, redirectTo: '/login' },
    )
    // After logout completes, direct access to protected routes stays blocked
    assert.deepEqual(resolveRoleRedirect({ session: null, requiredRole: fromRole }), {
      allow: false,
      redirectTo: ROLE_DEFINITIONS[fromRole].loginPath,
    })

    // 4. Sign in via toRole login channel routes to toRole dashboard with matching identity
    const targetSession = buildDemoSessionForRole(toRole, state)
    assert.ok(isSessionIdValidForRole(targetSession, state))
    state = platformReducer(state, { type: 'DEMO_LOGIN', role: toRole, session: targetSession })
    assert.equal(state.session.role, toRole)
    assert.equal(state.session.userId, targetSession.userId)
    assert.notEqual(state.session.userId, startSession.userId)
    assert.equal(resolveLoginDestination(toRole), ROLE_DEFINITIONS[toRole].basePath)
    assert.deepEqual(resolveRoleRedirect({ session: state.session, requiredRole: toRole }), {
      allow: true,
      redirectTo: null,
    })

    // 5. Strict data isolation for active session
    const jobs = selectJobsForSession(state, state.session)
    const complaints = selectComplaintsForSession(state, state.session)
    const invoices = selectInvoicesForSession(state, state.session)
    const notifications = selectNotificationsForSession(state, state.session)
    const warranties = selectWarrantiesForSession(state, state.session)
    const reviews = selectReviewsForSession(state, state.session)
    const earnings = selectEarningsForSession(state, state.session)

    assert.ok(complaints.every((c) => c.raisedByRole === toRole && c.raisedById === state.session.userId))
    assert.ok(invoices.every((i) => i.billedRole === toRole && i.billedToId === state.session.userId))
    assert.ok(notifications.every((n) => n.targetRole === toRole && n.targetUserId === state.session.userId))
    assert.ok(warranties.every((w) => w.ownerRole === toRole && w.ownerId === state.session.userId))
    if (toRole === ROLE_IDS.PROVIDER) {
      assert.ok(jobs.every((j) => j.assignedProviderId === state.session.userId || j.rejectedByProviderIds?.includes(state.session.userId)))
      assert.ok(earnings.every((e) => e.providerId === state.session.userId))
      assert.ok(reviews.every((r) => r.providerId === state.session.userId))
    } else {
      assert.ok(jobs.every((j) => j.ownerRole === toRole && j.ownerId === state.session.userId))
      assert.equal(earnings.length, 0)
    }
  }

  assert.equal(state.jobs.length, initialJobsCount)
  assert.equal(state.invoices.length, initialInvoicesCount)
  assert.equal(state.reviews.length, initialReviewsCount)
})

test('DEMO_LOGIN rejects mismatched cross-role userIds and preserves valid role identities', () => {
  let state = buildInitialPlatformState()
  const corrupted = platformReducer(state, {
    type: 'DEMO_LOGIN',
    role: ROLE_IDS.OEM,
    session: { role: ROLE_IDS.OEM, userId: 'cust-101', name: 'Priya Nair' },
  })
  assert.equal(corrupted.session.role, ROLE_IDS.OEM)
  assert.equal(corrupted.session.userId, state.oemCompanies[0].id)
  assert.notEqual(corrupted.session.userId, 'cust-101')
})

test('Login routing preserves role destinations and rejects cross-role or unsafe return paths', () => {
  for (const role of ACTIVE_ROLES) {
    assert.equal(getDashboardPathForRole(role), ROLE_DEFINITIONS[role].basePath)
    assert.equal(getLoginPathForRole(role), ROLE_DEFINITIONS[role].loginPath)
    assert.equal(resolveLoginDestination(role), ROLE_DEFINITIONS[role].basePath)
  }

  assert.equal(resolveLoginDestination('customer', { searchString: '?next=/customer/bookings' }), '/customer/bookings')
  assert.equal(resolveLoginDestination('customer', { stateFrom: '/reviews' }), '/reviews')
  assert.equal(resolveLoginDestination('client', { searchString: '?next=/client/invoices' }), '/client/invoices')
  assert.equal(resolveLoginDestination('oem', { stateFrom: '/oem/warranty' }), '/oem/warranty')
  assert.equal(resolveLoginDestination('provider', { searchString: '?next=/provider/earnings' }), '/provider/earnings')

  assert.equal(resolveSafeReturnPath('/customer/bookings', 'client'), '')
  assert.equal(resolveSafeReturnPath('/client/invoices', 'oem'), '')
  assert.equal(resolveSafeReturnPath('/login/client', 'client'), '')
  assert.equal(resolveSafeReturnPath('https://evil.example/steal', 'customer'), '')
  assert.equal(resolveSafeReturnPath('//evil.example', 'customer'), '')
  assert.equal(resolveLoginDestination('client', { searchString: '?next=/customer' }), '/client')
  assert.equal(resolveLoginDestination('oem', { searchString: '?next=/customer' }), '/oem')
  assert.equal(resolveLoginDestination('provider', { searchString: '?next=/customer' }), '/provider')
})

test('Session persistence preserves authenticated role across refresh and heals corrupted sessions', () => {
  const storage = createMemoryStorage()
  let state = buildInitialPlatformState()
  const oemSession = buildDemoSessionForRole(ROLE_IDS.OEM, state)
  state = platformReducer(state, { type: 'DEMO_LOGIN', role: ROLE_IDS.OEM, session: oemSession })

  storage.setItem(PLATFORM_STORAGE_KEY, JSON.stringify(state))
  const reloaded = loadPlatformState(storage)
  assert.equal(reloaded.state.session.role, ROLE_IDS.OEM)
  assert.equal(reloaded.state.session.userId, oemSession.userId)
  assert.equal(reloaded.state.jobs.length, state.jobs.length)

  const healed = sanitizeV2State({
    ...state,
    session: { role: ROLE_IDS.CLIENT, userId: 'cust-101', name: 'Priya Nair' },
  })
  assert.equal(healed.state.session.role, ROLE_IDS.CLIENT)
  assert.equal(healed.state.session.userId, state.corporateClients[0].id)

  const signedOut = sanitizeV2State({ ...state, session: null })
  assert.equal(signedOut.state.session, null)
})
