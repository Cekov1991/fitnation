import { describe, expect, it } from 'vitest'
import { asksHeardFrom, onboardingSteps } from './onboardingSteps'
import { FIRST_STEP, TOTAL_STEPS } from './onboardingReducer'

describe('asksHeardFrom', () => {
  const user = (heard_from?: 'friend' | null, onboarding_completed_at: string | null = null) => ({ onboarding_completed_at, heard_from })

  it('asks someone new while the question is open', () => {
    expect(asksHeardFrom(user(null))).toBe(true)
  })

  it('stays quiet when the server does not ask, or is older than the question', () => {
    expect(asksHeardFrom(user(undefined))).toBe(false)
    expect(asksHeardFrom({ onboarding_completed_at: null })).toBe(false)
    expect(asksHeardFrom(null)).toBe(false)
  })

  it('asks once, and never someone building another plan', () => {
    expect(asksHeardFrom(user('friend'))).toBe(false)
    expect(asksHeardFrom(user(null, '2026-12-23T10:00:00Z'))).toBe(false)
  })
})

describe('onboardingSteps', () => {
  it('ends with the build, right after the last question', () => {
    expect(onboardingSteps(false)).toEqual(['goal', 'about', 'training', 'build'])
    expect(onboardingSteps(true)).toEqual(['goal', 'about', 'training', 'heard_from', 'build'])
  })

  it('fits the reducer, which clamps at the longest walk', () => {
    expect(FIRST_STEP + onboardingSteps(true).length - 1).toBe(TOTAL_STEPS)
  })
})
