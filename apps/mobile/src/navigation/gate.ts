import type { UserResource } from '@fit-nation/shared'
import { Entitlement } from '../lib/entitlements'

/**
 * Where a signed-in person goes, decided in one place: onboarding first, then
 * the subscription gate: Tabs with app access, the Paywall without.
 * AppNavigator uses it for the launch route; Onboarding uses it when it hands
 * over, so it can't land someone on Tabs the gate would not let through.
 *
 * An email that isn't confirmed stops nobody (backend ADR-0016): Profile says
 * so, and leads to the page that helps.
 */
export type EntryRoute = 'Onboarding' | 'Paywall' | 'Tabs'
export type GateRoute = Extract<EntryRoute, 'Paywall' | 'Tabs'>

export function gateRoute(hasAppAccess: boolean): GateRoute {
  return hasAppAccess ? 'Tabs' : 'Paywall'
}

export function entryRoute(
  user: Pick<UserResource, 'onboarding_completed_at'> | null | undefined,
  hasAppAccess: boolean
): EntryRoute {
  if (!user?.onboarding_completed_at) return 'Onboarding'
  return gateRoute(hasAppAccess)
}

/**
 * The backend's verdict alone, read straight off a `GET /api/user` response.
 * For the moment right after a refresh, when a screen holds the fresh user but
 * useEntitlements has not re-rendered yet. The RevenueCat cache the hook adds
 * only matters offline, and a refresh that just succeeded was online.
 */
export function hasBackendAppAccess(user: Pick<UserResource, 'entitlements'> | null | undefined): boolean {
  return user?.entitlements?.includes(Entitlement.AppAccess) ?? false
}

/**
 * The entitlements the gate goes by: the backend's, plus RevenueCat's cached
 * ones (so a paying user isn't locked out while the backend is behind or
 * unreachable) — unless the backend refused: a Subscription Sync answered and
 * still granted nothing. Then the backend wins until a purchase or restore, or
 * a `/user` with access, lifts the refusal (decision 2026-10-09, ticket 13).
 */
export function gateEntitlements({ backend, store, backendRefused }: {
  backend: readonly string[]
  store: readonly string[]
  backendRefused: boolean
}): string[] {
  return Array.from(new Set(backendRefused ? backend : [...backend, ...store]))
}

/**
 * Whether a purchase or restore that entered lifts a backend refusal, given
 * the freshest backend user the flow saw. It does when the backend grants, or
 * when no backend answer came (the fallback trusts RevenueCat); not when the
 * backend answered and still grants nothing — entering on RevenueCat's word
 * would only 403 and bounce back to the paywall.
 */
export function purchaseLiftsRefusal(user: Pick<UserResource, 'entitlements'> | null): boolean {
  return user === null || hasBackendAppAccess(user)
}

/**
 * The reset EntitlementWatcher performs given the current route, or null to
 * leave the stack alone. Onboarding comes before the paywall, so it is never
 * overridden by it. SubscriptionPlans (the paywall opened by choice
 * during the Signup Trial) is a gated screen like any other: left alone while
 * access lasts, handed to the Paywall when it ends.
 */
export function entitlementReroute(currentRoute: string | undefined, hasAppAccess: boolean): GateRoute | null {
  if (!currentRoute || currentRoute === 'Onboarding') return null
  if (!hasAppAccess && currentRoute !== 'Paywall') return 'Paywall'
  if (hasAppAccess && currentRoute === 'Paywall') return 'Tabs'
  return null
}
