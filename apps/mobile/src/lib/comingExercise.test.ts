import { describe, expect, it } from 'vitest'
import {
  isComing,
  nextComingId,
  rowKey,
  settleInSession,
  settleInTemplate,
  withComingInSession,
  withComingInTemplate,
  withoutSessionRow,
  withoutTemplateRow,
} from './comingExercise'

const row = { id: 9, name: 'Pendlay Row', image: 'row.jpg' } as any
const template = (...ids: number[]) => ({ name: 'Legs', exercises: ids.map((id) => ({ id: id * 10, name: `E${id}`, pivot: { id } })) }) as any
const session = (...ids: number[]) => ({ id: 1, exercises: ids.map((id) => ({ session_exercise: { id }, logged_sets: [{ id }] })) }) as any
const pivots = (t: any) => t.exercises.map((one: any) => one.pivot.id)
const rows = (s: any) => s.exercises.map((one: any) => one.session_exercise.id)

describe('an exercise that was just added', () => {
  it('is in the workout at once, at the end, as the server will make it', () => {
    const id = nextComingId()
    const { exercises } = withComingInTemplate(template(1, 2), id, row)
    expect(exercises!.at(-1)).toMatchObject({ name: 'Pendlay Row', pivot: { id, target_sets: 3, min_target_reps: 8, max_target_reps: 12 } })
    expect(isComing(id)).toBe(true)
    expect(isComing(1)).toBe(false)
  })

  const added = (id: number) => ({ ...row, pivot: { id } })
  const answer = (old: number[], ...news: number[]) => ({ ...template(), exercises: [...template(...old).exercises, ...news.map(added)] })

  it('stays the same row when the server gives it its number', () => {
    const id = nextComingId()
    const before = withComingInTemplate(template(1, 2), id, row)
    const after = settleInTemplate(before, id, answer([1, 2], 31), 9, new Set([1, 2]))
    expect(pivots(after)).toEqual([1, 2, 31])
    expect(rowKey('template', 31)).toBe(rowKey('template', id))
    expect(rowKey('template', 1)).toBe('template:1')
  })

  it('two on their way both stay, also when the second answer comes first', () => {
    const [first, second] = [nextComingId(), nextComingId()]
    const other = { ...row, id: 8 }
    const both = withComingInTemplate(withComingInTemplate(template(1), first, row), second, other)
    const all = { ...template(), exercises: [...template(1).exercises, added(41), { ...other, pivot: { id: 42 } }] }
    const one = settleInTemplate(both, second, all, 8, new Set([1]))
    expect(pivots(one)).toEqual([1, first, 42])
    expect(pivots(settleInTemplate(one, first, answer([1], 41), 9, new Set([1])))).toEqual([1, 41, 42])
  })

  it('is there once when a list with it was loaded before the answer came', () => {
    const id = nextComingId()
    const loaded = withComingInTemplate(answer([1], 45), id, row)
    expect(pivots(settleInTemplate(loaded, id, answer([1], 45), 9, new Set([1])))).toEqual([1, 45])
    const live = nextComingId()
    const session45 = withComingInSession(session(1, 46), live, row)
    expect(rows(settleInSession(session45, live, { id: 46, exercise_id: 9 } as any))).toEqual([1, 46])
  })

  it('is there also when a list without it was loaded meanwhile', () => {
    expect(pivots(settleInTemplate(template(1), nextComingId(), answer([1], 47), 9, new Set([1])))).toEqual([1, 47])
    expect(rows(settleInSession(session(1), nextComingId(), { id: 48, exercise_id: 9 } as any))).toEqual([1, 48])
  })

  it('fills a workout the phone had not loaded yet', () => {
    expect(pivots(settleInTemplate(undefined, nextComingId(), answer([1], 51), 9, new Set()))).toEqual([1, 51])
  })

  it('goes away again when the server says no', () => {
    const id = nextComingId()
    expect(pivots(withoutTemplateRow(withComingInTemplate(template(1), id, row), id))).toEqual([1])
    expect(rows(withoutSessionRow(withComingInSession(session(1), id, row), id))).toEqual([1])
  })

  it('in a running workout it touches no other exercise and none of its sets', () => {
    const id = nextComingId()
    const before = withComingInSession(session(1, 2), id, row)
    expect(rows(before)).toEqual([1, 2, id])
    expect(before.exercises.at(-1)).toMatchObject({ logged_sets: [], session_exercise: { exercise_id: 9, target_sets: 3 } })
    const after = settleInSession(before, id, { id: 61, exercise_id: 9 } as any)
    expect(rows(after)).toEqual([1, 2, 61])
    expect(after.exercises[0]).toBe(before.exercises[0])
    expect(rowKey('session', 61)).toBe(rowKey('session', id))
  })
})
