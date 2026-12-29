// Asking for a store review, at the one moment someone is glad they have the
// app: right after a good workout. The stores draw the prompt and decide
// whether it shows at all (Apple: at most three times a year; Google: a quota
// it does not publish), so this never promises one, never hangs on a button,
// and never asks "do you like it?" first, which both stores forbid.
import * as SecureStore from 'expo-secure-store'
import * as StoreReview from 'expo-store-review'

export const STORE_REVIEW_KEY = 'storeReview'
/** The first workouts are for finding out whether they like it. */
export const WORKOUTS_BEFORE_ASKING = 3
/** Never a fourth ask within 365 days, which Apple would not show anyway. */
export const DAYS_BETWEEN_ASKS = 122
/** Let "Great Work!" land first. */
const PAUSE_MS = 2500
const DAY_MS = 24 * 60 * 60 * 1000

export interface ReviewRecord {
  /** Good workouts finished on this phone since the last ask. */
  workouts: number
  askedAt: number | null
}

const EMPTY: ReviewRecord = { workouts: 0, askedAt: null }

export function parseReviewRecord(raw: string | null): ReviewRecord {
  try {
    const value = JSON.parse(raw ?? '') as Partial<ReviewRecord> | null
    return {
      workouts: typeof value?.workouts === 'number' ? value.workouts : 0,
      askedAt: typeof value?.askedAt === 'number' ? value.askedAt : null,
    }
  } catch {
    return EMPTY
  }
}

/** Most of the workout was done. Someone who stopped halfway is not in the mood. */
export function wasGoodWorkout(loggedSets: number, plannedSets: number): boolean {
  return loggedSets > 0 && loggedSets >= plannedSets * 0.75
}

export function shouldAsk(record: ReviewRecord, now: number): boolean {
  if (record.workouts < WORKOUTS_BEFORE_ASKING) return false
  return record.askedAt === null || now - record.askedAt >= DAYS_BETWEEN_ASKS * DAY_MS
}

/**
 * Count a good workout and, when it is time, ask. Never throws and never
 * waits on anything: a review is worth nothing against a broken end screen.
 * `stillThere` is false once the person has left the screen.
 */
export async function goodWorkoutFinished(stillThere: () => boolean): Promise<void> {
  try {
    const record = parseReviewRecord(await SecureStore.getItemAsync(STORE_REVIEW_KEY))
    const counted = { ...record, workouts: record.workouts + 1 }
    await SecureStore.setItemAsync(STORE_REVIEW_KEY, JSON.stringify(counted))
    if (!shouldAsk(counted, Date.now()) || !(await StoreReview.isAvailableAsync())) return

    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
    if (!stillThere()) return
    // Written before asking: a prompt that fails must not come back every time.
    await SecureStore.setItemAsync(STORE_REVIEW_KEY, JSON.stringify({ workouts: 0, askedAt: Date.now() }))
    await StoreReview.requestReview()
  } catch (error) {
    console.warn('[storeReview]', error)
  }
}
