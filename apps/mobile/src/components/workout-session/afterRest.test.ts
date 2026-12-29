import { describe, expect, it } from 'vitest'
import type { SessionExerciseDetail, SetLogResource } from '@fit-nation/shared'
import { labelAfter, nextExerciseName, setLabel } from './afterRest'

const log = (set_number: number, weight: number, reps: number) => ({ set_number, weight, reps }) as SetLogResource

function detail(name: string, sets: number, logged: SetLogResource[] = [], row: Record<string, unknown> = {}) {
  return {
    session_exercise: { target_sets: sets, min_target_reps: 8, max_target_reps: 12, target_weight: 40, exercise: { name }, ...row },
    logged_sets: logged,
    previous_sets: [],
  } as unknown as SessionExerciseDetail
}

describe('setLabel', () => {
  it('names the reps, the weight and which set it is', () => {
    expect(setLabel({ setNumber: 3, weight: 40, reps: 10 }, 4, 'kg')).toBe('10 reps × 40 kg, set 3 of 4')
    expect(setLabel({ setNumber: 1, weight: 42.5, reps: 1 }, 3, 'kg')).toBe('1 rep × 42.5 kg, set 1 of 3')
    expect(setLabel({ setNumber: 2, weight: 30, reps: 8 }, 3, 'lbs')).toBe('8 reps × 30 lbs, set 2 of 3')
  })

  it('names no weight when there is none', () => {
    expect(setLabel({ setNumber: 2, weight: 0, reps: 12 }, 3, 'kg')).toBe('12 reps, set 2 of 3')
    expect(setLabel({ setNumber: 2, weight: null, reps: 12 }, 3, 'kg')).toBe('12 reps, set 2 of 3')
  })
})

describe('labelAfter', () => {
  it('says what the next card will open with: the numbers just logged, not the plan', () => {
    const bench = detail('Bench Press', 4, [log(1, 40, 10)])
    expect(labelAfter(bench, { setNumber: 2, weight: 45, reps: 9 }, 'kg')).toBe('9 reps × 45 kg, set 3 of 4')
  })

  it('is null after the last set', () => {
    const bench = detail('Bench Press', 2, [log(1, 40, 10)])
    expect(labelAfter(bench, { setNumber: 2, weight: 40, reps: 10 }, 'kg')).toBeNull()
  })

  it('leaves the session itself untouched', () => {
    const bench = detail('Bench Press', 3)
    labelAfter(bench, { setNumber: 1, weight: 40, reps: 10 }, 'kg')
    expect(bench.logged_sets).toEqual([])
  })
})

describe('nextExerciseName', () => {
  const done = (name: string) => detail(name, 1, [log(1, 40, 10)])

  it('is the next unfinished exercise', () => {
    expect(nextExerciseName([detail('Squat', 3), done('Row'), detail('Curl', 3)], 0)).toBe('Curl')
  })

  it('goes back to one that was skipped', () => {
    expect(nextExerciseName([detail('Squat', 3), detail('Row', 3), done('Curl')], 1)).toBe('Squat')
  })

  it('is null when only the current one was left', () => {
    expect(nextExerciseName([done('Squat'), detail('Row', 3)], 1)).toBeNull()
  })
})
