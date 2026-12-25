// What Meta may learn from this phone, decided in one place. lib/ads.ts carries
// it out. The privacy policy (Ads & Measurement) says exactly this, so change
// them together.
import { isUsTimeZone } from '@fit-nation/shared'

/** Younger than this, nothing goes to Meta. */
export const AD_TRACKING_MIN_AGE = 18

/** Apple's tracking question. Android has none, so there the answer is 'no-question'. */
export type TrackingAnswer = 'not-asked' | 'yes' | 'no' | 'no-question'

/**
 * 'off'       — nothing. Meta's kit never starts.
 * 'anonymous' — that the app was installed, opened and set up, under a random number.
 * 'full'      — the same with the phone's advertising ID, and a subscription that starts or renews.
 */
export type AdTracking = 'off' | 'anonymous' | 'full'

export interface AdTrackingInput {
  /** This build knows Meta's app id. */
  available: boolean
  timeZone: string | null
  /** The switch under Profile → Account. */
  turnedOff: boolean
  /** From the profile; null until someone has told us. */
  age: number | null
  answer: TrackingAnswer
}

/** Only where the ads run and no yes is needed first: phones in the US. */
export function adTracking({ available, timeZone, turnedOff, age, answer }: AdTrackingInput): AdTracking {
  if (!available || turnedOff || !isUsTimeZone(timeZone)) return 'off'
  if (age !== null && age < AD_TRACKING_MIN_AGE) return 'off'
  return answer === 'yes' || answer === 'no-question' ? 'full' : 'anonymous'
}
