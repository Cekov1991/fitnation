import { describe, expect, it } from 'vitest'
import { openingExercises, programIn, workoutIn } from './alreadyHere'

const push = { id: 11, name: 'Push Day', exercises: [{ id: 1 }], plan: undefined }
const bare = { id: 12, name: 'Pull Day', exercises: undefined }
const made = { id: 1, is_auto_generated: true, workout_templates: [push, bare] } as any
const own = { id: 2, is_auto_generated: false, workout_templates: [{ ...push, id: 21, plan: { id: 2, name: 'Mine' } }] } as any

describe('what is already on the phone', () => {
  it('finds a program that came with its workouts', () => {
    expect(programIn([made, own], 2)).toBe(own)
  })

  it('leaves out one that came without them, one that is not there, and an empty phone', () => {
    expect(programIn([{ id: 3 } as any], 3)).toBeUndefined()
    expect(programIn([made], 9)).toBeUndefined()
    expect(programIn(undefined, 1)).toBeUndefined()
  })

  it('finds a workout in any of the lists and says whose it is', () => {
    expect(workoutIn([undefined, [made], [own]], 11)?.plan?.is_auto_generated).toBe(true)
    expect(workoutIn([[made], [own]], 21)?.plan).toEqual({ id: 2, name: 'Mine' })
  })

  it('leaves out a workout that came without its exercises', () => {
    expect(workoutIn([[made]], 12)).toBeUndefined()
  })
})

describe('what a workout can show before the server has answered', () => {
  const day = {
    id: 11,
    exercises: [
      { id: 5, name: 'Bench Press', image: 'bench.jpg', pivot: { id: 51, target_sets: 3 } },
      { id: 6, name: 'Dip', image: null, pivot: { id: 52, target_sets: null } },
    ],
  } as any
  const open = { performed_at: '2026-12-30T09:00:00Z', completed_at: null }

  it('names and photos, in their order', () => {
    expect(openingExercises(day).map((one) => [one.session_exercise.exercise?.name, one.session_exercise.exercise?.image, one.logged_sets])).toEqual([
      ['Bench Press', 'bench.jpg', []],
      ['Dip', null, []],
    ])
  })

  it('nothing while another workout is open today: that one is what comes', () => {
    expect(openingExercises(day, { ...open, workout_template_id: 12 })).toEqual([])
    expect(openingExercises(day, { ...open, workout_template_id: 11 })).toHaveLength(2)
    expect(openingExercises(day, { ...open, completed_at: '2026-12-30T10:00:00Z', workout_template_id: 12 })).toHaveLength(2)
    expect(openingExercises(day, { ...open, performed_at: null, workout_template_id: 12 })).toHaveLength(2)
  })

  it('nothing for a blank workout, or one the phone does not have', () => {
    expect(openingExercises(undefined)).toEqual([])
    expect(openingExercises({ id: 11, exercises: null })).toEqual([])
  })
})
