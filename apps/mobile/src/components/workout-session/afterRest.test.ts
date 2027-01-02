import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { SessionExerciseDetail, SetLogResource } from '@fit-nation/shared'
import { labelAfter, nextExercise, resumeIndex, setLabel } from './afterRest'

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

describe('nextExercise', () => {
  const done = (name: string) => detail(name, 1, [log(1, 40, 10)])
  const nameAfter = (...args: Parameters<typeof nextExercise>) => nextExercise(...args)?.session_exercise.exercise?.name

  it('is the next unfinished exercise', () => {
    expect(nameAfter([detail('Squat', 3), done('Row'), detail('Curl', 3)], 0)).toBe('Curl')
  })

  it('goes back to one that was skipped', () => {
    expect(nameAfter([detail('Squat', 3), detail('Row', 3), done('Curl')], 1)).toBe('Squat')
  })

  it('is null when only the current one was left', () => {
    expect(nextExercise([done('Squat'), detail('Row', 3)], 1)).toBeNull()
  })
})

describe('resumeIndex', () => {
  const set = (id: number, set_number = 1) => ({ ...log(set_number, 40, 10), id })

  it('is the first exercise while nothing is logged', () => {
    expect(resumeIndex([detail('Squat', 2), detail('Row', 2)])).toBe(0)
    expect(resumeIndex([])).toBe(0)
  })

  it('is the exercise of the last logged set, also when one before it was left open', () => {
    expect(resumeIndex([detail('Squat', 3, [set(1)]), detail('Row', 3), detail('Curl', 3, [set(2)])])).toBe(2)
  })

  it('is the next one when that exercise is done, as the notification says', () => {
    expect(resumeIndex([detail('Squat', 2, [set(1), set(2, 2)]), detail('Row', 2), detail('Curl', 2)])).toBe(1)
    expect(resumeIndex([detail('Squat', 2), detail('Row', 2, [set(1), set(2, 2)])])).toBe(0)
  })

  it('stays where it is when everything is done', () => {
    expect(resumeIndex([detail('Squat', 1, [set(1)]), detail('Row', 1, [set(2)])])).toBe(1)
  })
})

/** Source scan: the screen can't render in the node test environment. */
describe('the exercise the notification names', () => {
  const screen = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../screens/placeholders/WorkoutSessionScreen.tsx'), 'utf8')

  it('is where the app opens again after it was left during a rest', () => {
    const start = screen.match(/const handleStartRest = useCallback\([\s\S]*?\n  \}, \[\]\)/)?.[0] ?? ''
    // The same two, in the same order, for the page and for the words.
    expect(start).toMatch(/afterRestIdRef\.current = \(nextSet != null \? here : next\)\?\.session_exercise\.id \?\? null/)
    expect(start).toMatch(/startRestAlert\(\{ seconds, next: nextSet \?\? next\?\.session_exercise\.exercise\?\.name \?\? null \}\)/)
    expect(screen).toMatch(/if \(state === 'background' && index !== -1\) setCurrentIndex\(index\)/)
  })

  it('is where the workout opens when the phone closed the app in between', () => {
    expect(screen).toMatch(/useState\(\(\) => resumeIndex\(sessionData\?\.exercises \?\? \[\]\)\)/)
  })
})
