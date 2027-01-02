import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Structural guard for the subscription gate (finding #5, 2026-10-02): every
 * hand-over into the app goes through ./gate, and the watcher re-checks on
 * route changes, not only on entitlement changes. A bare `'Tabs'` destination
 * in a screen before the gate is how a new user ended up on a Dashboard of 403s.
 */
const HERE = dirname(fileURLToPath(import.meta.url))
const read = (rel: string) => readFileSync(join(HERE, rel), 'utf8')

describe('the subscription gate decides every entry route', () => {
  it('AppNavigator takes its launch route from entryRoute', () => {
    expect(read('AppNavigator.tsx')).toMatch(/initialRouteName = entryRoute\(user, has\(Entitlement\.AppAccess\)\)/)
  })

  it('Onboarding hands over through gateRoute, never to a literal Tabs', () => {
    const src = read('../screens/placeholders/OnboardingScreen.tsx')
    expect(src).toMatch(/gateRoute\(hasBackendAppAccess\(/)
    expect(src).not.toMatch(/replace\('Tabs'\)/)
  })

  // It was a stop on the way in until 1.0.16. Now it is a page over Profile, and only closes itself.
  it('the email page hands nobody over', () => {
    const src = read('../screens/placeholders/EmailVerificationScreen.tsx')
    expect(src).toMatch(/navigation\.goBack\(\)/)
    expect(src).not.toMatch(/navigation\.(?:reset|replace)\(|'Tabs'|entryRoute/)
  })

  it('EntitlementWatcher re-checks on every navigation state change', () => {
    expect(read('EntitlementWatcher.tsx')).toMatch(/addListener\('state', reroute\)/)
  })
})
