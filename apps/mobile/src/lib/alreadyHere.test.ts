import { describe, expect, it } from 'vitest'
import { programIn, workoutIn } from './alreadyHere'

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
