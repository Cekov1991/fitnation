import { describe, expect, it } from 'vitest'
import { takeBack } from './takeBack'

const row = (id: number, sets = 3) => ({ name: `E${id}`, pivot: { id, sets } })
const workout = (...exercises: ReturnType<typeof row>[]) => ({ name: 'Legs', exercises })
const ids = (one: ReturnType<typeof workout>) => one.exercises.map((r) => r.pivot.id)

describe('taking one change back', () => {
  const [a, b, c] = [row(1), row(2), row(3)]
  const before = workout(a, b, c)

  it('is what was there before, when nothing else happened', () => {
    const after = workout(a, c)
    expect(takeBack(after, before, after)).toBe(before)
  })

  it('puts a removed row back in its place, and leaves one that came later', () => {
    const after = workout(a, c)
    expect(ids(takeBack(workout(a, c, row(4)), before, after))).toEqual([1, 2, 3, 4])
  })

  it('takes out the row this change put in, and no other', () => {
    const after = workout(a, b, c, row(-1))
    expect(ids(takeBack(workout(a, b, c, row(-1), row(-2)), before, after))).toEqual([1, 2, 3, -2])
  })

  it('leaves another row that was changed meanwhile', () => {
    const after = workout(a, row(2, 5), c)
    const now = workout(row(1, 9), after.exercises[1], c)
    expect(takeBack(now, before, after).exercises.map((r) => r.pivot.sets)).toEqual([9, 3, 3])
  })

  it('a second removal stays when the first one fails', () => {
    const first = workout(a, c)
    expect(ids(takeBack(workout(a), before, first))).toEqual([1, 2])
  })

  it('knows the rows of a running workout and the sets in them', () => {
    const live = (id: number, ...sets: number[]) => ({ session_exercise: { id, target: 3 }, logged_sets: sets.map((n) => ({ id: n })) })
    const was = { exercises: [live(1, 11), live(2)] }
    const without = { exercises: [was.exercises[0]] }
    const logged = { exercises: [live(1, 11, 12)] }
    expect(takeBack(logged, was, without)).toEqual({ exercises: [live(1, 11, 12), live(2)] })
  })

  it('switches the active plan back', () => {
    const plans = [{ id: 1, is_active: true }, { id: 2, is_active: false }]
    const after = [{ id: 1, is_active: false }, { id: 2, is_active: true }]
    const now = [...after, { id: 3, is_active: false }]
    expect(takeBack(now, plans, after)).toEqual([...plans, { id: 3, is_active: false }])
  })
})
