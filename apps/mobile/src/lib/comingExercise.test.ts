import { describe, expect, it } from 'vitest'
import {
  addToSession,
  addToTemplate,
  isComing,
  nextComingId,
  rowKey,
  settleAddInSession,
  settleAddInTemplate,
  settleSwapInTemplate,
  stopComing,
  swapInSession,
  swapInTemplate,
} from './comingExercise'

const row = { id: 9, name: 'Pendlay Row', image: 'row.jpg' } as any
const template = (...ids: number[]) => ({ name: 'Legs', exercises: ids.map((id) => ({ id: id * 10, name: `E${id}`, pivot: { id, target_sets: 4, target_weight: 50 } })) }) as any
const session = (...ids: number[]) => ({ id: 1, exercises: ids.map((id) => ({ session_exercise: { id, exercise_id: id * 10, target_sets: 4, target_weight: 50 }, logged_sets: [{ id }] })) }) as any
const pivots = (t: any) => t.exercises.map((one: any) => one.pivot.id)
const rows = (s: any) => s.exercises.map((one: any) => one.session_exercise.id)
const added = (id: number) => ({ ...row, pivot: { id } })
const answer = (old: number[], ...news: number[]) => ({ exercises: [...template(...old).exercises, ...news.map(added)] }) as any

describe('an exercise that was just added', () => {
  it('is in the workout at once, at the end, as the server will make it', () => {
    const id = nextComingId()
    const { exercises } = addToTemplate(id, row)(template(1, 2))
    expect(exercises.at(-1)).toMatchObject({ name: 'Pendlay Row', pivot: { id, target_sets: 3, min_target_reps: 8, max_target_reps: 12 } })
    expect(exercises.map(isComing)).toEqual([false, false, true])
  })

  it('stays the same row when the server gives it its number', () => {
    const id = nextComingId()
    const after = settleAddInTemplate(id, answer([1, 2], 31), 9, new Set([1, 2]))(addToTemplate(id, row)(template(1, 2)))
    expect(pivots(after)).toEqual([1, 2, 31])
    expect(after.exercises.some(isComing)).toBe(false)
    expect(rowKey('template', 31)).toBe(rowKey('template', id))
    expect(rowKey('template', 1)).toBe('template:1')
  })

  it('two on their way both stay, also when the second answer comes first', () => {
    const [first, second] = [nextComingId(), nextComingId()]
    const other = { ...row, id: 8 }
    const both = addToTemplate(second, other)(addToTemplate(first, row)(template(1)))
    const all = { exercises: [...template(1).exercises, added(41), { ...other, pivot: { id: 42 } }] } as any
    const one = settleAddInTemplate(second, all, 8, new Set([1]))(both)
    expect(pivots(one)).toEqual([1, first, 42])
    expect(pivots(settleAddInTemplate(first, answer([1], 41), 9, new Set([1]))(one))).toEqual([1, 41, 42])
  })

  it('is there once, whatever list was loaded before the answer came', () => {
    const id = nextComingId()
    expect(pivots(settleAddInTemplate(id, answer([1], 45), 9, new Set([1]))(addToTemplate(id, row)(answer([1], 45))))).toEqual([1, 45])
    expect(pivots(settleAddInTemplate(nextComingId(), answer([1], 47), 9, new Set([1]))(template(1)))).toEqual([1, 47])
    const live = nextComingId()
    expect(rows(settleAddInSession(live, { id: 46, exercise_id: 9 } as any)(addToSession(live, row)(session(1, 46))))).toEqual([1, 46])
    expect(rows(settleAddInSession(nextComingId(), { id: 48, exercise_id: 9 } as any)(session(1)))).toEqual([1, 48])
  })

  it('in a running workout it touches no other exercise, and waits for its last sets', () => {
    const id = nextComingId()
    const before = addToSession(id, row)(session(1, 2))
    expect(before.exercises.at(-1)).toMatchObject({ logged_sets: [], session_exercise: { id, exercise_id: 9, target_sets: 3 } })
    const after = settleAddInSession(id, { id: 61, exercise_id: 9 } as any)(before)
    expect(rows(after)).toEqual([1, 2, 61])
    expect(after.exercises[0]).toBe(before.exercises[0])
    expect(isComing(after.exercises[2])).toBe(true)
    expect(rowKey('session', 61)).toBe(rowKey('session', id))
  })
})

describe('an exercise that was just swapped in', () => {
  it('takes over the place and the sets in a plan, not the weight', () => {
    const { exercises } = swapInTemplate(2, row)(template(1, 2, 3))
    expect(exercises[1]).toMatchObject({ id: 9, name: 'Pendlay Row', pivot: { id: 2, target_sets: 4, target_weight: null } })
    expect(exercises.map(isComing)).toEqual([false, true, false])
  })

  it('becomes what the server made of it', () => {
    const swapped = swapInTemplate(2, row)(template(1, 2))
    const after = settleSwapInTemplate(2, answer([1], 2))(swapped)
    expect(after.exercises[1]).toEqual(added(2))
    expect(after.exercises[0]).toBe(swapped.exercises[0])
  })

  it('in a running workout nothing of the old one stays: no sets, no weight', () => {
    const { exercises } = swapInSession(2, row)(session(1, 2))
    expect(exercises[1]).toMatchObject({ logged_sets: [], session_exercise: { id: 2, exercise_id: 9, target_sets: 4 } })
    expect(exercises[1].session_exercise.target_weight).toBeUndefined()
    expect(isComing(exercises[1])).toBe(true)
  })
})

describe('the mark', () => {
  it('comes off, and a list without one stays the same', () => {
    const plain = session(1)
    expect(stopComing(plain)).toBe(plain)
    expect(stopComing(undefined)).toBeUndefined()
    expect(stopComing(swapInSession(1, row)(plain)).exercises.some(isComing)).toBe(false)
  })
})
