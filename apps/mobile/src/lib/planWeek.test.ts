import { describe, expect, it } from 'vitest'
import type { ProgramResource } from '@fit-nation/shared'
import { planWeekOf } from './planWeek'

const workout = (id: number, week_number: number, session: number | null = null) => ({ id, week_number, last_completed_session_id: session })
const program = (...workout_templates: ReturnType<typeof workout>[]) => ({ id: 1, workout_templates }) as unknown as ProgramResource

describe('planWeekOf', () => {
  it("counts the finished workout's own week, not the ones around it", () => {
    const programs = [program(workout(1, 1, 90), workout(2, 1, 91), workout(3, 2, 92), workout(4, 2), workout(5, 2))]
    expect(planWeekOf(programs, 3)).toEqual({ done: 1, total: 3, words: 'Week 2: 1 of 3 done, 2 to go' })
  })

  it('counts the workout just finished before the cache knows it, and only once after', () => {
    expect(planWeekOf([program(workout(1, 1, 90), workout(2, 1), workout(3, 1))], 2)?.done).toBe(2)
    expect(planWeekOf([program(workout(1, 1, 90), workout(2, 1, 91), workout(3, 1))], 2)?.done).toBe(2)
  })

  it('says when the week is done', () => {
    expect(planWeekOf([program(workout(1, 1, 90), workout(2, 1))], 2)?.words).toBe('Week 1: all 2 done')
  })

  it('has nothing to say about a workout outside every program', () => {
    expect(planWeekOf([program(workout(1, 1))], 7)).toBeNull()
    expect(planWeekOf([program(workout(1, 1))], null)).toBeNull()
    expect(planWeekOf(undefined, 1)).toBeNull()
  })
})
