import { formatDate } from '@fit-nation/shared'
import type { SubscriptionResource } from '@fit-nation/shared'
import { hasSignupTrialEnded, isSignupTrialActive, trialDaysLeft } from '../components/profile/subscriptionCopy'
import type { PurchaseFlowResult } from '../lib/purchaseFlow'
import type { StoreTrial } from './paywallTrial'

export interface PaywallHero {
  headline: string
  subheadline: string
  ctaLabel: string
}

/**
 * The paywall's hero, by what brought the user here. A Signup Trial that has
 * run out is named as such; one still running (the plans opened from the
 * Profile tab) says what is left of it and that subscribing starts the paid
 * plan today; anything else — including ended Complimentary Access — sells
 * the subscription.
 *
 * A selected plan that starts with a store trial (paywallTrial.ts) comes first:
 * it is sold right after onboarding, to people who had no Signup Trial. Apple
 * wants what will be charged to stand out more than the free days (guideline
 * 3.1.2), so the headline leaves them out and the price is in the same line.
 */
const CTA_LABEL = 'Subscribe Now'

export function paywallHero(
  subscription: SubscriptionResource | null | undefined,
  now: Date = new Date(),
  trial: StoreTrial | null = null,
): PaywallHero {
  if (trial) {
    return {
      headline: 'Your plan is ready',
      subheadline: `Try it free for ${days(trial.days)}. Then it's ${charge(trial)}, unless you cancel before.`,
      ctaLabel: 'Start Free Trial',
    }
  }
  if (hasSignupTrialEnded(subscription, now)) {
    return {
      headline: 'Your free trial has ended',
      subheadline: 'Subscribe to keep your plans, workouts and progress.',
      ctaLabel: CTA_LABEL,
    }
  }
  const trialEndsAt = subscription?.grace_period_ends_at
  if (trialEndsAt && isSignupTrialActive(subscription, now)) {
    return {
      headline: 'Keep going after your trial',
      subheadline: `${trialLeft(trialEndsAt, now)} Subscribing now starts your paid plan today.`,
      ctaLabel: CTA_LABEL,
    }
  }
  return {
    headline: 'Unlock Your Full Potential',
    subheadline: 'Full access to personalized training, the exercise library and progress tracking.',
    ctaLabel: CTA_LABEL,
  }
}

/** The small print under the button: when money is taken, and until when it can be stopped. */
export function renewalNote(trial: StoreTrial | null, now: Date = new Date()): string {
  if (!trial) return 'Your subscription renews automatically unless you cancel at least 24 hours before the current period ends.'
  const firstCharge = new Date(now)
  firstCharge.setDate(firstCharge.getDate() + trial.days)
  return `You pay nothing before ${formatDate(firstCharge.toISOString(), 'long')}. Then ${charge(trial)} is charged and renews automatically, unless you cancel at least 24 hours before that day.`
}

/** `$59.99 per year` */
const charge = ({ price, period }: StoreTrial) => [price, period].filter(Boolean).join(' ')

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`

/** `Your free trial has 5 days left.`, then `… 1 day left.`, then `Your free trial ends today.` */
function trialLeft(endsAt: string, now: Date): string {
  const left = trialDaysLeft(endsAt, now)
  return left <= 0 ? 'Your free trial ends today.' : `Your free trial has ${days(left)} left.`
}

/**
 * The banner under the hero while a partner's Paywall Discount is on sale:
 * `30% off from Iron Temple`. It names the partner, never "your gym": on the
 * House Partner the discount goes to people who joined without one.
 */
export function partnerDiscountLine(percentOff: number, partnerName: string): string {
  return `${percentOff}% off from ${partnerName}`
}

/** The banner's second line: the prices on the plans already include the discount. */
export const PARTNER_DISCOUNT_NOTE = 'Already applied to the prices below'

/**
 * The yearly plan's corner badge: its saving against twelve monthly payments
 * (`Save 33%`). While a Paywall Discount is on sale it says `Best value`
 * instead, because a second percentage beside the banner's "30% off" reads as
 * a different discount. None when the yearly plan saves nothing.
 */
export function yearlyBadge(savingsPercent: number, discounted: boolean): string | undefined {
  if (savingsPercent <= 0) return undefined
  return discounted ? 'Best value' : `Save ${savingsPercent}%`
}

/**
 * The toast after buying or restoring from the plans opened during the Signup
 * Trial: the screen goes back to where it was opened, and nothing else there
 * says the plan is on.
 */
export const SUBSCRIBED_MESSAGE = "You're subscribed."

export type PurchaseAction = 'purchase' | 'restore'

/**
 * The toast after a purchase or restore, by the purchase flow's outcome; null
 * when the user simply goes in. A purchase the store completed without granting
 * `app_access` (026/12) is pointed at Restore rather than left silent.
 */
export function purchaseOutcomeMessage(
  action: PurchaseAction,
  outcome: PurchaseFlowResult['kind'],
): string | null {
  switch (outcome) {
    case 'entered':
      return null
    case 'identity-mismatch':
      return "We couldn't confirm your account. Please try again."
    case 'not-granted':
      return action === 'purchase'
        ? "Purchase didn't go through — try Restore."
        : 'No active subscription was found for this account.'
  }
}
