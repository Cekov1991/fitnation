import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const store = vi.hoisted(() => new Map<string, string>())
const secureStore = vi.hoisted(() => ({
  getItemAsync: vi.fn(async (k: string) => store.get(k) ?? null),
  setItemAsync: vi.fn(async (k: string, v: string) => void store.set(k, v)),
}))
const review = vi.hoisted(() => ({ isAvailableAsync: vi.fn(async () => true), requestReview: vi.fn(async () => {}) }))
vi.mock('expo-secure-store', () => secureStore)
vi.mock('expo-store-review', () => review)

import { DAYS_BETWEEN_ASKS, STORE_REVIEW_KEY, goodWorkoutFinished, parseReviewRecord, shouldAsk, wasGoodWorkout } from './storeReview'

const DAY = 24 * 60 * 60 * 1000
const saved = () => parseReviewRecord(store.get(STORE_REVIEW_KEY) ?? null)

async function finishWorkout(stillThere = () => true) {
  const done = goodWorkoutFinished(stillThere)
  await vi.advanceTimersByTimeAsync(5000)
  await done
}

beforeEach(() => {
  store.clear()
  vi.clearAllMocks()
  vi.useFakeTimers({ now: new Date('2027-01-20T18:00:00Z') })
})
afterEach(() => vi.useRealTimers())

describe('when to ask', () => {
  it('counts a workout only when most of it was done', () => {
    expect(wasGoodWorkout(15, 15)).toBe(true)
    expect(wasGoodWorkout(12, 15)).toBe(true)
    expect(wasGoodWorkout(6, 15)).toBe(false)
    expect(wasGoodWorkout(0, 0)).toBe(false)
  })

  it('waits for the third one, and then for months', () => {
    const now = Date.now()
    expect(shouldAsk({ workouts: 2, askedAt: null }, now)).toBe(false)
    expect(shouldAsk({ workouts: 3, askedAt: null }, now)).toBe(true)
    expect(shouldAsk({ workouts: 30, askedAt: now - (DAYS_BETWEEN_ASKS - 1) * DAY }, now)).toBe(false)
    expect(shouldAsk({ workouts: 3, askedAt: now - DAYS_BETWEEN_ASKS * DAY }, now)).toBe(true)
  })

  it('reads a damaged record as a new one', () => {
    expect(parseReviewRecord('{')).toEqual({ workouts: 0, askedAt: null })
    expect(parseReviewRecord('null')).toEqual({ workouts: 0, askedAt: null })
    expect(parseReviewRecord('{"workouts":"3"}')).toEqual({ workouts: 0, askedAt: null })
  })
})

describe('goodWorkoutFinished', () => {
  it('asks once, after the third good workout', async () => {
    await finishWorkout()
    await finishWorkout()
    expect(review.requestReview).not.toHaveBeenCalled()
    await finishWorkout()
    expect(review.requestReview).toHaveBeenCalledTimes(1)

    for (let i = 0; i < 5; i++) await finishWorkout()
    expect(review.requestReview).toHaveBeenCalledTimes(1)
  })

  it('does not ask over another screen, and asks after the next workout instead', async () => {
    store.set(STORE_REVIEW_KEY, JSON.stringify({ workouts: 2, askedAt: null }))
    await finishWorkout(() => false)
    expect(review.requestReview).not.toHaveBeenCalled()
    expect(saved().askedAt).toBeNull()
    await finishWorkout()
    expect(review.requestReview).toHaveBeenCalledTimes(1)
  })

  it('stays quiet where the store cannot be asked (TestFlight), and keeps the turn', async () => {
    store.set(STORE_REVIEW_KEY, JSON.stringify({ workouts: 5, askedAt: null }))
    review.isAvailableAsync.mockResolvedValueOnce(false)
    await finishWorkout()
    expect(review.requestReview).not.toHaveBeenCalled()
    expect(saved().askedAt).toBeNull()
  })

  it('never lets a failure out, and does not ask again right after one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    store.set(STORE_REVIEW_KEY, JSON.stringify({ workouts: 5, askedAt: null }))
    review.requestReview.mockRejectedValueOnce(new Error('no window'))
    await expect(finishWorkout()).resolves.toBeUndefined()
    await finishWorkout()
    expect(review.requestReview).toHaveBeenCalledTimes(1)

    secureStore.getItemAsync.mockRejectedValueOnce(new Error('locked'))
    await expect(finishWorkout()).resolves.toBeUndefined()
    warn.mockRestore()
  })
})
