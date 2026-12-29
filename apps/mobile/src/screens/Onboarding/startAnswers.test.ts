import { describe, expect, it } from 'vitest'
import type { UserProfileResource } from '@fit-nation/shared'
import { hasPlanAnswers, mergeAnswers, profilePayload, type StartAnswers } from './startAnswers'

const FULL: StartAnswers = {
  unit_system: 'metric',
  fitness_goal: 'muscle_gain',
  training_experience: 'beginner',
  split_focus: 'balanced',
  training_days_per_week: 3,
  workout_duration_minutes: 45,
  weight: 75,
  gender: 'female',
  ping: true,
  heard_from: 'instagram',
}

const profile = (over: Partial<UserProfileResource> = {}) =>
  ({
    unit_system: 'metric',
    fitness_goal: 'strength',
    training_experience: 'advanced',
    split_focus: null,
    training_days_per_week: 5,
    workout_duration_minutes: 60,
    weight: 90,
    gender: 'male',
    age: null,
    height: null,
    ...over,
  }) as UserProfileResource

describe('hasPlanAnswers', () => {
  it('needs the four the server refuses a plan without, and no more', () => {
    expect(hasPlanAnswers(FULL)).toBe(true)
    expect(hasPlanAnswers({ ...FULL, weight: undefined, gender: undefined, split_focus: undefined, heard_from: undefined })).toBe(true)
    for (const key of ['fitness_goal', 'training_experience', 'training_days_per_week', 'workout_duration_minutes'] as const) {
      expect(hasPlanAnswers({ ...FULL, [key]: undefined }), key).toBe(false)
    }
  })
})

describe('mergeAnswers', () => {
  it('starts empty, in the unit of the phone, for someone new', () => {
    expect(mergeAnswers(null, null, 'imperial')).toEqual({ unit_system: 'imperial' })
  })

  it('takes what the account says when the phone was told nothing', () => {
    const merged = mergeAnswers(profile(), null, 'imperial')
    expect(merged).toMatchObject({ unit_system: 'metric', fitness_goal: 'strength', training_days_per_week: 5, weight: 90 })
    expect(merged.split_focus).toBeUndefined()
    expect(hasPlanAnswers(merged)).toBe(true)
  })

  it('goes with the phone where both have an answer', () => {
    expect(mergeAnswers(profile(), FULL, 'imperial')).toEqual(FULL)
  })

  it('never gives a stored weight the other unit', () => {
    const { weight: _, ...skipped } = FULL
    expect(mergeAnswers(profile({ weight: 90 }), { ...skipped, unit_system: 'imperial' }, 'metric').weight).toBeUndefined()
    expect(mergeAnswers(profile({ weight: 90 }), skipped, 'metric').weight).toBe(90)
  })
})

describe('profilePayload', () => {
  it('sends the answers, and not what only the phone needs', () => {
    const { ping: _, ...answers } = FULL
    expect(profilePayload({ ...FULL, name: ' Ana ' })).toEqual({ ...answers, name: 'Ana' })
    expect(profilePayload(FULL)).not.toHaveProperty('ping')
  })

  it('an empty name does not wipe the one the account has', () => {
    expect(JSON.parse(JSON.stringify(profilePayload({ ...FULL, name: '  ' })))).not.toHaveProperty('name')
    expect(JSON.parse(JSON.stringify(profilePayload(FULL)))).not.toHaveProperty('name')
  })
})
