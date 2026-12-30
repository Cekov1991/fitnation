import type { ExerciseResource, SessionExerciseDetail, TemplateExercise } from '@fit-nation/shared'

/**
 * An exercise that was just added or swapped in, while the server still has to
 * say so. It is in the list at once, marked, and a new one has a number of its
 * own below zero; everything that needs the server (moving it, swapping it
 * again, logging a set) waits until the mark is gone.
 */
interface Coming {
  isComing?: true
}

export const isComing = (row: object): boolean => (row as Coming).isComing === true

let last = 0
export const nextComingId = (): number => --last

/** The number a row came with, by the one the server gave it. */
const cameAs = new Map<string, number>()

/**
 * What a list tells a row by. It stays the same when the server's number comes,
 * or the row would leave the list and come in again.
 */
export const rowKey = (kind: 'template' | 'session', rowId: number): string =>
  `${kind}:${cameAs.get(`${kind}:${rowId}`) ?? rowId}`

/** What the server adds when it isn't told otherwise. */
const TARGETS = { target_sets: 3, min_target_reps: 8, max_target_reps: 12 } as const

type Template = { exercises: TemplateExercise[] | null }
type Session = { exercises: SessionExerciseDetail[] }

const templateRow = (exercise: ExerciseResource, pivot: object) => ({ ...exercise, pivot, isComing: true }) as unknown as TemplateExercise

/** Nothing of an exercise that was there before: not its sets, not its weight. */
const sessionRow = (exercise: ExerciseResource, row: object) =>
  ({
    session_exercise: { ...row, exercise_id: exercise.id, exercise },
    logged_sets: [],
    previous_sets: [],
    best_set: null,
    is_completed: false,
    isComing: true,
  }) as unknown as SessionExerciseDetail

export const addToTemplate =
  (comingId: number, exercise: ExerciseResource) =>
  <T extends Template>(template: T): T => {
    const rows = template.exercises ?? []
    return { ...template, exercises: [...rows, templateRow(exercise, { id: comingId, order: rows.length, ...TARGETS, target_weight: null })] }
  }

/** The new exercise takes over the place, the sets and the reps; a weight doesn't carry over. */
export const swapInTemplate =
  (pivotId: number, exercise: ExerciseResource) =>
  <T extends Template>(template: T): T => ({
    ...template,
    exercises: (template.exercises ?? []).map((row) =>
      row.pivot.id === pivotId ? templateRow(exercise, { ...row.pivot, target_weight: null }) : row
    ),
  })

export const addToSession =
  (comingId: number, exercise: ExerciseResource) =>
  <T extends Session>(session: T): T => ({
    ...session,
    exercises: [...session.exercises, sessionRow(exercise, { id: comingId, order: session.exercises.length, ...TARGETS })],
  })

export const swapInSession =
  (rowId: number, exercise: ExerciseResource) =>
  <T extends Session>(session: T): T => ({
    ...session,
    exercises: session.exercises.map((row) => {
      if (row.session_exercise.id !== rowId) return row
      const { id, order, target_sets, min_target_reps, max_target_reps, rest_seconds } = row.session_exercise
      return sessionRow(exercise, { id, order, target_sets, min_target_reps, max_target_reps, rest_seconds })
    }),
  })

/**
 * The server's row in place of ours, and nothing else: with two on their way
 * the answers can come in any order, and an older list would take out the other.
 */
function settle<R>(rows: R[], idOf: (row: R) => number, id: number, added: R | undefined): R[] {
  if (added === undefined) return rows.filter((row) => idOf(row) !== id)
  if (idOf(added) !== id && rows.some((row) => idOf(row) === idOf(added))) return rows.filter((row) => idOf(row) !== id)
  if (!rows.some((row) => idOf(row) === id)) return [...rows, added]
  return rows.map((row) => (idOf(row) === id ? added : row))
}

/** The answer is the whole workout; `known` are the rows it had before. */
export const settleAddInTemplate =
  (comingId: number, answer: Template, exerciseId: number, known: ReadonlySet<number>) =>
  <T extends Template>(template: T): T => {
    const added = (answer.exercises ?? [])
      .filter((row) => row.id === exerciseId && !known.has(row.pivot.id) && !cameAs.has(`template:${row.pivot.id}`))
      .sort((one, other) => one.pivot.id - other.pivot.id)[0]
    if (added) cameAs.set(`template:${added.pivot.id}`, comingId)
    return { ...template, exercises: settle(template.exercises ?? [], (row) => row.pivot.id, comingId, added) }
  }

export const settleSwapInTemplate =
  (pivotId: number, answer: Template) =>
  <T extends Template>(template: T): T => {
    const swapped = answer.exercises?.find((row) => row.pivot.id === pivotId)
    if (!swapped) return template
    return { ...template, exercises: (template.exercises ?? []).map((row) => (row.pivot.id === pivotId ? swapped : row)) }
  }

/** Still marked: its last sets and its weight come with the whole workout, right after this. */
export const settleAddInSession =
  (comingId: number, added: SessionExerciseDetail['session_exercise']) =>
  <T extends Session>(session: T): T => {
    cameAs.set(`session:${added.id}`, comingId)
    const row = { session_exercise: added, logged_sets: [], previous_sets: [], best_set: null, is_completed: false, isComing: true }
    return {
      ...session,
      exercises: settle(session.exercises, (one) => one.session_exercise.id, comingId, row as unknown as SessionExerciseDetail),
    }
  }

/** Takes the mark off whatever still has it. */
export function stopComing<T>(data: T): T {
  const rows = (data as { exercises?: unknown } | null)?.exercises
  if (!Array.isArray(rows) || !rows.some(isComing)) return data
  return { ...data, exercises: rows.map(({ isComing: _, ...row }) => row) }
}
