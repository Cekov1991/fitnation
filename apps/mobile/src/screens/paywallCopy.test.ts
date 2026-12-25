import { describe, expect, it } from 'vitest'
import { partnerDiscountLine, paywallHero, purchaseOutcomeMessage, renewalNote, yearlyBadge } from './paywallCopy'
import { sub } from '../test/fixtures'

const NOW = new Date(2026, 9, 13, 12)
const ENDED = new Date(2026, 9, 12, 12).toISOString()
const SELL = {
  headline: 'Unlock Your Full Potential',
  subheadline: 'Full access to personalized training, the exercise library and progress tracking.',
  ctaLabel: 'Subscribe Now',
}

describe('paywallHero', () => {
  it('names the ended Signup Trial', () => {
    expect(paywallHero(sub({ grace_period_ends_at: ENDED, free_access_kind: 'signup_trial' }), NOW)).toEqual({
      headline: 'Your free trial has ended',
      subheadline: 'Subscribe to keep your plans, workouts and progress.',
      ctaLabel: 'Subscribe Now',
    })
  })

  it('a running Signup Trial (the plans opened from Profile) says what is left and that paying starts today', () => {
    const trial = (ends: Date) => sub({ grace_period_ends_at: ends.toISOString(), free_access_kind: 'signup_trial' })
    expect(paywallHero(trial(new Date(2026, 9, 18, 12)), NOW)).toEqual({
      headline: 'Keep going after your trial',
      subheadline: 'Your free trial has 5 days left. Subscribing now starts your paid plan today.',
      ctaLabel: 'Subscribe Now',
    })
    expect(paywallHero(trial(new Date(2026, 9, 14, 9)), NOW).subheadline).toMatch(/^Your free trial has 1 day left\./)
    expect(paywallHero(trial(new Date(2026, 9, 13, 20)), NOW).subheadline).toMatch(/^Your free trial ends today\./)
    // Complimentary Access never reaches the plans by choice, and is never called a trial.
    expect(paywallHero(sub({ grace_period_ends_at: new Date(2026, 9, 18).toISOString(), free_access_kind: 'complimentary' }), NOW)).toEqual(SELL)
  })

  it('ended Complimentary Access is not called a trial', () => {
    expect(paywallHero(sub({ grace_period_ends_at: ENDED, free_access_kind: 'complimentary' }), NOW)).toEqual(SELL)
  })

  it('promises no free days while the selected plan has none', () => {
    expect(paywallHero(null, NOW, null)).toEqual(SELL)
    expect(JSON.stringify([paywallHero(null, NOW), renewalNote(null, NOW)])).not.toMatch(/free/i)
  })

  it('a plan with a store trial says how long it is free and what it costs after, never one without the other', () => {
    const hero = paywallHero(null, NOW, { days: 7, price: '$59.99', period: 'per year' })
    expect(hero).toEqual({
      headline: 'Your plan is ready',
      subheadline: "Try it free for 7 days. Then it's $59.99 per year, unless you cancel before.",
      ctaLabel: 'Start Free Trial',
    })
    // Apple, 3.1.2: the free days may not stand out more than what is charged.
    expect(hero.headline).not.toMatch(/free|trial/i)
  })

  it('sells the subscription to a plan that outlived the trial', () => {
    expect(
      paywallHero(sub({ status: 'expired', expires_at: '2026-10-12T20:00:00Z', grace_period_ends_at: ENDED, free_access_kind: 'signup_trial' }), NOW),
    ).toEqual(SELL)
  })

  it('a plan that expired before the trial does not take the trial\'s place', () => {
    expect(
      paywallHero(sub({ status: 'expired', expires_at: '2026-10-03T20:57:30Z', grace_period_ends_at: ENDED, free_access_kind: 'signup_trial' }), NOW).headline,
    ).toBe('Your free trial has ended')
  })
})

describe('renewalNote', () => {
  it('names the day of the first charge, the amount, and how to stop it', () => {
    expect(renewalNote({ days: 7, price: '$9.99', period: 'per month' }, new Date(2026, 11, 28, 12))).toBe(
      'You pay nothing before Jan 4, 2027. Then $9.99 per month is charged and renews automatically, unless you cancel at least 24 hours before that day.',
    )
  })
})

describe('purchaseOutcomeMessage', () => {
  it('a purchase the store did not grant points to Restore', () => {
    expect(purchaseOutcomeMessage('purchase', 'not-granted')).toBe("Purchase didn't go through — try Restore.")
  })

  it('a restore that found nothing says so', () => {
    expect(purchaseOutcomeMessage('restore', 'not-granted')).toBe('No active subscription was found for this account.')
  })

  it('an unconfirmed account asks to try again, whichever the action', () => {
    expect(purchaseOutcomeMessage('purchase', 'identity-mismatch')).toBe("We couldn't confirm your account. Please try again.")
    expect(purchaseOutcomeMessage('restore', 'identity-mismatch')).toBe("We couldn't confirm your account. Please try again.")
  })

  it('entering needs no message', () => {
    expect(purchaseOutcomeMessage('purchase', 'entered')).toBeNull()
    expect(purchaseOutcomeMessage('restore', 'entered')).toBeNull()
  })
})

describe('partnerDiscountLine', () => {
  it('names the saving and the partner it comes from', () => {
    expect(partnerDiscountLine(30, 'Iron Temple')).toBe('30% off from Iron Temple')
  })
})

describe('yearlyBadge', () => {
  it('shows the yearly saving against twelve monthly payments', () => {
    expect(yearlyBadge(33, false)).toBe('Save 33%')
  })

  it('says Best value while a Paywall Discount is on sale, so two percentages never sit side by side', () => {
    expect(yearlyBadge(33, true)).toBe('Best value')
  })

  it('shows nothing when the yearly plan saves nothing', () => {
    expect(yearlyBadge(0, false)).toBeUndefined()
    expect(yearlyBadge(0, true)).toBeUndefined()
  })
})
