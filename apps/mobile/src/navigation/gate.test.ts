import { describe, expect, it } from 'vitest'
import { entitlementReroute, entryRoute, gateEntitlements, gateRoute, hasBackendAppAccess, purchaseLiftsRefusal } from './gate'

const onboarded = { onboarding_completed_at: '2026-10-02T10:05:00Z' }

describe('entryRoute', () => {
  it('walks onboarding before the gate', () => {
    expect(entryRoute(null, true)).toBe('Onboarding')
    expect(entryRoute({ onboarding_completed_at: null }, true)).toBe('Onboarding')
    expect(entryRoute(onboarded, false)).toBe('Paywall')
    expect(entryRoute(onboarded, true)).toBe('Tabs')
  })

  // Backend ADR-0016: someone new goes straight to their plan, and confirms the email when they like.
  it('does not ask for a confirmed email', () => {
    const unconfirmed = { email_verified_at: null }
    expect(entryRoute({ ...unconfirmed, onboarding_completed_at: null }, true)).toBe('Onboarding')
    expect(entryRoute({ ...unconfirmed, ...onboarded }, true)).toBe('Tabs')
    expect(entryRoute({ ...unconfirmed, ...onboarded }, false)).toBe('Paywall')
  })

  it('gateRoute is the last step on its own', () => {
    expect(gateRoute(false)).toBe('Paywall')
    expect(gateRoute(true)).toBe('Tabs')
  })
})

describe('hasBackendAppAccess', () => {
  it('reads the entitlement straight off the user payload', () => {
    expect(hasBackendAppAccess({ entitlements: ['app_access'] })).toBe(true)
    expect(hasBackendAppAccess({ entitlements: [] })).toBe(false)
    expect(hasBackendAppAccess(null)).toBe(false)
  })
})

describe('gateEntitlements', () => {
  it('trusts RevenueCat or the backend', () => {
    expect(gateEntitlements({ backend: [], store: ['app_access'], backendRefused: false })).toContain('app_access')
    expect(gateEntitlements({ backend: ['app_access'], store: [], backendRefused: false })).toContain('app_access')
    expect(gateEntitlements({ backend: [], store: [], backendRefused: false })).not.toContain('app_access')
  })

  // Ticket 13: a successful sync that still grants nothing beats RevenueCat's cache.
  it('ignores RevenueCat once the backend refused after a sync', () => {
    expect(gateEntitlements({ backend: [], store: ['app_access'], backendRefused: true })).toEqual([])
  })

  it('lets the backend grant through a refusal', () => {
    expect(gateEntitlements({ backend: ['app_access'], store: ['app_access'], backendRefused: true })).toEqual(['app_access'])
  })
})

describe('purchaseLiftsRefusal', () => {
  it('lifts when the backend grants after the purchase or restore', () => {
    expect(purchaseLiftsRefusal({ entitlements: ['app_access'] })).toBe(true)
  })

  it('lifts when no backend answer was seen (fallback: trust RevenueCat)', () => {
    expect(purchaseLiftsRefusal(null)).toBe(true)
  })

  // Otherwise Restore would enter Tabs on RevenueCat's word, 403, and bounce back.
  it('keeps the refusal when the backend answered and still grants nothing', () => {
    expect(purchaseLiftsRefusal({ entitlements: [] })).toBe(false)
  })
})

describe('entitlementReroute', () => {
  it('never overrides onboarding', () => {
    expect(entitlementReroute('Onboarding', false)).toBeNull()
    expect(entitlementReroute(undefined, false)).toBeNull()
  })

  it('treats the email page, opened from Profile, as any page in the app', () => {
    expect(entitlementReroute('EmailVerification', true)).toBeNull()
    expect(entitlementReroute('EmailVerification', false)).toBe('Paywall')
  })

  // Finding #5: the hand-over from Onboarding to Tabs, re-checked on arrival.
  it('sends an unentitled user on Tabs (or any gated screen) to the Paywall', () => {
    expect(entitlementReroute('Tabs', false)).toBe('Paywall')
    expect(entitlementReroute('WorkoutSession', false)).toBe('Paywall')
    expect(entitlementReroute('Paywall', false)).toBeNull()
  })

  it('lets an entitled user off the Paywall and leaves them alone elsewhere', () => {
    expect(entitlementReroute('Paywall', true)).toBe('Tabs')
    expect(entitlementReroute('Tabs', true)).toBeNull()
    expect(entitlementReroute('ProgramDetail', true)).toBeNull()
  })

  it('leaves the plans opened during the Signup Trial alone, and hands them to the Paywall once access ends', () => {
    expect(entitlementReroute('SubscriptionPlans', true)).toBeNull()
    expect(entitlementReroute('SubscriptionPlans', false)).toBe('Paywall')
  })
})
