import { describe, expect, it } from 'vitest'
import type { SubscriptionResource, UserResource } from '@fit-nation/shared'
import { signupTrialLine, signupTrialOffer } from './signupTrialCopy'
import { sub } from '../../test/fixtures'

const user = (subscription: SubscriptionResource | null, onboarding_completed_at: string | null = null) =>
  ({ onboarding_completed_at, subscription }) as Pick<UserResource, 'onboarding_completed_at' | 'subscription'>

describe('signupTrialOffer (end of onboarding)', () => {
  it('names the Signup Trial length the backend reports', () => {
    expect(signupTrialOffer(user(sub()))).toBe('7 days free')
    expect(signupTrialOffer(user(sub({ signup_trial_days: 14 })))).toBe('14 days free')
    expect(signupTrialOffer(user(sub({ signup_trial_days: 1 })))).toBe('1 day free')
  })

  it('says nothing when there is no Signup Trial', () => {
    expect(signupTrialOffer(user(sub({ signup_trial_days: 0 })))).toBeNull()
    expect(signupTrialOffer(user(null))).toBeNull()
    expect(signupTrialOffer(null)).toBeNull()
  })

  it('says nothing while subscriptions are not enforced: there is no paywall to escape yet', () => {
    expect(signupTrialOffer(user(sub({ enforced: false })))).toBeNull()
  })

  it('says nothing to a user who will not get one: once per account', () => {
    // regenerating a plan after onboarding
    expect(signupTrialOffer(user(sub(), '2026-10-01T10:00:00Z'))).toBeNull()
    // already had Free Access of either kind
    expect(signupTrialOffer(user(sub({ free_access_kind: 'complimentary', grace_period_ends_at: '2026-12-01T00:00:00Z' })))).toBeNull()
    expect(signupTrialOffer(user(sub({ free_access_kind: 'signup_trial' })))).toBeNull()
  })
})

describe('signupTrialLine (the first-workout question)', () => {
  const NOW = new Date(2026, 11, 23, 17, 10)
  const endsIn = (days: number) => new Date(2026, 11, 23 + days, 17, 10).toISOString()
  const trial = (days: number, over = {}) =>
    sub({ free_access_kind: 'signup_trial', grace_period_ends_at: endsIn(days), ...over })

  it('counts the free days and names the last one', () => {
    expect(signupTrialLine(trial(7), NOW)).toBe('You have 7 days free, until Wed, Dec 30.')
    expect(signupTrialLine(trial(1), NOW)).toBe('You have 1 day free, until Thu, Dec 24.')
    expect(signupTrialLine(sub({ free_access_kind: 'signup_trial', grace_period_ends_at: new Date(2026, 11, 23, 22).toISOString() }), NOW)).toBe(
      'Your free days end today.',
    )
  })

  it('says nothing without a running trial', () => {
    expect(signupTrialLine(null, NOW)).toBeNull()
    expect(signupTrialLine(sub(), NOW)).toBeNull()
    expect(signupTrialLine(trial(-1), NOW)).toBeNull()
    expect(signupTrialLine(trial(7, { free_access_kind: 'complimentary' }), NOW)).toBeNull()
    expect(signupTrialLine(trial(7, { enforced: false }), NOW)).toBeNull()
  })
})
