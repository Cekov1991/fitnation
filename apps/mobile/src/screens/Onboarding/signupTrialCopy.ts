import { formatDate } from '@fit-nation/shared'
import type { SubscriptionResource, UserResource } from '@fit-nation/shared'
import { isSignupTrialActive, trialDaysLeft } from '../../components/profile/subscriptionCopy'

/**
 * What the end of onboarding promises about the Signup Trial: "7 days free",
 * with the length the backend reports (`signup_trial_days`), or null when
 * there is nothing to promise — subscriptions not enforced, no trial
 * configured, or a user who will not get one (it is once per account:
 * already onboarded, or already had Free Access of either kind).
 */
export function signupTrialOffer(
  user: Pick<UserResource, 'onboarding_completed_at' | 'subscription'> | null | undefined,
): string | null {
  const subscription = user?.subscription
  if (!subscription || !subscription.enforced || user.onboarding_completed_at || subscription.free_access_kind) return null
  const days = subscription.signup_trial_days
  if (!(days > 0)) return null
  return `${days} ${days === 1 ? 'day' : 'days'} free`
}

/**
 * The same promise as a fact, once the finish has granted it: "You have 7 days
 * free, until Wed, Dec 30." Null without a running Signup Trial, and while
 * subscriptions are not enforced (nothing is being counted down then).
 */
export function signupTrialLine(subscription: SubscriptionResource | null | undefined, now: Date = new Date()): string | null {
  if (!subscription?.enforced || !subscription.grace_period_ends_at || !isSignupTrialActive(subscription, now)) return null
  const days = trialDaysLeft(subscription.grace_period_ends_at, now)
  if (days <= 0) return 'Your free days end today.'
  return `You have ${days} ${days === 1 ? 'day' : 'days'} free, until ${formatDate(subscription.grace_period_ends_at, 'weekdayShort')}.`
}
