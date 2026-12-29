import { describe, expect, it } from 'vitest'
import type { ProgramResource, WorkoutTemplateResource } from '@fit-nation/shared'
import { nextUp } from './nextUp'

const exercise = { pivot: { target_sets: 3, rest_seconds: 90 }, default_rest_sec: 90 }
const workout = (id: number, name: string) => ({ id, name, exercises: Array(5).fill(exercise) }) as unknown as WorkoutTemplateResource
const upper = workout(1, 'Upper Body Day')
const lower = workout(2, 'Lower Body Day')
const program = (next: WorkoutTemplateResource | null) =>
  [{ id: 1, is_active: true, next_workout: next, workout_templates: [upper, lower] }] as unknown as ProgramResource[]

describe('nextUp', () => {
  it('names the next workout, how much it holds and how long it takes', () => {
    expect(nextUp(program(lower), upper.id)).toEqual({ name: 'Lower Body Day', meta: '5 exercises · 40 min' })
  })

  it('never offers the workout that was just finished', () => {
    // The program is read from the cache until its refetch lands.
    expect(nextUp(program(upper), upper.id)).toBeNull()
  })

  it('still names it after a workout outside the program', () => {
    expect(nextUp(program(lower), null)?.name).toBe('Lower Body Day')
  })

  it('says nothing at the end of a program, without one, or before it loads', () => {
    expect(nextUp(program(null), upper.id)).toBeNull()
    expect(nextUp([], upper.id)).toBeNull()
    expect(nextUp(undefined, upper.id)).toBeNull()
  })
})
