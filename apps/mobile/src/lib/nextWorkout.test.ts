import { describe, expect, it } from 'vitest'
import type { ProgramResource, WorkoutTemplateResource } from '@fit-nation/shared'
import { nextWorkoutOf } from './nextWorkout'

const workout = (id: number, exercises: unknown[] | null = [{}]) => ({ id, name: `Day ${id}`, exercises }) as WorkoutTemplateResource
const program = (patch: Partial<ProgramResource>) =>
  ({ id: 1, is_active: true, next_workout: null, workout_templates: [workout(1), workout(2)], ...patch }) as ProgramResource

describe('nextWorkoutOf', () => {
  it("takes the active program's next workout, with the exercises its template carries", () => {
    const next = nextWorkoutOf([program({ id: 9, is_active: false, next_workout: workout(1) }), program({ next_workout: workout(2, null) })])
    expect(next?.id).toBe(2)
    expect(next?.exercises).toHaveLength(1)
  })

  it('falls back to what the server named when the templates are not there', () => {
    expect(nextWorkoutOf([program({ next_workout: workout(5), workout_templates: null })])?.id).toBe(5)
  })

  it('is null without an active program, at its end, and before it loads', () => {
    expect(nextWorkoutOf([program({ is_active: false, next_workout: workout(1) })])).toBeNull()
    expect(nextWorkoutOf([program({ next_workout: null })])).toBeNull()
    expect(nextWorkoutOf([])).toBeNull()
    expect(nextWorkoutOf(undefined)).toBeNull()
  })
})
